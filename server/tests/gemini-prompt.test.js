const test = require('node:test');
const assert = require('node:assert/strict');

const { buildResponsePrompt } = require('../ai/gemini');

test('buildResponsePrompt adds grouped checklist rules for multi-system cases', () => {
  const prompt = buildResponsePrompt({
    userMessage: 'Scaffold collapse: Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit; Right femoral neck/head fracture with avascular necrosis; Right eye visual acuity 6/60.',
    wikiContext: '=== SPINE ===\n...\n=== LOWER LIMB ===\n...\n=== VISUAL ===\n...',
    schema: 'schema text',
    responseContext: {
      responseMode: 'grouped_checklist',
      detectedSystems: ['spine', 'lower_limb', 'visual'],
      components: [
        { system: 'spine', matchedDescription: 'Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit' },
        { system: 'lower_limb', matchedDescription: 'Right femoral neck/head fracture with avascular necrosis' },
        { system: 'visual', matchedDescription: 'Right eye visual acuity 6/60' },
      ],
    },
  });

  assert.match(prompt, /Detected systems: spine, lower_limb, visual/);
  assert.match(prompt, /use one grouped checklist covering every detected system/i);
  assert.match(prompt, /do not jump to total PI or combined values/i);
});
