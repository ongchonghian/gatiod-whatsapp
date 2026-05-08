const gemini = require('./gemini');
const wiki = require('./wiki');
const { extractComponents } = require('./componentExtractor');

const CONTEXT_ONLY_INTENTS = new Set(['general', 'guide_scope', 'out_of_scope']);

const lastRequestTime = new Map();
const MIN_REQUEST_INTERVAL_MS = 2000;

async function processMessage(senderNumber, messageText) {
  const now = Date.now();
  const lastTime = lastRequestTime.get(senderNumber) || 0;
  if (now - lastTime < MIN_REQUEST_INTERVAL_MS) {
    console.log(`[IntentRouter] Rate limited: ${senderNumber}`);
    return null;
  }
  lastRequestTime.set(senderNumber, now);

  try {
    console.log(`[IntentRouter] Classifying message: "${messageText.substring(0, 50)}..."`);
    const intent = await gemini.classifyIntent(messageText);
    console.log(`[IntentRouter] Intent classified: ${intent}`);

    const extraction = extractComponents(messageText);

    const relevantIntents = intent === 'total_pi'
      ? [...new Set([intent, ...extraction.detectedSystems])]
      : extraction.detectedSystems.length > 0
        ? [...new Set(extraction.detectedSystems)]
        : [intent];

    console.log(`[IntentRouter] Context intents: ${relevantIntents.join(', ')}`);

    const wikiContext = wiki.getContextForIntents(relevantIntents, {
      includeCrossSystemContext: extraction.detectedSystems.length > 1,
    });
    const schema = wiki.loadSchema();

    if (!wikiContext) {
      console.warn('[IntentRouter] No wiki context loaded, falling back');
      return null;
    }

    const response = await gemini.generateResponse(senderNumber, messageText, wikiContext, schema, extraction);
    if (!response) return null;

    const pagesUsed = [...new Set(relevantIntents.flatMap(wiki.getPagesForIntent))];
    if (extraction.detectedSystems.length > 1) pagesUsed.push('cross_system_scenarios.md');
    wiki.appendToLog(
      relevantIntents.join(', '),
      messageText.substring(0, 80).replace(/\n/g, ' '),
      `Intents: ${relevantIntents.join(', ')} — responseMode: ${extraction.responseMode} — replied with wiki context from ${[...new Set(pagesUsed)].join(', ')}`
    );

    return response;

  } catch (err) {
    console.error('[IntentRouter] Pipeline error:', err.message);
    return null;
  }
}

module.exports = {
  processMessage,
};
