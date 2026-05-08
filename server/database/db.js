const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'bot_data.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trigger TEXT NOT NULL,
    response TEXT NOT NULL,
    enabled BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    sender TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT CHECK(type IN ('inbound', 'outbound')) NOT NULL,
    status TEXT CHECK(status IN ('automated', 'manual')) DEFAULT 'manual'
  );

  CREATE TABLE IF NOT EXISTS ai_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    sender TEXT NOT NULL,
    question TEXT NOT NULL,
    response TEXT NOT NULL,
    model TEXT DEFAULT 'gemini-3-flash-preview'
  );

  CREATE TABLE IF NOT EXISTS app_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const DEFAULT_RULE_PROFILE = 'gatiod-v1';
// Historical trigger set used only to detect the pre-GATIOD seeded rule profile.
const PRE_MIGRATION_RULE_TRIGGERS = new Set(['hello', 'hi', 'help', 'github', 'youtube', 'book', 'rag', 'agent']);
const DEFAULT_RULES = [
  {
    trigger: 'hello',
    response: 'I specialise in GATIOD work injury assessment under WICA.\n\nTell me the injured body system, diagnosis, measurements, and whether you want permanent incapacity, current incapacity, or a total PI% calculation.',
  },
  {
    trigger: 'help',
    response: 'I can help with:\n• Permanent incapacity vs current incapacity\n• The 9 GATIOD body systems\n• PI% calculations from measurements\n• Combined values for multiple injuries\n\nStart by sharing the injury, diagnosis, body part, and any measured findings.',
  },
  {
    trigger: 'gatiod',
    response: 'GATIOD is the Singapore Ministry of Manpower guide for assessing traumatic injuries and occupational diseases for work injury compensation.\n\nIf you want, send me the case details and I will tell you what information is needed to estimate PI%.',
  },
  {
    trigger: 'permanent incapacity',
    response: 'Permanent incapacity applies when the residual loss is stable after treatment and is not expected to improve materially.\n\nSend me the injury, diagnosis, measurements, and whether the condition has stabilised, and I can help work through the PI%.',
  },
  {
    trigger: 'current incapacity',
    response: 'Current incapacity is the residual incapacity that is unlikely to change significantly after assessment. Under WICA 2019 it can be assessed at the earliest opportunity after 6 months from the accident if permanent incapacity cannot yet be assessed.\n\nShare the case details and I can help structure the assessment.',
  },
  {
    trigger: 'combined values',
    response: 'Use the Combined Values method for separate injured parts or systems, not simple addition.\n\nFormula: combined = A + B x (100 - A) / 100, starting from the highest percentage.\n\nSend me each component PI% and I can combine them.',
  },
  {
    trigger: 'spine',
    response: 'For spine cases, send:\n• Cervical, thoraco-lumbar, or lumbo-sacral level\n• Fracture/dislocation, disc injury, or cord/root injury\n• ASIA grade if present\n• MRI findings\n• Radicular pain, weakness, sensory loss\n• Neurogenic bladder or bowel status',
  },
  {
    trigger: 'hearing',
    response: 'For hearing cases, tell me whether this is noise-induced deafness or an accident/blast injury, and send the AHL at 1, 2, and 3 kHz for each ear.\n\nFor NID, the better ear drives the award. For accidents, each affected ear is assessed separately.',
  },
  {
    trigger: 'vision',
    response: 'For visual cases, send:\n• Best corrected visual acuity in each eye\n• Visual field loss if any\n• Diplopia if any\n• Colour or contrast loss\n• Any specific ophthalmic condition such as glaucoma, cataract, corneal scar, or traumatic mydriasis',
  },
  {
    trigger: 'injury',
    response: 'To estimate PI%, send the case in this format:\n1. Body system or body part\n2. Diagnosis\n3. Side involved\n4. Exact measurements or test results\n5. Whether the condition is stable / at current incapacity stage\n6. Any other injured parts that also need combining',
  },
];

const DEFAULT_FALLBACK_RESPONSE = 'I specialise in GATIOD injury and occupational-disease assessment under WICA.\n\nPlease ask me about permanent incapacity, current incapacity, one of the 9 body systems, or how to combine multiple injuries into a total PI%.\n\nExample: "Calculate PI% for a right knee ACL injury with moderate laxity and 10% hearing loss."';

function setAppState(key, value) {
  db.prepare(`
    INSERT INTO app_state (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value);
}

function seedDefaultRules() {
  db.prepare('DELETE FROM rules').run();
  const insertRule = db.prepare('INSERT INTO rules (trigger, response) VALUES (?, ?)');
  for (const rule of DEFAULT_RULES) {
    insertRule.run(rule.trigger, rule.response);
  }
}

function migrateRulesIfNeeded() {
  const currentProfile = db.prepare('SELECT value FROM app_state WHERE key = ?').get('default_rule_profile')?.value;
  if (currentProfile === DEFAULT_RULE_PROFILE) {
    return;
  }

  const triggers = db.prepare('SELECT LOWER(trigger) AS trigger FROM rules').all().map(row => row.trigger);
  const shouldReplaceRules = triggers.length === 0 || triggers.every(trigger => PRE_MIGRATION_RULE_TRIGGERS.has(trigger));

  if (shouldReplaceRules) {
    seedDefaultRules();
  }

  setAppState('default_rule_profile', DEFAULT_RULE_PROFILE);
}

migrateRulesIfNeeded();

module.exports = {
  getRules: () => db.prepare('SELECT * FROM rules WHERE enabled = 1').all(),
  getAllRules: () => db.prepare('SELECT * FROM rules ORDER BY created_at DESC').all(),
  addRule: (trigger, response) => db.prepare('INSERT INTO rules (trigger, response) VALUES (?, ?)').run(trigger, response),
  deleteRule: (id) => db.prepare('DELETE FROM rules WHERE id = ?').run(id),
  toggleRule: (id, enabled) => db.prepare('UPDATE rules SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id),
  getDefaultFallbackResponse: () => DEFAULT_FALLBACK_RESPONSE,
  
  addLog: (sender, message, type, status) => 
    db.prepare('INSERT INTO logs (sender, message, type, status) VALUES (?, ?, ?, ?)').run(sender, message, type, status),
  
  getLogs: (limit = 50) => 
    db.prepare('SELECT * FROM logs ORDER BY timestamp DESC LIMIT ?').all(limit),

  clearLogs: () => {
    db.prepare('DELETE FROM logs').run();
  },

  clearAIResponses: () => {
    db.prepare('DELETE FROM ai_responses').run();
  },

  addAIResponse: (sender, question, response) =>
    db.prepare('INSERT INTO ai_responses (sender, question, response) VALUES (?, ?, ?)').run(sender, question, response),

  getAIResponses: (limit = 20) =>
    db.prepare('SELECT * FROM ai_responses ORDER BY timestamp DESC LIMIT ?').all(limit),

  getStats: () => {
    const totalMessages = db.prepare('SELECT COUNT(*) as count FROM logs').get().count;
    const automatedReplies = db.prepare("SELECT COUNT(*) as count FROM logs WHERE status = 'automated'").get().count;
    const activeRules = db.prepare('SELECT COUNT(*) as count FROM rules WHERE enabled = 1').get().count;
    const aiReplies = db.prepare('SELECT COUNT(*) as count FROM ai_responses').get().count;
    return { totalMessages, automatedReplies, activeRules, aiReplies };
  }
};
