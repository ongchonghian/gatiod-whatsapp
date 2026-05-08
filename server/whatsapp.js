const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const db = require('./database/db');
const { processMessage } = require('./ai/intentRouter');
const { isAvailable } = require('./ai/gemini');

// Reasons that mean the WhatsApp account was explicitly unlinked —
// only these warrant wiping the saved auth so a new QR is generated.
const LOGOUT_REASONS = new Set(['LOGOUT', 'UNPAIRED', 'UNPAIRED_IDLE']);

function createClientOptions() {
  return {
    authStrategy: new LocalAuth({
      dataPath: './.wwebjs_auth'
    }),
    webVersionCache: {
      type: 'remote',
      remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
    },
    authTimeoutMs: 60000,
    puppeteer: {
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--disable-extensions',
        '--disable-gpu'
      ],
      headless: true
    }
  };
}

class WhatsAppBot {
  constructor(io) {
    this.io = io;
    this.status = 'DISCONNECTED';
    this.qr = null;
    this.llmEnabled = isAvailable();
    this.isResettingSession = false;
    this.allowedGroups = (process.env.ALLOWED_GROUPS || '').split(',').map(id => id.trim()).filter(id => id.length > 0);

    if (this.llmEnabled) {
      console.log('✅ [Bot] LLM (Gemini) is ENABLED — AI-powered responses active');
    } else {
      console.log('⚠️  [Bot] LLM (Gemini) is DISABLED — no GEMINI_API_KEY found. Using keyword rules only.');
    }

    this._createClient();
  }

  _createClient() {
    this.client = new Client(createClientOptions());

    this.init();
  }

  _emitStatus(extra = {}) {
    this.io.emit('status', {
      status: this.status,
      qr: this.qr,
      llmEnabled: this.llmEnabled,
      ...extra,
    });
  }

  _clearRuntimeLogs() {
    try {
      db.clearLogs();
      if (db.clearAIResponses) db.clearAIResponses();
      this.io.emit('logs', []);
      this.io.emit('stats', db.getStats());
    } catch (err) {
      console.error('Error clearing logs:', err);
    }
  }

  _wipeAuthSession() {
    const fs = require('fs');
    if (fs.existsSync('./.wwebjs_auth')) {
      fs.rmSync('./.wwebjs_auth', { recursive: true, force: true });
    }
  }

