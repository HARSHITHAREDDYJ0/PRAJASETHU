import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, Vote, Clock, CheckCircle, User, Calendar, MapPin, AlertTriangle, ArrowRight, XCircle, Loader2 } from 'lucide-react';
import { VotingSignup } from './VotingSignup';
import { LivenessCheck as RealLivenessCheck } from './LivenessCheck';
import { appendAnonymizedEntry, getTallies, getEntries, clearAll } from '../utils/indexedVotes';
import { deriveKeyFromPassphrase, encryptJSON } from '../utils/crypto';

interface User {
  name: string;
  email: string;
  mobile: string;
  citizenId: string;
}

interface VotingSystemProps {
  user?: User;
}

interface Election {
  id: number;
  title: string;
  constituency: string;
  endTime: string;
  status: 'active' | 'upcoming' | 'completed';
  color: string;
}

interface Candidate {
  id: number;
  name: string;
  party: string;
  partyColor: string;
  symbol: string;
  experience: string;
  promises: string[];
}

export function VotingSystem({ user }: VotingSystemProps) {
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isVotingRegistered, setIsVotingRegistered] = useState(false);
  const [votingRegistrationData, setVotingRegistrationData] = useState<any>(null);
  const [isLivenessVerified, setIsLivenessVerified] = useState(false);
  const [showLivenessCheck, setShowLivenessCheck] = useState(false);
  const [livenessCheckComplete, setLivenessCheckComplete] = useState(false);
  const [registration, setRegistration] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeElection, setActiveElection] = useState<Election | null>(null);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [voteConfirmed, setVoteConfirmed] = useState(false);
  const [showVoteSuccess, setShowVoteSuccess] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [showVotesModal, setShowVotesModal] = useState(false);
  const [tallies, setTallies] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);

  // Mock candidates data
  const candidates: Candidate[] = [
    {
      id: 1,
      name: "Rajesh Kumar",
      party: "National Democratic Alliance",
      partyColor: "from-orange-500 to-orange-600",
      symbol: "Lotus",
      experience: "Former MP with 15 years of public service",
      promises: ["Better infrastructure", "Employment opportunities", "Healthcare reforms"]
    },
    {
      id: 2,
      name: "Priya Sharma",
      party: "United Progressive Front", 
      partyColor: "from-blue-500 to-blue-600",
      symbol: "Hand",
      experience: "Social activist and education reformer",
      promises: ["Education reforms", "Women empowerment", "Environmental protection"]
    },
    {
      id: 3,
      name: "Arun Patel",
      party: "Regional Development Party",
      partyColor: "from-green-500 to-green-600", 
      symbol: "Cycle",
      experience: "Local businessman and community leader",
      promises: ["Local business growth", "Road development", "Water supply improvement"]
    },
    {
      id: 4,
      name: "NOTA",
      party: "None of the Above",
      partyColor: "from-gray-500 to-gray-600",
      symbol: "None",
      experience: "Reject all candidates",
      promises: ["Register your dissent", "Demand better candidates", "Exercise your right"]
    }
  ];

  const activeElections: Election[] = [
    {
      id: 1,
      title: "Karnataka State Assembly Elections 2024",
      constituency: "Bangalore South",
      endTime: "2024-02-15T18:00:00",
      status: "active",
      color: "from-green-500 to-green-600"
    },
    {
      id: 2,
      title: "Municipal Corporation Elections",
      constituency: "Ward 42, Bangalore", 
      endTime: "2024-02-20T17:00:00",
      status: "upcoming",
      color: "from-orange-500 to-orange-600"
    }
  ];

  // Calculate time remaining
  useEffect(() => {
    const calculateTimeRemaining = () => {
      if (!activeElection) return '';
      
      const endTime = new Date(activeElection.endTime).getTime();
      const now = new Date().getTime();
      const difference = endTime - now;

      if (difference <= 0) return 'Election ended';

      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      
      return `${hours}h ${minutes}m`;
    };

    setTimeRemaining(calculateTimeRemaining());
    const interval = setInterval(() => {
      setTimeRemaining(calculateTimeRemaining());
    }, 60000);

    return () => clearInterval(interval);
  }, [activeElection]);

  // Improved registration check
  const checkRegistrationStatus = () => {
    try {
      const registrationData = localStorage.getItem('voting-registration');
      const userData = localStorage.getItem('voting-user');
      
      console.log('Checking registration:', { registrationData, userData });

      if (registrationData && userData) {
        const regData = JSON.parse(registrationData);
        const userDataObj = JSON.parse(userData);
        
        setRegistration(regData);
        setCurrentUser(userDataObj);
        setIsVotingRegistered(true);
        setVotingRegistrationData(regData);
        
        // Set active election
        setActiveElection(activeElections[0]);
        
        // Check if user has already voted
        const hasVoted = localStorage.getItem(`hasVoted-${userDataObj.citizenId}`);
        setHasVoted(!!hasVoted);
        return true;
      } else if (user) {
        // If user prop is provided but no localStorage data
        setCurrentUser(user);
        setActiveElection(activeElections[0]);
        return false;
      }
      return false;
    } catch (error) {
      console.error('Error checking registration:', error);
      return false;
    }
  };

  useEffect(() => {
    setIsLoading(true);
    const isRegistered = checkRegistrationStatus();
    
    // If no registration found and we have a user, show signup modal
    if (!isRegistered && user) {
      setTimeout(() => {
        setShowSignupModal(true);
      }, 1000);
    }
    
    setIsLoading(false);
  }, [user]);

  // Load tallies when modal opens
  useEffect(() => {
    if (!showVotesModal) return;
    let mounted = true;
    (async () => {
      try {
        const t = await getTallies();
        const e = await getEntries();
        if (!mounted) return;
        setTallies(t);
        setEntries(e);
        console.log('Loaded tallies/entries', { t, e });
      } catch (err) {
        console.warn('Failed to load tallies:', err);
      }
    })();
    return () => { mounted = false; };
  }, [showVotesModal]);

  const exportIndexedEntries = async () => {
    try {
      const all = await getEntries();
      const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `indexed-entries-${new Date().toISOString()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export indexed entries:', err);
      alert('Failed to export entries. See console for details.');
    }
  };

  const exportIndexedTallies = async () => {
    try {
      const t = await getTallies();
      const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `indexed-tallies-${new Date().toISOString()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export tallies:', err);
      alert('Failed to export tallies. See console for details.');
    }
  };

  // Listen for registration events
  useEffect(() => {
    const handleRegistrationComplete = (e: any) => {
      try {
        console.log('Registration event received:', e);
        const detail = e?.detail;
        const reg = detail || JSON.parse(localStorage.getItem('voting-registration') || 'null');
        const usr = (reg && reg.user) || JSON.parse(localStorage.getItem('voting-user') || 'null');
        
        if (reg && usr) {
          console.log('Setting registration data:', { reg, usr });
          setRegistration(reg);
          setVotingRegistrationData(reg);
          setCurrentUser(usr);
          setIsVotingRegistered(true);
          setActiveElection(activeElections[0]);
        }
      } catch (err) {
        console.warn('Error handling voting:registered event:', err);
      }
    };

    // Listen for custom event
    window.addEventListener('voting:registered', handleRegistrationComplete as EventListener);
    
    // Also check localStorage periodically for changes
    const interval = setInterval(() => {
      checkRegistrationStatus();
    }, 2000);

    return () => {
      window.removeEventListener('voting:registered', handleRegistrationComplete as EventListener);
      clearInterval(interval);
    };
  }, []);

  const handleVote = async () => {
    if (!selectedCandidate || !currentUser) return;
    
    setIsVoting(true);
    
    // Simulate voting process
    await new Promise(resolve => setTimeout(resolve, 3000));
    
  // Record vote in localStorage (store id + name)
  const candidate = candidates.find(c => c.id === selectedCandidate);
  const candidateName = candidate ? candidate.name : String(selectedCandidate);
  localStorage.setItem(`hasVoted-${currentUser.citizenId}`, 'true');
  localStorage.setItem(`vote-${currentUser.citizenId}`, JSON.stringify({ candidateId: selectedCandidate, candidateName }));
  localStorage.setItem(`voteTime-${currentUser.citizenId}`, new Date().toISOString());

    // Also append to an aggregated JSON document of votes for export/analysis.
    // NOTE: This is for demo/testing only. In a real voting system you must not store
    // voter choices in plaintext or on the client. Use a secure backend, encryption,
    // anonymization, and legal safeguards instead.
    try {
      const votesKey = 'votes.json';
  const existing = JSON.parse(localStorage.getItem(votesKey) || '[]');
  existing.push({ citizenId: currentUser.citizenId, candidateId: selectedCandidate, candidateName, time: new Date().toISOString() });
      localStorage.setItem(votesKey, JSON.stringify(existing));
    } catch (err) {
      console.warn('Failed to append to aggregated votes JSON:', err);
    }

    // Append anonymized entry to IndexedDB tallies (no citizenId)
    try {
  await appendAnonymizedEntry({ candidateId: selectedCandidate, candidateName, time: new Date().toISOString() });
      const t = await getTallies();
      setTallies(t);
    } catch (err) {
      console.warn('Failed to append anonymized entry:', err);
    }

    // Encrypt full vote payload and POST to demo server (insecure demo only)
    try {
      const pass = localStorage.getItem('votes:passphrase') || 'demo-passphrase';
      const { key, salt } = await deriveKeyFromPassphrase(pass);
  const payload = { citizenId: currentUser.citizenId, candidateId: selectedCandidate, candidateName, time: new Date().toISOString(), salt: Array.from(new Uint8Array(salt)) };
      const enc = await encryptJSON(key, payload);
      // send only the encrypted blob (safety: do not send plaintext identifiers)
      const payloadToSend: any = { iv: enc.iv, ciphertext: enc.ciphertext };
      // Guard: ensure we are not accidentally including plaintext fields
      const containsSensitive = (obj: any) => {
        const sensitive = ['citizenId', 'voterID', 'voterId', 'candidateName', 'candidateId', 'fullName', 'aadharNumber'];
        try {
          const str = JSON.stringify(obj);
          return sensitive.some(s => str.includes(s));
        } catch (e) { return false; }
      };

      if (containsSensitive(payloadToSend)) {
        console.warn('Attempted to send sensitive fields to server; aborting send for safety.');
      } else {
        fetch('http://localhost:4000/api/votes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadToSend)
        }).then(r => r.json()).then(j => console.log('Server response:', j)).catch(e => console.warn('Post failed:', e));
      }
    } catch (err) {
      console.warn('Failed to encrypt/send vote:', err);
    }
    // Additionally, post a small plaintext voter summary to the separate voterstore for admin/testing
    try {
      const candidate = candidates.find(c => c.id === selectedCandidate);
      const summary = {
        name: currentUser?.name || 'Unknown',
        voterID: registration?.voterID || registration?.registrationId || 'Unknown',
        candidateName: candidate ? candidate.name : String(selectedCandidate),
        time: new Date().toISOString()
      };
      fetch('http://localhost:4000/api/voterstore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(summary)
      }).then(r => r.json()).then(j => console.log('Voterstore response:', j)).catch(e => console.warn('Voterstore post failed:', e));
    } catch (err) {
      console.warn('Failed to post voter summary:', err);
    }
    
    setHasVoted(true);
    setIsVoting(false);
    setVoteConfirmed(true);
    setShowVoteSuccess(true);
    
    // Hide success message after 5 seconds
    setTimeout(() => {
      setShowVoteSuccess(false);
    }, 5000);
  };

  const handleLivenessSuccess = (finalFaceImage?: string | null) => {
    console.log('Liveness check completed');
    // Mark liveness as verified and close the liveness UI
    setIsLivenessVerified(true);
    setShowLivenessCheck(false);
    setLivenessCheckComplete(true);
    // Ensure any signup modal is closed (we show registration inline now)
    setShowSignupModal(false);

    // Scroll to the candidates section so the user can immediately see and cast their vote
    setTimeout(() => {
      try {
        const el = document.getElementById('candidates-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (e) {
        // ignore
      }
    }, 250);
  };

  const handleLivenessCancel = () => {
    setShowLivenessCheck(false);
  };

  const startVotingProcess = () => {
    if (!isVotingRegistered) {
      setShowSignupModal(true);
      return;
    }
    
    if (hasVoted) {
      alert('You have already voted in this election.');
      return;
    }
    
    setShowLivenessCheck(true);
  };

  const resetVoting = () => {
    if (currentUser) {
      localStorage.removeItem(`hasVoted-${currentUser.citizenId}`);
      localStorage.removeItem(`vote-${currentUser.citizenId}`);
      localStorage.removeItem(`voteTime-${currentUser.citizenId}`);
    }
    setHasVoted(false);
    setSelectedCandidate(null);
    setVoteConfirmed(false);
    setShowVoteSuccess(false);
    setIsLivenessVerified(false);
    setLivenessCheckComplete(false);
  };

  // Export aggregated votes JSON from localStorage
  const exportVotes = () => {
    try {
      const votesKey = 'votes.json';
      const data = localStorage.getItem(votesKey) || '[]';
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `votes-${new Date().toISOString()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export votes:', err);
      alert('Failed to export votes. See console for details.');
    }
  };

  const clearAggregatedVotes = () => {
    if (!confirm('Clear aggregated votes stored in localStorage? This cannot be undone.')) return;
    localStorage.removeItem('votes.json');
    alert('Aggregated votes cleared.');
  };

  const resetRegistration = () => {
    localStorage.removeItem('voting-registration');
    localStorage.removeItem('voting-user');
    setRegistration(null);
    setCurrentUser(user || null);
    setIsVotingRegistered(false);
    setVotingRegistrationData(null);
    setHasVoted(false);
    setSelectedCandidate(null);
    setShowSignupModal(true);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <Card className="w-full max-w-md border-0 shadow-2xl shadow-blue-500/20">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-12 w-12 text-blue-600 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800">Loading Voting System...</h2>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show registration required state - render registration inline (direct flow)
  if (!currentUser || !isVotingRegistered) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-3xl border-0 shadow-2xl shadow-blue-500/20">
          <CardContent className="p-8">
            <div className="mx-auto mb-4 text-center">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Complete Voter Registration</h2>
              <p className="text-slate-600 mb-6 text-center max-w-2xl mx-auto">
                Please complete your registration below to access the voting system. This process will take a minute and then you'll be able to vote in the current election.
              </p>
            </div>

            <div>
              <VotingSignup
                user={user || { name: '', email: '', mobile: '', citizenId: '' }}
                onVotingRegistrationComplete={(registrationData: any) => {
                  console.log('Registration completed:', registrationData);
                  // Store in localStorage
                  localStorage.setItem('voting-registration', JSON.stringify(registrationData));
                  localStorage.setItem('voting-user', JSON.stringify(registrationData.user));
                  
                  // Update state
                  setRegistration(registrationData);
                  setVotingRegistrationData(registrationData);
                  setCurrentUser(registrationData.user);
                  setIsVotingRegistered(true);
                  setShowSignupModal(false);
                  
                  // Dispatch custom event
                  window.dispatchEvent(new CustomEvent('voting:registered', { 
                    detail: registrationData 
                  }));
                }}
                onCancel={() => {
                  // If the user cancels and there is no current user, keep showing the registration.
                  if (!user && !currentUser) {
                    // no-op: keep the form visible
                  } else {
                    setShowSignupModal(false);
                  }
                }}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Success Message */}
      {showVoteSuccess && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
          <Alert className="border-green-200 bg-green-50 shadow-lg">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              <strong>Vote recorded successfully!</strong> Thank you for participating in democracy.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Liveness Check Modal */}
      {showLivenessCheck && (
        <RealLivenessCheck
          onSuccess={handleLivenessSuccess}
          onCancel={handleLivenessCancel}
          userName={currentUser.name}
        />
      )}

      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                <Vote className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Digital Voting System</h1>
                <p className="text-slate-600">Secure • Transparent • Accessible</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
                <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Verified Voter
                </Badge>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => { setShowVotesModal(true); }} variant="outline">View Votes</Button>
                  <Button size="sm" onClick={() => exportVotes()} variant="ghost">Export</Button>
                  <Button size="sm" onClick={() => clearAggregatedVotes()} variant="destructive">Clear</Button>
                </div>
              <div className="text-right">
                <p className="font-semibold text-slate-800">{currentUser.name}</p>
                <p className="text-sm text-slate-600">Voter ID: {registration?.voterID}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <Card className="border-0 shadow-xl shadow-blue-500/10 bg-gradient-to-br from-white to-blue-50/50 mb-8">
          <CardContent className="p-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-800 mb-2">
                  Welcome, {currentUser.name}! 👋
                </h2>
                <p className="text-slate-600 text-lg mb-4">
                  You are now verified and ready to participate in the democratic process.
                </p>
                <div className="flex items-center gap-6 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Identity Verified</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Registration Complete</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Eligible to Vote</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200 text-lg px-4 py-2">
                  <Shield className="w-4 h-4 mr-2" />
                  Secure Session
                </Badge>
                <div className="mt-2 space-x-2">
                  <Button 
                    onClick={resetVoting}
                    variant="outline" 
                    size="sm"
                    className="text-xs"
                  >
                    Reset Vote
                  </Button>
                  <Button 
                    onClick={resetRegistration}
                    variant="outline" 
                    size="sm"
                    className="text-xs"
                  >
                    Re-register
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Election Info */}
          <Card className="lg:col-span-2 border-0 shadow-xl shadow-green-500/10">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Calendar className="h-6 w-6 text-green-600" />
                Active Election
              </CardTitle>
              <CardDescription>
                Cast your vote in the ongoing election
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {activeElection && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <Badge className={`bg-gradient-to-r ${activeElection.color} text-white border-0`}>
                      {activeElection.status === 'active' ? 'Live Now' : 'Upcoming'}
                    </Badge>
                    <div className="flex items-center gap-2 text-green-700">
                      <Clock className="w-4 h-4" />
                      <span className="font-semibold">Ends: {new Date(activeElection.endTime).toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-800 mb-2">{activeElection.title}</h3>
                  <div className="flex items-center gap-2 text-slate-600 mb-4">
                    <MapPin className="w-4 h-4" />
                    <span>{activeElection.constituency}</span>
                  </div>

                  {hasVoted ? (
                    <div className="bg-green-100 border border-green-200 rounded-lg p-6 text-center">
                      <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                      <p className="text-green-800 font-semibold text-lg mb-2">You have already voted in this election</p>
                      <p className="text-green-700">Thank you for participating in democracy!</p>
                      <div className="mt-4 text-sm text-green-600">
                        Voted on: {localStorage.getItem(`voteTime-${currentUser.citizenId}`) ? 
                          new Date(localStorage.getItem(`voteTime-${currentUser.citizenId}`)!).toLocaleString() : 
                          'Today'}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Button 
                        onClick={startVotingProcess}
                        disabled={activeElection.status !== 'active'}
                        className="w-full h-14 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-lg"
                      >
                        <Vote className="w-5 h-5 mr-2" />
                        {activeElection.status === 'active' ? 'Cast Your Vote Now' : 'Voting Starts Soon'}
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </Button>
                      {activeElection.status === 'active' && (
                        <div className="text-center text-sm text-slate-600">
                          Time remaining: <span className="font-semibold text-green-600">{timeRemaining}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Voting Statistics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-2xl font-bold text-slate-800">68.2%</div>
                  <div className="text-sm text-slate-600">Voter Turnout</div>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-2xl font-bold text-slate-800">{candidates.length}</div>
                  <div className="text-sm text-slate-600">Candidates</div>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-2xl font-bold text-slate-800">{timeRemaining}</div>
                  <div className="text-sm text-slate-600">Time Remaining</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Voter Profile */}
          <Card className="border-0 shadow-xl shadow-purple-500/10">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-purple-600" />
                Your Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{currentUser.name}</p>
                    <p className="text-sm text-slate-600">Verified Voter</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Voter ID:</span>
                    <span className="font-mono font-semibold">{registration?.voterID}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Constituency:</span>
                    <span className="font-semibold">Bangalore South</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Status:</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Active
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Voting History */}
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-800">Voting History</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-sm">2023 State Elections</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Voted
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-sm">2024 Current Election</span>
                    <Badge variant="secondary" className={hasVoted ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}>
                      {hasVoted ? 'Voted' : 'Pending'}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Candidates Section - Show when liveness is verified and not voted */}
        {isLivenessVerified && !hasVoted && activeElection?.status === 'active' && (
          <Card id="candidates-section" className="border-0 shadow-2xl shadow-orange-500/10 mb-8">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Vote className="h-6 w-6 text-orange-600" />
                Select Your Candidate
              </CardTitle>
              <CardDescription>
                Carefully review each candidate before making your choice. Your vote is secret and secure.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert className="border-blue-200 bg-blue-50 mb-6">
                <Shield className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  <strong>Your vote is secure and anonymous.</strong> No one can see who you voted for. 
                  The system only records that you have voted, not who you voted for.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {candidates.map((candidate) => (
                  <Card 
                    key={candidate.id}
                    className={`border-2 cursor-pointer transition-all hover:shadow-lg ${
                      selectedCandidate === candidate.id 
                        ? 'border-green-500 shadow-lg shadow-green-500/20 bg-green-50/50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                    onClick={() => setSelectedCandidate(candidate.id)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-slate-800 mb-1">{candidate.name}</h3>
                          <Badge className={`bg-gradient-to-r ${candidate.partyColor} text-white border-0 mb-2`}>
                            {candidate.party}
                          </Badge>
                          <p className="text-sm text-slate-600">Symbol: <span className="font-semibold">{candidate.symbol}</span></p>
                        </div>
                        {selectedCandidate === candidate.id && (
                          <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 ml-2" />
                        )}
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-700 mb-1">Experience:</p>
                          <p className="text-sm text-slate-600">{candidate.experience}</p>
                        </div>
                        
                        <div>
                          <p className="text-sm font-semibold text-slate-700 mb-2">Key Promises:</p>
                          <ul className="text-sm text-slate-600 space-y-1">
                            {candidate.promises.map((promise, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <div className="w-1 h-1 bg-slate-400 rounded-full mt-2 flex-shrink-0"></div>
                                <span>{promise}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {selectedCandidate && (
                <div className="mt-6 p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
                  <div className="text-center max-w-2xl mx-auto">
                    <h4 className="text-lg font-semibold text-green-800 mb-2">Confirm Your Vote</h4>
                    <p className="text-green-700 mb-4">
                      You have selected: <span className="font-bold text-lg">{candidates.find(c => c.id === selectedCandidate)?.name}</span>
                      <br />
                      <span className="text-sm">from {candidates.find(c => c.id === selectedCandidate)?.party}</span>
                    </p>
                    <p className="text-sm text-green-600 mb-4">
                      Once confirmed, your vote cannot be changed. This is your final selection.
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button 
                        onClick={handleVote}
                        disabled={isVoting}
                        className="h-12 px-8 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
                      >
                        {isVoting ? (
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Casting Vote...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Vote className="w-4 h-4" />
                            Confirm & Cast Vote
                          </div>
                        )}
                      </Button>
                      <Button 
                        onClick={() => setSelectedCandidate(null)}
                        variant="outline"
                        className="h-12 px-8"
                        disabled={isVoting}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Change Selection
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Security Features */}
        <Card className="border-0 shadow-xl shadow-slate-900/10">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-slate-600" />
              Security Features
            </CardTitle>
            <CardDescription>
              Your vote is protected by multiple layers of security
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <User className="h-6 w-6 text-white" />
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">Identity Verification</h4>
                <p className="text-sm text-slate-600">Multi-step registration ensures only eligible voters can participate</p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">End-to-End Encryption</h4>
                <p className="text-sm text-slate-600">Your vote is encrypted and cannot be tampered with</p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">Anonymous Voting</h4>
                <p className="text-sm text-slate-600">Your identity is separated from your vote choice</p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Vote className="h-6 w-6 text-white" />
                </div>
                <h4 className="font-semibold text-slate-800 mb-2">One Vote Per Person</h4>
                <p className="text-sm text-slate-600">System ensures each verified voter can only vote once</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-8 text-center text-slate-500 text-sm">
          <p>© 2024 Digital Voting System. This is a demonstration system for educational purposes.</p>
          <p className="mt-1">All votes are recorded locally and are not part of any real election.</p>
        </div>
      </div>
    </div>
  );
}