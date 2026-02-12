import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

const CHIADO_API = 'https://shutter-api.chiado.staging.shutter.network/api';

app.use(cors());
app.use(express.json());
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

// Proxy endpoint for get_event_decryption_key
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

// Proxy endpoint for decrypt_commitment
app.get('/api/decrypt_commitment', async (req, res) => {
  try {
    const { identity, encryptedCommitment, eon } = req.query;
    const url = `${CHIADO_API}/decrypt_commitment?identity=${identity}&encryptedCommitment=${encodeURIComponent(encryptedCommitment)}&eon=${eon}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': 'Bearer ffef9470a40cb81d0b3aecec7b43ac2b3e9770f164e22314ec1f2146fbd55d67'
      }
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

app.listen(PORT, () => {
  console.log(`🚀 Proxy server running at http://localhost:${PORT}`);
  console.log(`📄 Test page: http://localhost:${PORT}/test-browser.html`);
});
