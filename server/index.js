const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '2mb' }));

const STORE_PATH = path.join(__dirname, 'votes_store.json');

// Ensure store exists
if (!fs.existsSync(STORE_PATH)) {
  fs.writeFileSync(STORE_PATH, '[]');
}

app.post('/api/votes', (req, res) => {
  try {
    const incoming = req.body;
    if (!incoming) return res.status(400).json({ error: 'Missing vote payload' });

    // Helper to strip known sensitive keys
    const sanitize = (obj) => {
      if (!obj || typeof obj !== 'object') return obj;
      const copy = { ...obj };
      const sensitive = ['citizenId', 'voterID', 'voterId', 'candidateName', 'candidateId', 'candidateID', 'fullName', 'aadharNumber'];
      sensitive.forEach(k => {
        if (k in copy) {
          try { delete copy[k]; } catch (e) {}
        }
      });
      return copy;
    };

    // We accept either an encrypted object { iv, ciphertext } or a wrapper containing vote
    let sanitizedVote = null;

    // If the incoming body already contains iv/ciphertext, preserve those only
    if (incoming.iv && incoming.ciphertext) {
      sanitizedVote = { iv: String(incoming.iv), ciphertext: String(incoming.ciphertext) };
    } else if (incoming.vote && incoming.vote.iv && incoming.vote.ciphertext) {
      sanitizedVote = { iv: String(incoming.vote.iv), ciphertext: String(incoming.vote.ciphertext) };
    } else {
      // Fallback: sanitize the object by removing sensitive keys before storing
      sanitizedVote = sanitize(incoming.vote || incoming);
    }

    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const arr = JSON.parse(raw || '[]');
    arr.push({ receivedAt: new Date().toISOString(), vote: sanitizedVote });
    fs.writeFileSync(STORE_PATH, JSON.stringify(arr, null, 2));

    console.log('Received vote payload, total stored:', arr.length);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to store vote:', err);
    res.status(500).json({ error: 'Failed to store vote' });
  }
});

app.get('/api/votes', (req, res) => {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    res.type('application/json').send(raw);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read store' });
  }
});

// Plaintext voter-store for admin/testing (separate from encrypted vote store)
const VOTER_STORE_PATH = path.join(__dirname, 'voterstore.json');
if (!fs.existsSync(VOTER_STORE_PATH)) {
  fs.writeFileSync(VOTER_STORE_PATH, '[]');
}

app.post('/api/voterstore', (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'Invalid payload' });
    const raw = fs.readFileSync(VOTER_STORE_PATH, 'utf8') || '[]';
    const arr = JSON.parse(raw || '[]');
    arr.push({ receivedAt: new Date().toISOString(), ...payload });
    fs.writeFileSync(VOTER_STORE_PATH, JSON.stringify(arr, null, 2));
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to store voter summary:', err);
    res.status(500).json({ error: 'Failed to store voter summary' });
  }
});

app.get('/api/voterstore', (req, res) => {
  try {
    const raw = fs.readFileSync(VOTER_STORE_PATH, 'utf8') || '[]';
    res.type('application/json').send(raw);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read voter store' });
  }
});

// Simple admin page to view stored votes
app.get('/admin', (req, res) => {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8') || '[]';
    let arr = [];
    try { arr = JSON.parse(raw || '[]'); } catch (e) { arr = []; }

    // Redact any remaining known sensitive fields for safety before rendering
    const redact = (obj) => {
      if (!obj || typeof obj !== 'object') return obj;
      const copy = JSON.parse(JSON.stringify(obj));
      const sensitive = ['citizenId', 'voterID', 'voterId', 'candidateName', 'candidateId', 'candidateID', 'fullName', 'aadharNumber'];
      const walk = (o) => {
        if (!o || typeof o !== 'object') return;
        sensitive.forEach(k => {
          if (k in o) o[k] = '[REDACTED]';
        });
        Object.keys(o).forEach(key => {
          if (typeof o[key] === 'object') walk(o[key]);
        });
      };
      walk(copy);
      return copy;
    };

    const safe = arr.map((it) => ({ receivedAt: it.receivedAt, vote: redact(it.vote) }));
    const safeJson = JSON.stringify(safe, null, 2).replace(/</g,'&lt;');
    // Also include the plaintext voterstore for admin testing (no redaction)
    let voterJson = '[]';
    try { voterJson = fs.readFileSync(VOTER_STORE_PATH, 'utf8') || '[]'; } catch (e) { voterJson = '[]'; }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Votes Admin</title></head><body><h1>Stored Votes (redacted)</h1><pre>${safeJson}</pre><h2>Voter Store (plaintext)</h2><pre>${voterJson.replace(/</g,'&lt;')}</pre></body></html>`;
    res.type('text/html').send(html);
  } catch (err) {
    res.status(500).send('Failed to load admin');
  }
});

// One-time cleanup endpoint to sanitize existing stored votes (removes known sensitive fields)
app.post('/admin/cleanup', (req, res) => {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8') || '[]';
    let arr = [];
    try { arr = JSON.parse(raw || '[]'); } catch (e) { arr = []; }

    const sensitive = ['citizenId', 'voterID', 'voterId', 'candidateName', 'candidateId', 'candidateID', 'fullName', 'aadharNumber'];

    const clean = arr.map(item => {
      const vote = item.vote;
      if (!vote || typeof vote !== 'object') return item;
      // If vote looks like encrypted object (iv + ciphertext) leave as-is
      if (vote.iv && vote.ciphertext) return { receivedAt: item.receivedAt, vote: { iv: String(vote.iv), ciphertext: String(vote.ciphertext) } };
      // Otherwise create a sanitized copy
      const copy = JSON.parse(JSON.stringify(item));
      const walk = (o) => {
        if (!o || typeof o !== 'object') return;
        sensitive.forEach(k => { if (k in o) o[k] = '[REDACTED]'; });
        Object.keys(o).forEach(k => { if (typeof o[k] === 'object') walk(o[k]); });
      };
      walk(copy);
      return copy;
    });

    fs.writeFileSync(STORE_PATH, JSON.stringify(clean, null, 2));
    res.json({ ok: true, cleaned: clean.length });
  } catch (err) {
    console.error('Cleanup failed:', err);
    res.status(500).json({ error: 'Cleanup failed' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Demo votes server listening on http://localhost:${port}`));
