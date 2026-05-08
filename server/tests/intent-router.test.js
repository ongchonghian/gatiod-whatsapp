const test = require('node:test');
const assert = require('node:assert/strict');

const gemini = require('../ai/gemini');
const { processMessage } = require('../ai/intentRouter');

test('processMessage passes grouped checklist metadata for workbook-derived multi-system cases', async () => {
  const originalClassifyIntent = gemini.classifyIntent;
  const originalGenerateResponse = gemini.generateResponse;
  let capturedWikiContext = null;
  let capturedOptions = null;

  gemini.classifyIntent = async () => 'general';
  gemini.generateResponse = async (_senderNumber, _userMessage, wikiContext, _schema, options) => {
    capturedWikiContext = wikiContext;
    capturedOptions = options;
    return 'stubbed response';
  };

  try {
    await processMessage(
      'multi-system-metadata-sender',
      'Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit; Right femoral neck/head fracture with avascular necrosis.'
    );

    assert.match(capturedWikiContext, /=== SPINE ===/);
    assert.match(capturedWikiContext, /=== LOWER LIMB ===/);
    assert.match(capturedWikiContext, /=== CROSS SYSTEM SCENARIOS ===/);
    assert.deepEqual(capturedOptions.detectedSystems, ['spine', 'lower_limb']);
    assert.equal(capturedOptions.responseMode, 'grouped_checklist');
    assert.equal(capturedOptions.components.length, 2);
  } finally {
    gemini.classifyIntent = originalClassifyIntent;
    gemini.generateResponse = originalGenerateResponse;
  }
});

test('processMessage keeps single-system mode for isolated cases', async () => {
  const originalClassifyIntent = gemini.classifyIntent;
  const originalGenerateResponse = gemini.generateResponse;
  let capturedOptions = null;

  gemini.classifyIntent = async () => 'spine';
  gemini.generateResponse = async (_senderNumber, _userMessage, _wikiContext, _schema, options) => {
    capturedOptions = options;
    return 'stubbed response';
  };

  try {
    await processMessage(
      'single-system-sender',
      'Cervical prolapsed intervertebral disc with persistent pain, restricted motion and sensory deficit.'
    );

    assert.deepEqual(capturedOptions.detectedSystems, ['spine']);
    assert.equal(capturedOptions.responseMode, 'single_system');
  } finally {
    gemini.classifyIntent = originalClassifyIntent;
    gemini.generateResponse = originalGenerateResponse;
  }
});
