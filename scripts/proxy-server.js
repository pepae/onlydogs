import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

const CHIADO_API = 'https://shutter-api.chiado.staging.shutter.network/api';
const API_KEY = 'ffef9470a40cb81d0b3aecec7b43ac2b3e9770f164e22314ec1f2146fbd55d67';

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase limit for encrypted images
app.use(express.static(path.join(__dirname, '..')));

// Proxy endpoint for get_data_for_encryption
app.get('/api/get_data_for_encryption', async (req, res) => {
  try {
    const { address, identityPrefix, triggerDefinition } = req.query;
    const url = `${CHIADO_API}/get_data_for_encryption?address=${address}&identityPrefix=${identityPrefix}&triggerDefinition=${triggerDefinition}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Proxy endpoint for event/get_decryption_key
app.get('/api/event/get_decryption_key', async (req, res) => {
  try {
    const { identity, eon } = req.query;
    const url = `${CHIADO_API}/event/get_decryption_key?identity=${identity}&eon=${eon}`;
    
    console.log(`\n[GetKey] ============================================`);
    console.log(`[GetKey] Requesting event decryption key...`);
    console.log(`[GetKey] Identity: ${identity}`);
    console.log(`[GetKey] Eon: ${eon}`);
    
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      }
    });
    
    console.log(`[GetKey] Response status: ${response.status}`);
    
    if (response.status === 404) {
      console.log(`[GetKey] Key not found yet`);
      return res.status(404).json({ message: 'Key not found' });
    }
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[GetKey] Error:`, errorText);
      return res.status(response.status).json({ error: errorText });
    }
    
    const data = await response.json();
    console.log(`[GetKey] ✅ Key available!`);
    res.json(data);
  } catch (error) {
    console.error(`[GetKey] Exception:`, error.message);
    res.status(500).json({ error: error.message });
  }
});

// Proxy endpoint for get_event_decryption_key (old name)
app.get('/api/get_event_decryption_key', async (req, res) => {
  try {
    const { identity, eon } = req.query;
    const url = `${CHIADO_API}/get_event_decryption_key?identity=${identity}&eon=${eon}`;
    
    const response = await fetch(url);
    
    if (response.status === 404) {
      return res.status(404).json({ message: 'Key not found' });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Proxy endpoint for get_eon_key
app.get('/api/get_eon_key', async (req, res) => {
  try {
    const { eon } = req.query;
    const url = `${CHIADO_API}/get_eon_key?eon=${eon}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': 'Bearer ffef9470a40cb81d0b3aecec7b43ac2b3e9770f164e22314ec1f2146fbd55d67'
      }
    });
    const data = await response.json();
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Proxy endpoint for decrypt_commitment (POST from frontend, GET to API)
app.post('/api/decrypt_commitment', async (req, res) => {
  try {
    const { identity, encryptedCommitment, eon } = req.body;
    
    console.log(`\n[Decrypt] ============================================`);
    console.log(`[Decrypt] Identity: ${identity}`);
    console.log(`[Decrypt] Eon: ${eon}`);
    console.log(`[Decrypt] Encrypted data length: ${encryptedCommitment?.length || 0}`);
    
    // Forward as GET to Shutter API (API expects GET with query params)
    const url = `${CHIADO_API}/decrypt_commitment?identity=${identity}&encryptedCommitment=${encodeURIComponent(encryptedCommitment)}&eon=${eon}`;
    
    console.log(`[Decrypt] Calling: ${CHIADO_API}/decrypt_commitment`);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      }
    });
    
    console.log(`[Decrypt] Response status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Decrypt] API error:`, errorText);
      return res.status(response.status).json({ error: errorText });
    }
    
    const data = await response.json();
    console.log(`[Decrypt] Success!`);
    res.json(data);
  } catch (error) {
    console.error(`[Decrypt] Exception:`, error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get dog identity data
app.get('/api/dog-identity/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const identitiesPath = path.join(__dirname, '..', 'data', 'identities.json');
    
    if (!fs.existsSync(identitiesPath)) {
      return res.status(404).json({ error: 'Identities not registered yet' });
    }
    
    const identities = JSON.parse(fs.readFileSync(identitiesPath, 'utf8'));
    const identity = identities[index];
    
    if (!identity) {
      return res.status(404).json({ error: 'Identity not found for this dog' });
    }
    
    res.json(identity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Event decryption key endpoint
app.get('/api/event/get_decryption_key', async (req, res) => {
  try {
    const { identity, eon } = req.query;
    const url = `${CHIADO_API}/event/get_decryption_key?identity=${identity}&eon=${eon}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      }
    });
    
    if (response.status === 404) {
      return res.status(404).json({ message: 'Key not published yet' });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Compile event trigger definition endpoint
app.post('/api/compile_event_trigger', async (req, res) => {
  try {
    const body = req.body;
    const url = `${CHIADO_API}/event/compile_trigger_definition`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({ error: errorText });
    }
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Register event identity endpoint
app.post('/api/register_event_identity', async (req, res) => {
  try {
    const { identityPrefix, triggerDefinition, ttl } = req.body;
    const url = `${CHIADO_API}/event/register_identity`;
    
    console.log('\n[Register] ============================================');
    console.log('[Register] Registering EVENT identity...');
    console.log('  URL:', url);
    console.log('  Identity Prefix:', identityPrefix);
    console.log('  Trigger Definition:', triggerDefinition);
    console.log('  TTL:', ttl);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        identityPrefix,
        triggerDefinition,
        ttl: ttl || 100
      })
    });
    
    console.log('[Register] Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Register] Registration failed:', errorText);
      return res.status(response.status).json({ error: errorText });
    }
    
    const data = await response.json();
    console.log('[Register] Registration response:', JSON.stringify(data, null, 2));
    res.json(data);
  } catch (error) {
    console.error('[Register] Registration error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Proxy server running at http://localhost:${PORT}`);
  console.log(`📄 Test page: http://localhost:${PORT}/test-browser.html`);
});