  init() {
    this.client.on('qr', async (qr) => {
      console.log('QR Received', qr);
      this.qr = await qrcode.toDataURL(qr);
      this.status = 'WAITING_FOR_SCAN';
      
      // If we are getting a QR code, it means we are not logged in.
      // Automatically wipe old session traces so they don't appear to new users.
      this._clearRuntimeLogs();
      this._emitStatus();
    });

    this.client.on('ready', async () => {
      console.log('Client is ready!');
      this._reconnectAttempt = 0;
      clearTimeout(this._reconnectTimer);
      this.status = 'READY';
      this.qr = null;
      this._emitStatus();
      this.io.emit('stats', db.getStats());

      // Fetch and print all group IDs to help user configure ALLOWED_GROUPS
      try {
        const chats = await this.client.getChats();
        const groups = chats.filter(chat => chat.isGroup);
        console.log('\n=== YOUR WHATSAPP GROUPS (USE THESE IDs IN .env) ===');
        groups.forEach(group => {
          console.log(`- Name: "${group.name}"  ->  ID: ${group.id._serialized}`);
        });
        console.log('====================================================\n');
      } catch (err) {
        console.error('Failed to fetch groups:', err);
      }
    });

    this.client.on('authenticated', () => {
      console.log('Authenticated');
      this.status = 'AUTHENTICATED';
      this._emitStatus();
    });

    this.client.on('auth_failure', async (msg) => {
      console.error('Auth failure', msg);
      this.status = 'AUTH_FAILURE';
      this.qr = null;
      this._emitStatus({ error: msg });

      // An invalid saved session should recover back to a fresh QR automatically.
      if (!this.isResettingSession) {
        console.log('[Bot] Auth failure detected. Resetting session to request a fresh QR.');
        await this.resetSession();
      }
    });

    this.client.on('disconnected', (reason) => {
      console.log('Client disconnected, reason:', reason);
      this.status = 'DISCONNECTED';
      this.qr = null;
      this._emitStatus({ reason });

      if (this.isResettingSession) {
        return;
      }

      if (LOGOUT_REASONS.has(reason)) {
        // Explicit account unlink — clear everything and show a new QR.
        console.log('[Bot] Account unlinked. Wiping session and requesting new QR.');
        this._clearRuntimeLogs();
        this._wipeAuthSession();
        this._createClient();
      } else {
        // Transient drop (network blip, browser crash, etc.) — keep the saved
        // auth so LocalAuth can resume the session without a new QR scan.
        console.log('[Bot] Transient disconnect. Reconnecting with saved session...');
        this._scheduleReconnect();
      }
    });

    this.client.on('message', async (msg) => {
      // Ignore WhatsApp Status/Stories
      if (msg.from === 'status@broadcast' || msg.isStatus) {
        return; // silently ignore
      }

      console.log(`📩 Message from ${msg.from}: "${msg.body}"`);
      
      // Whitelist check
      if (this.allowedGroups.length > 0 && !this.allowedGroups.includes(msg.from)) {
        console.log(`⏭️  Skipping message from ${msg.from} (not in ALLOWED_GROUPS)`);
        return;
      }
      
      // Log inbound message
      db.addLog(msg.from, msg.body, 'inbound', 'manual');
      this.io.emit('message', { 
        id: Date.now(), 
        sender: msg.from, 
        message: msg.body, 
        type: 'inbound', 
        timestamp: new Date() 
      });
      this.io.emit('stats', db.getStats());

      let replied = false;

      // ─── Step 1: Try LLM pipeline ───────────────────────────────────────────
      if (this.llmEnabled && msg.body && msg.body.trim().length > 0) {
        try {
          const aiResponse = await processMessage(msg.from, msg.body);
          
          if (aiResponse) {
            await msg.reply(aiResponse);
            replied = true;

            // Log AI-generated outbound message
            db.addLog(msg.to || 'bot', aiResponse, 'outbound', 'automated');
            db.addAIResponse(msg.from, msg.body, aiResponse);

            this.io.emit('message', { 
              id: Date.now() + 1, 
              sender: 'BOT (AI)', 
              message: aiResponse, 
              type: 'outbound', 
              timestamp: new Date(),
              status: 'automated',
              source: 'llm'
            });
            this.io.emit('stats', db.getStats());
          }
        } catch (err) {
          console.error('[Bot] LLM pipeline failed, falling back to rules:', err.message);
        }
      }

      // ─── Step 2: Fallback to keyword-rule engine ─────────────────────────────
      if (!replied) {
        const rules = db.getRules();
        const lowerMsg = msg.body.toLowerCase();
        
        for (const rule of rules) {
          if (lowerMsg.includes(rule.trigger.toLowerCase())) {
            await msg.reply(rule.response);
            replied = true;
            
            // Log rule-based outbound
            db.addLog(msg.to || 'bot', rule.response, 'outbound', 'automated');
            this.io.emit('message', { 
              id: Date.now() + 1, 
              sender: 'BOT (Rule)', 
              message: rule.response, 
              type: 'outbound', 
              timestamp: new Date(),
              status: 'automated',
              source: 'rule'
            });
            this.io.emit('stats', db.getStats());
            break;
          }
        }

        if (!replied) {
          const fallbackResponse = db.getDefaultFallbackResponse();
          await msg.reply(fallbackResponse);

          db.addLog(msg.to || 'bot', fallbackResponse, 'outbound', 'automated');
          this.io.emit('message', {
            id: Date.now() + 1,
            sender: 'BOT (Fallback)',
            message: fallbackResponse,
            type: 'outbound',
            timestamp: new Date(),
            status: 'automated',
            source: 'fallback'
          });
          this.io.emit('stats', db.getStats());
        }
      }
    });

    this.client.initialize().catch(err => {
      console.error('Initialization error:', err);
      this.status = 'ERROR';
      this.qr = null;
      this._emitStatus({ error: err.message });
    });
  }

  _scheduleReconnect() {
    const MAX_ATTEMPTS = 5;
    const DELAYS_MS = [5000, 10000, 20000, 30000, 60000];

    this._reconnectAttempt = (this._reconnectAttempt || 0) + 1;

    if (this._reconnectAttempt > MAX_ATTEMPTS) {
      console.log('[Bot] Max reconnect attempts reached. Wiping session and requesting new QR.');
      this._reconnectAttempt = 0;
      this._clearRuntimeLogs();
      this._wipeAuthSession();
      this._createClient();
      return;
    }

    const delay = DELAYS_MS[this._reconnectAttempt - 1];
    console.log(`[Bot] Reconnect attempt ${this._reconnectAttempt}/${MAX_ATTEMPTS} in ${delay / 1000}s...`);

    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = setTimeout(async () => {
      try {
        if (this.client) {
          this.client.removeAllListeners();
          await this.client.destroy().catch(() => {});
        }
      } catch (_) {}
      this._createClient();
    }, delay);
  }

  getStatus() {
    return { status: this.status, qr: this.qr, llmEnabled: this.llmEnabled };
  }

  async resetSession() {
    if (this.isResettingSession) {
      console.log('[Bot] Reset already in progress, ignoring duplicate request.');
      return;
    }

    this.isResettingSession = true;
    console.log('[Bot] Resetting session...');
    this.status = 'DISCONNECTING';
    this.qr = null;
    this._emitStatus();
    
    try {
      if (this.client) {
        // Prevent the old client's disconnected event from spawning a second client.
        this.client.removeAllListeners('disconnected');
        this.client.removeAllListeners('auth_failure');
        await this.client.logout().catch(err => console.error('Logout error:', err.message));
        await this.client.destroy().catch(err => console.error('Destroy error:', err.message));
      }
    } catch(err) {
      console.error('Error during client cleanup:', err);
    }

    this._wipeAuthSession();
    
    this.status = 'DISCONNECTED';
    this.qr = null;
    this._emitStatus();
    
    console.log('[Bot] Re-initializing client...');
    this._createClient();
    this.isResettingSession = false;
  }
}

module.exports = WhatsAppBot;
module.exports.createClientOptions = createClientOptions;
