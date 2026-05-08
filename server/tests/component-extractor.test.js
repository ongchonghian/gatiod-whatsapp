const test = require('node:test');
const assert = require('node:assert/strict');

const MODULE_PATH = require.resolve('../ai/componentExtractor');

function loadExtractorFresh() {
  delete require.cache[MODULE_PATH];
  return require('../ai/componentExtractor');
}

test('normalizeForMatching collapses punctuation and spacing', () => {
  const { normalizeForMatching } = loadExtractorFresh();

  assert.equal(
    normalizeForMatching(' Right femoral neck/head fracture  with avascular necrosis. '),
    ' right femoral neck head fracture with avascular necrosis '
  );
});

test('extractComponents falls back to keyword-only detection when no workbook phrase matches', () => {
  const { extractComponents } = loadExtractorFresh();
  const result = extractComponents('I injured my shoulder and knee in the same accident.');

  assert.deepEqual(result.detectedSystems, ['upper_limb', 'lower_limb']);
  assert.equal(result.responseMode, 'grouped_checklist');
});

test('extractComponents detects workbook-derived spine and lower-limb phrases', () => {
  const { extractComponents } = loadExtractorFresh();
  const result = extractComponents(
    'Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit; Right femoral neck/head fracture with avascular necrosis.'
  );

  assert.deepEqual(result.detectedSystems, ['spine', 'lower_limb']);
  assert.equal(result.responseMode, 'grouped_checklist');
  assert.equal(result.components.length, 2);
  const spineComp = result.components.find(c => c.system === 'spine');
  const lowerComp = result.components.find(c => c.system === 'lower_limb');
  assert.ok(spineComp, 'expected spine component');
  assert.match(spineComp.matchedDescription, /lumbo-sacral prolapsed intervertebral disc/i);
  assert.ok(lowerComp, 'expected lower_limb component');
  assert.match(lowerComp.matchedDescription, /femoral neck\/head fracture with avascular necrosis/i);
});

test('extractComponents supports synthetic three-system messages when workbook-derived phrases exist', () => {
  const { extractComponents } = loadExtractorFresh();
  const result = extractComponents(
    'Scaffold collapse: Cervical prolapsed intervertebral disc with persistent pain, restricted motion and sensory deficit; Left common peroneal nerve lesion with combined sensory and motor deficit; Right eye visual acuity 6/60.'
  );

  assert.ok(result.detectedSystems.includes('spine'), 'expected spine');
  assert.ok(result.detectedSystems.includes('lower_limb'), 'expected lower_limb');
  assert.ok(result.detectedSystems.includes('visual'), 'expected visual');
  assert.equal(result.responseMode, 'grouped_checklist');
  assert.ok(result.components.length >= 3);
});
