require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const supabase = require('./lib/supabase');
const authMiddleware = require('./lib/auth');
const app = express();
// Render (and most hosts) sit behind one proxy; needed so rate limits see real client IPs
app.set('trust proxy', 1);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts
  message: { error: 'Too many login attempts, please try again after 15 minutes' }
});

const ocrLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 requests per hour
  message: { error: 'OCR quota reached, please try again later' }
});

// Admin auth endpoint
app.post('/api/admin/login', authLimiter, (req, res) => {
  const { email, password } = req.body;
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    return res.status(503).json({ success: false, message: 'Admin login is not configured' });
  }
  if (authMiddleware.checkCredentials(email, password)) {
    res.json({ success: true, token: authMiddleware.issueToken() });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

// Lets the admin page check whether a stored token is still valid
app.get('/api/admin/verify', (req, res) => {
  res.json({ valid: authMiddleware.isAdminRequest(req) });
});

// Protect all destructive actions under /api/
app.use('/api', authMiddleware);

// Routes
app.use('/api/posts', require('./routes/posts'));
app.use('/api/articles', require('./routes/articles'));
app.use('/api/books', require('./routes/books'));
app.use('/api/feedbacks', require('./routes/feedbacks'));
app.use('/api/settings', require('./routes/settings'));

// OCR endpoint using Hybrid Engine (Gemini with Mistral Fallback)
const OCR_PROMPT = [
  'Transcribe the handwritten text in this image exactly as written.',
  'Keep the original wording, spelling, punctuation and line/paragraph breaks.',
  'Put headings and titles on their own line.',
  'Do not add commentary, explanations, markdown symbols or quotes. Output only the transcribed text.',
].join(' ');
// Gemini model names get retired, so try the configured/alias names first and,
// if Google says they're gone (404), ask which vision-capable Flash models this key can use.
let cachedGeminiModel = null;
async function listGeminiFlashModels(key) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${key}`);
  const d = await r.json().catch(() => ({}));
  return (d.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /flash/.test(n) && !/(tts|audio|image|live|embedding|thinking-exp)/.test(n))
    .sort((a, b) => Number(/lite/.test(a)) - Number(/lite/.test(b)) || Number(/preview|exp/.test(a)) - Number(/preview|exp/.test(b)));
}
async function geminiOcr(key, base64Data, mimeType) {
  const tried = new Set();
  let candidates = [cachedGeminiModel, process.env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(Boolean);
  let discovered = false;
  let lastError = 'no model available';
  while (true) {
    if (!candidates.length) {
      if (discovered) break;
      discovered = true;
      candidates = (await listGeminiFlashModels(key)).filter(m => !tried.has(m)).slice(0, 4);
      console.log('Gemini models available to this key:', candidates.join(', ') || 'none');
      if (!candidates.length) break;
    }
    const model = candidates.shift();
    if (tried.has(model)) continue;
    tried.add(model);
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
      method: 'POST',
      signal: AbortSignal.timeout(40000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: OCR_PROMPT }, { inline_data: { mime_type: mimeType, data: base64Data } }] }],
        generationConfig: { temperature: 0 },
      }),
    });
    } catch (e) {
      lastError = `${model}: ${e.name === 'TimeoutError' ? 'timed out' : e.message}`;
      console.warn('Gemini attempt failed:', lastError);
      continue;
    }
    const d = await r.json().catch(() => ({}));
    const text = d.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (r.ok && text) { cachedGeminiModel = model; return text; }
    lastError = `${model} (${r.status}): ${d.error?.message || 'no text returned'}`;
    console.warn('Gemini attempt failed:', lastError);
    if (r.status === 401 || r.status === 403) break; // bad key: another model won't help
    // 404 (retired), 400, 429 (rate limit), 5xx (overloaded): try the next model
  }
  throw new Error(`Gemini OCR failed: ${lastError}`);
}

app.post('/api/ocr', ocrLimiter, async (req, res) => {
  try {
    const { imageData, mimeType = 'image/jpeg' } = req.body;
    if (!imageData) return res.status(400).json({ error: 'No image data provided' });

    const geminiKey = process.env.GEMINI_API_KEY;
    const mistralKey = process.env.MISTRAL_API_KEY;

    const base64Data = imageData.replace(/^data:[^;]+;base64,/, '');

    // Attempt 1: Gemini (Preferred)
    if (geminiKey) {
      try {
        const text = await geminiOcr(geminiKey, base64Data, mimeType);
        if (text) return res.json({ text });
      } catch (gErr) {
        console.warn('Gemini OCR failed:', gErr.message, mistralKey ? '- trying Mistral' : '');
        if (!mistralKey) throw gErr;
      }
    }

    // Attempt 2: Mistral (Reliable Fallback)
    if (!mistralKey) throw new Error('No OCR key configured. Add GEMINI_API_KEY or MISTRAL_API_KEY in Render.');

    const dataUrl = `data:${mimeType};base64,${base64Data}`;
    const mistralResponse = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${mistralKey}`,
      },
      body: JSON.stringify({
        model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: dataUrl },
            { type: 'text', text: OCR_PROMPT },
          ],
        }],
      }),
    });

    const mData = await mistralResponse.json().catch(() => ({}));
    if (!mistralResponse.ok) {
      const detail = mData.error?.message || mData.message || (typeof mData.detail === 'string' ? mData.detail : JSON.stringify(mData.detail || mData));
      console.error(`Mistral OCR failed (${mistralResponse.status}):`, detail);
      throw new Error(`Mistral OCR failed (${mistralResponse.status}): ${detail}`);
    }

    const text = mData.choices?.[0]?.message?.content || '';
    if (!text) throw new Error('No text detected by any engine.');
    
    res.json({ text: text.trim() });
  } catch (err) {
    console.error('Hybrid OCR error:', err.message);
    res.status(500).json({ error: err.message || 'OCR failed' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: `Suhani's Literary API is running 🕯️ (Supabase Mode)` 
  });
});

// Serve the built React client (used on Render / any single-server host)
const path = require('path');
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));

// Start server only if NOT in Vercel environment
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🕯️ Server running on http://localhost:${PORT}`);
    console.log(`📦 Data storage: Supabase PostgreSQL ⚡`);
  });
}

// Export for Vercel Serverless Functions
module.exports = app;
