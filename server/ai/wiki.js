const fs = require('fs');
const path = require('path');

const WIKI_DIR = path.join(__dirname, '../wiki');
const GLOBAL_CONTEXT_PAGES = ['index.md', 'guide_scope.md'];

/**
 * Intent → wiki page file names mapping.
 * Based on the GATIOD assessment workflow.
 */
const INTENT_PAGES = {
  guide_scope:      ['assessment_principles.md', 'pi_workflow.md'],
  upper_limb:       ['assessment_principles.md', 'upper_limb.md', 'pi_workflow.md'],
  lower_limb:       ['assessment_principles.md', 'lower_limb.md', 'pi_workflow.md'],
  spine:            ['assessment_principles.md', 'spine.md', 'pi_workflow.md'],
  respiratory:      ['respiratory.md', 'pi_workflow.md'],
  renal:            ['renal.md', 'pi_workflow.md'],
  gastro:           ['gastro_digestive.md', 'pi_workflow.md'],
  hearing:          ['hearing.md', 'pi_workflow.md'],
  central_nervous:  ['central_nervous_system.md', 'pi_workflow.md'],
  visual:           ['visual.md', 'pi_workflow.md'],
  total_pi:         ['assessment_principles.md', 'pi_workflow.md'],
  out_of_scope:     ['pi_workflow.md'],
  general:          ['assessment_principles.md', 'pi_workflow.md'],
};

function getPagesForIntent(intent) {
  return INTENT_PAGES[intent] || INTENT_PAGES.general;
}

/**
 * Read a single wiki page by filename.
 * Returns file content as a string, or null if not found.
 */
function loadPage(filename) {
  const filePath = path.join(WIKI_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.warn(`[Wiki] Page not found: ${filename}`);
    return null;
  }
  return fs.readFileSync(filePath, 'utf-8');
}

/**
 * Load the wiki index file.
 */
function loadIndex() {
  return loadPage('index.md');
}

/**
 * Load the bot schema file.
 */
function loadSchema() {
  return loadPage('SCHEMA.md');
}

/**
 * Get the combined wiki context for a given intent.
 * Concatenates all relevant pages with headers.
 */
function getContextForIntent(intent) {
  return getContextForIntents([intent]);
}

/**
 * Get the combined wiki context for multiple intents.
 * Pass options.includeCrossSystemContext = true to append cross_system_scenarios.md
 * when more than one body system is detected.
 */
function getContextForIntents(intents = [], options = {}) {
  const selectedIntents = intents.length > 0 ? intents : ['general'];
  const basePages = [
    ...GLOBAL_CONTEXT_PAGES,
    ...selectedIntents.flatMap(getPagesForIntent),
  ];
  if (options.includeCrossSystemContext && selectedIntents.length > 1) {
    basePages.push('cross_system_scenarios.md');
  }
  const dedupedPages = [...new Set(basePages)];

  const parts = dedupedPages
    .map(filename => {
      const content = loadPage(filename);
      if (!content) return null;
      const title = filename.replace('.md', '').replace(/_/g, ' ').toUpperCase();
      return `=== ${title} ===\n${content}`;
    })
    .filter(Boolean);

  return parts.join('\n\n---\n\n');
}

/**
 * Read a specific wiki page by name (without .md extension).
 * Used by API endpoints for the admin dashboard.
 */
function readWikiPage(pageName) {
  const filename = pageName.endsWith('.md') ? pageName : `${pageName}.md`;
  return loadPage(filename);
}

/**
 * Write/update a wiki page by name.
 * Used by API endpoints for admin wiki editing.
 */
function writeWikiPage(pageName, content) {
  const filename = pageName.endsWith('.md') ? pageName : `${pageName}.md`;
  const filePath = path.join(WIKI_DIR, filename);
  fs.writeFileSync(filePath, content, 'utf-8');
}

/**
 * List all wiki pages for the admin dashboard.
 */
function listWikiPages() {
  if (!fs.existsSync(WIKI_DIR)) return [];
  return fs.readdirSync(WIKI_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => ({
      name: f.replace('.md', ''),
      filename: f,
      size: fs.statSync(path.join(WIKI_DIR, f)).size,
      lastModified: fs.statSync(path.join(WIKI_DIR, f)).mtime
    }));
}

/**
 * Append an entry to the interaction log.
 */
function appendToLog(intent, questionSummary, responseSummary) {
  const logPath = path.join(WIKI_DIR, 'log.md');
  const now = new Date();
  const timestamp = now.toISOString().replace('T', ' ').substring(0, 16);
  
  const entry = `\n## [${timestamp}] query | ${questionSummary}\n- Intent: ${intent}\n- Response: ${responseSummary}\n`;
  
  try {
    fs.appendFileSync(logPath, entry, 'utf-8');
  } catch (err) {
    console.error('[Wiki] Failed to append to log:', err.message);
  }
}

module.exports = {
  loadIndex,
  loadSchema,
  loadPage,
  getContextForIntent,
  getContextForIntents,
  getPagesForIntent,
  readWikiPage,
  writeWikiPage,
  listWikiPages,
  appendToLog,
  INTENT_PAGES,
};
