const fs = require('fs');
const path = require('path');

const INDEX_PATH = path.join(__dirname, '../wiki/cross_system_scenarios.json');

const LOCAL_INTENT_KEYWORDS = {
  upper_limb: ['shoulder', 'arm', 'elbow', 'wrist', 'hand', 'thumb', 'finger', 'fingers', 'brachial plexus', 'median nerve', 'ulnar nerve', 'radial nerve'],
  lower_limb: ['pelvis', 'hip', 'thigh', 'femur', 'femoral', 'femoral neck', 'femoral head', 'knee', 'leg', 'ankle', 'foot', 'feet', 'toe', 'toes', 'acl', 'pcl', 'mcl', 'lcl', 'avascular necrosis'],
  spine: ['spine', 'spinal', 'cervical', 'thoraco lumbar', 'thoracolumbar', 'lumbar', 'lumbo sacral', 'lumbosacral', 'sacral', 'intervertebral disc', 'prolapsed intervertebral disc', 'pivd', 'radicular', 'cauda equina', 'asia', 'neurogenic bladder', 'neurogenic bowel'],
  respiratory: ['lung', 'dyspnoea', 'fev1', 'fvc', 'dlco', 'asbestosis', 'silicosis', 'occupational asthma'],
  renal: ['kidney', 'renal', 'creatinine', 'creatinine clearance', 'ckd', 'solitary kidney'],
  gastro: ['oesophagus', 'esophagus', 'stomach', 'bowel', 'colon', 'rectum', 'anus', 'liver', 'biliary', 'hernia', 'pancreas'],
  hearing: ['hearing', 'audiogram', 'ahl', 'tinnitus', 'blast injury', 'barotrauma', 'noise induced deafness'],
  central_nervous: ['brain', 'cranial nerve', 'seizure', 'aphasia', 'anosmia', 'gait', 'spinal cord', 'neurological'],
  visual: ['eye', 'visual', 'vision', 'diplopia', 'glaucoma', 'cataract', 'visual field', 'visual acuity'],
};

let cachedIndex = null;

function normalizeForMatching(text) {
  return ` ${String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')} `;
}

function loadScenarioIndex() {
  if (cachedIndex) return cachedIndex;
  if (!fs.existsSync(INDEX_PATH)) {
    throw new Error(`Missing cross-system scenario index: ${INDEX_PATH}`);
  }
  cachedIndex = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  return cachedIndex;
}

function extractPhraseMatches(messageText) {
  const normalizedMessage = normalizeForMatching(messageText);
  const phrases = (loadScenarioIndex().phrases || [])
    .map(phrase => ({
      ...phrase,
      normalizedPhrase: phrase.normalizedPhrase || (phrase.description ? normalizeForMatching(phrase.description).trim() : ''),
    }))
    .filter(phrase => phrase.system && phrase.description && phrase.normalizedPhrase)
    .sort((a, b) => b.normalizedPhrase.length - a.normalizedPhrase.length);
  const seen = new Set();
  const matches = [];

  for (const phrase of phrases) {
    if (!normalizedMessage.includes(` ${phrase.normalizedPhrase} `)) continue;
    const key = `${phrase.system}:${phrase.normalizedPhrase}`;
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push({
      system: phrase.system,
      side: phrase.side || null,
      affectedPart: phrase.affectedPart || null,
      matchedDescription: phrase.description,
      sourceSpan: phrase.description,
      sourceScenarioId: phrase.sourceScenarioId,
    });
  }

  return matches;
}

function extractKeywordFallbackSystems(messageText, matchedSystems) {
  const normalizedMessage = normalizeForMatching(messageText);
  return Object.entries(LOCAL_INTENT_KEYWORDS)
    .filter(([system, keywords]) => !matchedSystems.has(system) && keywords.some(keyword => normalizedMessage.includes(normalizeForMatching(keyword))))
    .map(([system]) => system);
}

function extractComponents(messageText) {
  const phraseMatches = extractPhraseMatches(messageText);
  const matchedSystems = new Set(phraseMatches.map(component => component.system));
  const fallbackSystems = extractKeywordFallbackSystems(messageText, matchedSystems);
  const fallbackComponents = fallbackSystems.map(system => ({
    system,
    side: null,
    affectedPart: null,
    matchedDescription: null,
    sourceSpan: null,
    sourceScenarioId: null,
  }));

  const components = [...phraseMatches, ...fallbackComponents];
  const detectedSystems = [...new Set(components.map(component => component.system))];

  return {
    components,
    detectedSystems,
    responseMode: detectedSystems.length > 1 ? 'grouped_checklist' : 'single_system',
  };
}

module.exports = {
  extractComponents,
  normalizeForMatching,
  LOCAL_INTENT_KEYWORDS,
};
