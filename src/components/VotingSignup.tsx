import React, { useState } from 'react';

// Simple inline UI components (no external dependencies)
const Card = ({ children, className = '' }: any) => (
  <div className={`border rounded-lg p-4 bg-white shadow-sm ${className}`}>{children}</div>
);
const CardHeader = ({ children, className = '' }: any) => (
  <div className={`pb-4 ${className}`}>{children}</div>
);
const CardTitle = ({ children, className = '' }: any) => (
  <h3 className={`text-lg font-semibold ${className}`}>{children}</h3>
);
const CardDescription = ({ children, className = '' }: any) => (
  <p className={`text-gray-600 ${className}`}>{children}</p>
);
const CardContent = ({ children, className = '' }: any) => (
  <div className={className}>{children}</div>
);
const Button = ({ children, onClick, className = '', ...props }: any) => (
  <button
    onClick={onClick}
    className={`bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors ${className}`}
    {...props}
  >
    {children}
  </button>
);
const Input = ({ ...props }: any) => (
  <input
    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    {...props}
  />
);
const Label = ({ children, ...props }: any) => (
  <label className="block text-sm font-medium text-gray-700 mb-1" {...props}>
    {children}
  </label>
);

interface User {
  name: string;
  email: string;
  mobile: string;
  citizenId: string;
}

interface VotingSignupProps {
  user: User;
  onVotingRegistrationComplete: (voterData: any) => void;
  onCancel: () => void;
}

interface VoterData {
  aadharNumber: string;
  voterID: string;
  fullName: string;
  dateOfBirth: string;
  mobile: string;
}

export function VotingSignup({ user, onVotingRegistrationComplete, onCancel }: VotingSignupProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showAadhar, setShowAadhar] = useState(false);
  const [registrationDone, setRegistrationDone] = useState(false);

  const [voterData, setVoterData] = useState<VoterData>({
    aadharNumber: '',
    voterID: '',
    fullName: user.name,
    dateOfBirth: '',
    mobile: user.mobile,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!voterData.aadharNumber.trim()) {
      newErrors.aadharNumber = 'Aadhar number is required';
    } else if (!/^\d{12}$/.test(voterData.aadharNumber)) {
      newErrors.aadharNumber = 'Please enter a valid 12-digit Aadhar number';
    }
    if (!voterData.voterID.trim()) {
      newErrors.voterID = 'Voter ID is required';
    }
    if (!voterData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    if (!voterData.dateOfBirth) {
      newErrors.dateOfBirth = 'Date of birth is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setVoterData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const completeRegistration = async () => {
    if (!validate()) return;
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));

    const registrationData = {
      ...voterData,
      voterID: voterData.voterID.toUpperCase(),
      registrationId: `VR${Math.random().toString().substr(2, 8)}`,
      registrationDate: new Date().toISOString(),
      eligibilityVerified: true,
      user, // ✅ Required for VotingSystem to detect registration
    };

    localStorage.setItem('voting-registration', JSON.stringify(registrationData));
    localStorage.setItem('voting-user', JSON.stringify(user));

    onVotingRegistrationComplete(registrationData);
    setRegistrationDone(true);
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-0 shadow-2xl">
        {!registrationDone ? (
          <>
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl text-slate-800 mb-2">Voting Registration</CardTitle>
              <CardDescription>Complete your voter details to proceed</CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="aadharNumber">Aadhar Number</Label>
                <div className="relative">
                  <Input
                    id="aadharNumber"
                    type={showAadhar ? 'text' : 'password'}
                    placeholder="Enter 12-digit Aadhar number"
                    value={voterData.aadharNumber}
                    onChange={(e: any) =>
                      handleInputChange('aadharNumber', e.target.value.replace(/\D/g, '').slice(0, 12))
                    }
                  />
                  <button
                    type="button"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowAadhar(!showAadhar)}
                  >
                    {showAadhar ? '🙈' : '👁️'}
                  </button>
                </div>
                {errors.aadharNumber && <p className="text-red-500 text-sm">{errors.aadharNumber}</p>}
              </div>

              <div>
                <Label htmlFor="voterID">Voter ID</Label>
                <Input
                  id="voterID"
                  placeholder="Enter Voter ID"
                  value={voterData.voterID}
                  onChange={(e: any) => handleInputChange('voterID', e.target.value.toUpperCase().slice(0, 10))}
                />
                {errors.voterID && <p className="text-red-500 text-sm">{errors.voterID}</p>}
              </div>

              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  placeholder="Enter full name"
                  value={voterData.fullName}
                  onChange={(e: any) => handleInputChange('fullName', e.target.value)}
                />
                {errors.fullName && <p className="text-red-500 text-sm">{errors.fullName}</p>}
              </div>

              <div>
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={voterData.dateOfBirth}
                  onChange={(e: any) => handleInputChange('dateOfBirth', e.target.value)}
                  max={new Date(Date.now() - 18 * 365 * 24 * 60 * 60 * 1000)
                    .toISOString()
                    .split('T')[0]}
                />
                {errors.dateOfBirth && <p className="text-red-500 text-sm">{errors.dateOfBirth}</p>}
              </div>

              <div className="flex gap-3 pt-4">
                <Button variant="outline" onClick={onCancel} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={completeRegistration} disabled={isLoading} className="flex-1">
                  {isLoading ? 'Registering...' : 'Complete Registration'}
                </Button>
              </div>
            </CardContent>
          </>
        ) : (
          <CardContent className="text-center space-y-6 py-6">
            <div className="text-4xl">✅</div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Registration Complete</h3>
            <p className="text-slate-600">You are now successfully registered for voting.</p>
            <Button onClick={onCancel} className="mt-4">
              Back to Home
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
