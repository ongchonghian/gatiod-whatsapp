# Cross-System Multi-System Intake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teach the WhatsApp bot to detect any subset of the 9 GATIOD systems from one doctor-style message and reply with one grouped checklist across all detected systems.

**Architecture:** Generate a workbook-derived cross-system artifact inside `server/wiki/`, load a compact index from that artifact area for routing, extract arbitrary-length component lists from the user message, and pass grouped-checklist metadata into the Gemini prompt so multi-system intake stays structured and consistent.

**Tech Stack:** Node.js 20, built-in `node:test`, Python 3 standard library for one-time workbook extraction, existing `server/wiki/` markdown knowledge base, Gemini API integration.

---

## File Structure

### New files

- `server/ai/componentExtractor.js`
  - Normalizes message text, loads workbook-derived cross-system phrases, extracts arbitrary-length component matches, falls back to local anatomical keywords, and returns `{ components, detectedSystems, responseMode }`.
- `server/scripts/generate_cross_system_wiki.py`
  - Reads `gatiod_injury_scenario_catalogue_cross_system_v3.xlsx` using Python standard library only, extracts `Cross-System Scenarios` rows, and writes committed wiki artifacts.
- `server/tests/component-extractor.test.js`
  - Unit tests for normalization, missing-index behavior, keyword fallback, then later expansion to workbook-derived phrase coverage.
- `server/tests/gemini-prompt.test.js`
  - Unit tests for grouped checklist prompt shaping.
- `server/wiki/cross_system_scenarios.md`
  - Human-readable cross-system knowledge page derived from the workbook.
- `server/wiki/cross_system_scenarios.json`
  - Machine-readable index in the wiki folder for fast runtime matching.

### Modified files

- `server/ai/intentRouter.js`
  - Replace ad hoc local multi-intent logic with the dedicated extractor and pass grouped-checklist metadata into response generation.
- `server/ai/gemini.js`
  - Export a prompt builder, incorporate detected systems/components into prompt shaping, and enforce grouped checklist behavior when `2+` systems are detected.
- `server/ai/wiki.js`
  - Load the cross-system wiki artifacts and optionally include `cross_system_scenarios.md` in multi-system context assembly.
- `server/tests/intent-router.test.js`
  - Verify multi-system routing metadata, context inclusion, and grouped-checklist mode.
- `server/package.json`
  - Add a script for regenerating the cross-system wiki artifacts.
- `server/wiki/SCHEMA.md`
  - Add explicit multi-system grouped checklist rules.
- `server/wiki/pi_workflow.md`
  - Add grouped multi-system intake guidance before per-component assessment and Combined Values.
- `server/wiki/index.md`
  - Reference the new cross-system wiki page.

---

### Task 1: Build the component extractor behind failing tests

**Files:**
- Create: `server/tests/component-extractor.test.js`
- Create: `server/ai/componentExtractor.js`
- Test: `server/tests/component-extractor.test.js`

- [ ] **Step 1: Write the failing extractor tests**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');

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

test('extractComponents uses an empty phrase list when the workbook-derived index is missing', () => {
  const originalExistsSync = fs.existsSync;
  fs.existsSync = filePath =>
    String(filePath).endsWith('cross_system_scenarios.json') ? false : originalExistsSync(filePath);

  try {
    const { extractComponents } = loadExtractorFresh();
    const result = extractComponents(
      'Severe unilateral facial weakness with inability to control eyelid closure.'
    );

    assert.deepEqual(result.detectedSystems, []);
    assert.equal(result.responseMode, 'single_system');
    assert.equal(result.components.length, 0);
  } finally {
    fs.existsSync = originalExistsSync;
    delete require.cache[MODULE_PATH];
  }
});

test('extractComponents falls back to keyword-only detection when no workbook phrase matches', () => {
  const { extractComponents } = loadExtractorFresh();
  const result = extractComponents('I injured my shoulder and knee in the same accident.');

  assert.deepEqual(result.detectedSystems, ['upper_limb', 'lower_limb']);
  assert.equal(result.responseMode, 'grouped_checklist');
});
```

- [ ] **Step 2: Run the extractor test to verify it fails**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/component-extractor.test.js
```

Expected:

- FAIL with `Cannot find module '../ai/componentExtractor'`

- [ ] **Step 3: Write the minimal extractor implementation**

```js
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
    return { phrases: [] };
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
```

- [ ] **Step 4: Run the extractor test to verify it passes**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/component-extractor.test.js
```

Expected:

- PASS all three extractor tests

- [ ] **Step 5: Commit the extractor scaffold**

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot
git add server/ai/componentExtractor.js server/tests/component-extractor.test.js
git commit -m "test: add multi-system component extractor scaffold"
```

---

### Task 2: Generate workbook-derived cross-system wiki artifacts

**Files:**
- Create: `server/scripts/generate_cross_system_wiki.py`
- Create: `server/wiki/cross_system_scenarios.md`
- Create: `server/wiki/cross_system_scenarios.json`
- Modify: `server/package.json`
- Modify: `server/tests/component-extractor.test.js`
- Test: `server/tests/component-extractor.test.js`

- [ ] **Step 1: Add the generation script and npm entrypoint**

```python
from __future__ import annotations

import json
import re
import zipfile
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
WORKBOOK = ROOT / "gatiod_injury_scenario_catalogue_cross_system_v3.xlsx"
WIKI_MD = ROOT / "server" / "wiki" / "cross_system_scenarios.md"
WIKI_JSON = ROOT / "server" / "wiki" / "cross_system_scenarios.json"
SHEET_NAME = "Cross-System Scenarios"
NS = {"main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main", "rel": "http://schemas.openxmlformats.org/package/2006/relationships"}

def normalize_phrase(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", text.lower())).strip()

def column_letters(cell_ref: str) -> str:
    return re.match(r"[A-Z]+", cell_ref).group(0)

def load_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
      return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    strings = []
    for item in root.findall("main:si", NS):
      strings.append("".join(node.text or "" for node in item.findall(".//main:t", NS)))
    return strings

def resolve_sheet_path(archive: zipfile.ZipFile, target_name: str) -> str:
    workbook = ET.fromstring(archive.read("xl/workbook.xml"))
    rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
    relation_map = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels.findall("rel:Relationship", NS)}
    for sheet in workbook.findall("main:sheets/main:sheet", NS):
      if sheet.attrib["name"] == target_name:
        target = relation_map[sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]]
        return f"xl/{target}"
    raise RuntimeError(f"Sheet not found: {target_name}")

def read_rows() -> list[dict[str, str]]:
    with zipfile.ZipFile(WORKBOOK) as archive:
      shared_strings = load_shared_strings(archive)
      sheet_path = resolve_sheet_path(archive, SHEET_NAME)
      root = ET.fromstring(archive.read(sheet_path))
    rows = []
    header = {}
    for row in root.findall(".//main:sheetData/main:row", NS):
      values = {}
      for cell in row.findall("main:c", NS):
        ref = cell.attrib["r"]
        letter = column_letters(ref)
        cell_type = cell.attrib.get("t")
        value_node = cell.find("main:v", NS)
        raw_value = value_node.text if value_node is not None else ""
        if cell_type == "s" and raw_value:
          values[letter] = shared_strings[int(raw_value)]
        else:
          values[letter] = raw_value
      if row.attrib["r"] == "1":
        header = values
        continue
      rows.append({
        "id": values.get("A", ""),
        "scenario_type": values.get("B", ""),
        "mechanism": values.get("C", ""),
        "doctor_scenario": values.get("D", ""),
        "component_1_system": values.get("F", ""),
        "component_1_side": values.get("H", ""),
        "component_1_part": values.get("I", ""),
        "component_1_description": values.get("J", ""),
        "component_2_system": values.get("M", ""),
        "component_2_side": values.get("O", ""),
        "component_2_part": values.get("P", ""),
        "component_2_description": values.get("Q", ""),
      })
    return rows

def build_phrase_index(rows: list[dict[str, str]]) -> dict[str, object]:
    phrases = []
    pair_counts = Counter()
    for row in rows:
      systems = [row["component_1_system"], row["component_2_system"]]
      pair_counts[" + ".join(system for system in systems if system)] += 1
      for system_key, side_key, part_key, description_key in [
        ("component_1_system", "component_1_side", "component_1_part", "component_1_description"),
        ("component_2_system", "component_2_side", "component_2_part", "component_2_description"),
      ]:
        description = row[description_key].strip()
        system = row[system_key].strip().lower().replace(" ", "_")
        if not description or not system:
          continue
        phrases.append({
          "sourceScenarioId": row["id"],
          "doctorFacingScenario": row["doctor_scenario"],
          "system": system,
          "side": row[side_key].strip() or None,
          "affectedPart": row[part_key].strip() or None,
          "description": description,
          "normalizedPhrase": normalize_phrase(description),
        })
    deduped = {f'{item["system"]}:{item["normalizedPhrase"]}': item for item in phrases}
    return {
      "sourceWorkbook": WORKBOOK.name,
      "sheet": SHEET_NAME,
      "phraseCount": len(deduped),
      "phrases": sorted(deduped.values(), key=lambda item: (item["system"], item["normalizedPhrase"])),
      "systemPairs": [{"pair": pair, "count": count} for pair, count in pair_counts.most_common()],
    }

def write_outputs(index: dict[str, object]) -> None:
    lines = [
      "# Cross-System Scenarios",
      "",
      f"- Source workbook: `{index['sourceWorkbook']}`",
      f"- Source sheet: `{index['sheet']}`",
      f"- Distinct component phrases: `{index['phraseCount']}`",
      "",
      "## Common system pairings",
      "",
    ]
    for pair in index["systemPairs"][:15]:
      lines.append(f"- `{pair['pair']}`: `{pair['count']}`")
    lines.extend(["", "## Component phrase inventory", ""])
    by_system = {}
    for phrase in index["phrases"]:
      by_system.setdefault(phrase["system"], []).append(phrase)
    for system, phrases in by_system.items():
      lines.append(f"### {system}")
      lines.append("")
      for phrase in phrases[:20]:
        lines.append(f"- `{phrase['description']}`")
      lines.append("")
    WIKI_MD.write_text("\n".join(lines).rstrip() + "\n", encoding="utf8")
    WIKI_JSON.write_text(json.dumps(index, indent=2) + "\n", encoding="utf8")

def main() -> None:
    rows = read_rows()
    index = build_phrase_index(rows)
    write_outputs(index)
    print(f"Wrote {WIKI_MD}")
    print(f"Wrote {WIKI_JSON}")

if __name__ == "__main__":
    main()
```

```json
{
  "scripts": {
    "test": "node --test tests/*.test.js",
    "generate:cross-system-wiki": "python3 scripts/generate_cross_system_wiki.py",
    "start": "node index.js",
    "dev": "nodemon index.js"
  }
}
```

- [ ] **Step 2: Run the generator and verify the artifacts are created**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
python3 scripts/generate_cross_system_wiki.py
rg -n "Lumbo-sacral prolapsed intervertebral disc|Right femoral neck/head fracture with avascular necrosis" wiki/cross_system_scenarios.md wiki/cross_system_scenarios.json
```

Expected:

- The script prints both output paths
- `rg` finds the exact workbook-derived phrases in both files

- [ ] **Step 3: Replace the Task 1 empty-index fallback by relying on generated wiki artifacts**

```js
function loadScenarioIndex() {
  if (cachedIndex) return cachedIndex;
  if (!fs.existsSync(INDEX_PATH)) {
    throw new Error(`Missing cross-system scenario index: ${INDEX_PATH}`);
  }
  cachedIndex = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  return cachedIndex;
}
```

- [ ] **Step 4: Expand extractor tests for workbook-derived phrases and re-run them against the generated artifact**

Before running the green check, expand `server/tests/component-extractor.test.js` with workbook-backed coverage:

```js
test('extractComponents detects workbook-derived spine and lower-limb phrases', () => {
  const result = extractComponents(
    'Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit; Right femoral neck/head fracture with avascular necrosis.'
  );

  assert.deepEqual(result.detectedSystems, ['spine', 'lower_limb']);
  assert.equal(result.responseMode, 'grouped_checklist');
  assert.equal(result.components.length, 2);
  assert.equal(result.components[0].system, 'spine');
  assert.match(result.components[0].matchedDescription, /lumbo-sacral prolapsed intervertebral disc/i);
  assert.equal(result.components[1].system, 'lower_limb');
  assert.match(result.components[1].matchedDescription, /femoral neck\/head fracture with avascular necrosis/i);
});

test('extractComponents supports synthetic three-system messages when workbook-derived phrases exist', () => {
  const result = extractComponents(
    'Scaffold collapse: Cervical prolapsed intervertebral disc with persistent pain, restricted motion and sensory deficit; Left common peroneal nerve lesion with combined sensory and motor deficit; Right eye visual acuity 6/60.'
  );

  assert.deepEqual(result.detectedSystems, ['spine', 'lower_limb', 'visual']);
  assert.equal(result.responseMode, 'grouped_checklist');
  assert.equal(result.components.length, 3);
});
```

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/component-extractor.test.js
```

Expected:

- PASS, now backed by real workbook-derived phrases

- [ ] **Step 5: Commit the workbook-to-wiki artifacts**

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot
git add server/scripts/generate_cross_system_wiki.py server/package.json server/wiki/cross_system_scenarios.md server/wiki/cross_system_scenarios.json server/ai/componentExtractor.js
git commit -m "feat: add workbook-derived cross-system wiki artifacts"
```

---

### Task 3: Route with extracted components and include cross-system wiki context

**Files:**
- Modify: `server/ai/wiki.js`
- Modify: `server/ai/intentRouter.js`
- Modify: `server/tests/intent-router.test.js`
- Test: `server/tests/intent-router.test.js`

- [ ] **Step 1: Expand the router test to assert grouped-checklist metadata**

```js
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
  gemini.generateResponse = async (_userMessage, wikiContext, _schema, options) => {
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
  gemini.generateResponse = async (_userMessage, _wikiContext, _schema, options) => {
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
```

- [ ] **Step 2: Run the router test to verify it fails**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/intent-router.test.js
```

Expected:

- FAIL because `generateResponse` is not yet called with options
- FAIL because `cross_system_scenarios.md` is not yet part of multi-system context

- [ ] **Step 3: Implement cross-system-aware context assembly and router metadata**

```js
// server/ai/wiki.js
function loadCrossSystemScenarioPage() {
  return loadPage('cross_system_scenarios.md');
}

function loadCrossSystemScenarioIndex() {
  const raw = loadPage('cross_system_scenarios.json');
  return raw ? JSON.parse(raw) : { phrases: [], systemPairs: [] };
}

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
  return dedupedPages
    .map(filename => {
      const content = loadPage(filename);
      if (!content) return null;
      const title = filename.replace('.md', '').replace(/_/g, ' ').toUpperCase();
      return `=== ${title} ===\n${content}`;
    })
    .filter(Boolean)
    .join('\n\n---\n\n');
}
```

```js
// server/ai/intentRouter.js
const gemini = require('./gemini');
const wiki = require('./wiki');
const { extractComponents } = require('./componentExtractor');

async function processMessage(senderNumber, messageText) {
  const now = Date.now();
  const lastTime = lastRequestTime.get(senderNumber) || 0;
  if (now - lastTime < MIN_REQUEST_INTERVAL_MS) return null;
  lastRequestTime.set(senderNumber, now);

  try {
    const intent = await gemini.classifyIntent(messageText);
    const extraction = extractComponents(messageText);
    const relevantIntents = intent === 'total_pi'
      ? [...new Set([intent, ...extraction.detectedSystems])]
      : extraction.detectedSystems.length > 0
        ? [...new Set(extraction.detectedSystems)]
        : [intent];
    const wikiContext = wiki.getContextForIntents(relevantIntents, {
      includeCrossSystemContext: extraction.detectedSystems.length > 1,
    });
    const schema = wiki.loadSchema();
    const response = await gemini.generateResponse(messageText, wikiContext, schema, extraction);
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
```

- [ ] **Step 4: Run the router test to verify it passes**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/intent-router.test.js
```

Expected:

- PASS both grouped-checklist and single-system routing tests

- [ ] **Step 5: Commit the router and wiki loader changes**

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot
git add server/ai/wiki.js server/ai/intentRouter.js server/tests/intent-router.test.js
git commit -m "feat: route multi-system cases through cross-system wiki context"
```

---

### Task 4: Enforce grouped checklist prompting in Gemini

**Files:**
- Modify: `server/ai/gemini.js`
- Create: `server/tests/gemini-prompt.test.js`
- Test: `server/tests/gemini-prompt.test.js`

- [ ] **Step 1: Write the failing prompt-shaping test**

```js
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
```

- [ ] **Step 2: Run the prompt test to verify it fails**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/gemini-prompt.test.js
```

Expected:

- FAIL because `buildResponsePrompt` is not exported yet

- [ ] **Step 3: Implement the prompt builder and grouped checklist mode**

```js
function buildResponsePrompt({ userMessage, wikiContext, schema, responseContext = {} }) {
  const detectedSystems = responseContext.detectedSystems || [];
  const groupedChecklistRules = responseContext.responseMode === 'grouped_checklist'
    ? `
MULTI-SYSTEM CHECKLIST MODE:
- Detected systems: ${detectedSystems.join(', ')}
- Detected components: ${(responseContext.components || []).map(component => `${component.system}: ${component.matchedDescription || 'keyword match'}`).join(' | ')}
- Use one grouped checklist covering every detected system in a single reply.
- Give one numbered item per detected system.
- Ask only the most necessary missing facts for each system.
- Do not jump to total PI or Combined Values until each component is individually assessable.
`
    : '';

  return `You are a WhatsApp assistant that specialises in Singapore work injury assessment using GATIOD Sixth Edition (July 2022) under WICA 2019.
${schema}

KNOWLEDGE BASE (use only this knowledge base and do not rely on outside sources):
${wikiContext}

WHATSAPP RESPONSE RULES:
- Stay strictly within GATIOD / WICA injury-assessment scope.
- If the query is unrelated, politely say you specialise in injury and occupational-disease assessment only, then give 2 or 3 examples of relevant questions the user can ask.
- If the guide does not cover the body system or condition, say so clearly and do not invent a PI%.
- Differentiate permanent incapacity, current incapacity, and temporary incapacity whenever that distinction matters.
- Never invent missing measurements, diagnoses, or percentages.
- If information is missing, ask only the most necessary follow-up questions in a short numbered list.
- For multiple injured parts or systems, assess each component first, then combine separate component percentages only after each component is individually assessable.
${groupedChecklistRules}
- Use simple bullets or numbered lists only. Do not use markdown headings or tables.
- Keep the tone clear, careful, and supportive.

User's WhatsApp message: "${userMessage}"

Write a helpful WhatsApp reply:`;
}

async function generateResponse(userMessage, wikiContext, schema, responseContext = {}) {
  const m = getModel();
  const fullPrompt = buildResponsePrompt({ userMessage, wikiContext, schema, responseContext });
  try {
    const result = await m.generateContent(fullPrompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('[Gemini] generateResponse error:', err.message);
    return null;
  }
}

module.exports = { classifyIntent, generateResponse, isAvailable, buildResponsePrompt };
```

- [ ] **Step 4: Run the prompt test to verify it passes**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/gemini-prompt.test.js
```

Expected:

- PASS the grouped-checklist prompt-shaping test

- [ ] **Step 5: Commit the Gemini prompt work**

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot
git add server/ai/gemini.js server/tests/gemini-prompt.test.js
git commit -m "feat: add grouped multi-system intake prompting"
```

---

### Task 5: Update the wiki rules and run the full regression suite

**Files:**
- Modify: `server/wiki/SCHEMA.md`
- Modify: `server/wiki/pi_workflow.md`
- Modify: `server/wiki/index.md`
- Test: `server/tests/component-extractor.test.js`
- Test: `server/tests/intent-router.test.js`
- Test: `server/tests/gemini-prompt.test.js`
- Test: `server/tests/whatsapp-config.test.js`

- [ ] **Step 1: Add explicit multi-system guidance to the wiki**

```md
<!-- server/wiki/SCHEMA.md -->
- If a message appears to contain more than one covered body system, acknowledge all detected systems first.
- For multi-system messages, give one grouped checklist in a single reply instead of handling only the first system.
- Do not calculate or discuss Combined Values until each detected component is individually assessable.
```

```md
<!-- server/wiki/pi_workflow.md -->
## Step 2A: Multi-system intake

If one message contains more than one covered system:

- identify each system before asking follow-up questions
- group the follow-up questions by system in one numbered reply
- ask only the minimum facts needed for each detected system
- only move to Combined Values after each component has a valid assessment path
```

```md
<!-- server/wiki/index.md -->
| [cross_system_scenarios.md](./cross_system_scenarios.md) | Workbook-derived doctor phrasing for multi-system routing and grouped intake |
```

- [ ] **Step 2: Run the full suite to verify the feature and non-regression coverage**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/*.test.js
```

Expected:

- PASS `component-extractor.test.js`
- PASS `intent-router.test.js`
- PASS `gemini-prompt.test.js`
- PASS `whatsapp-config.test.js`

- [ ] **Step 3: Regenerate the cross-system artifacts after the wiki text is final**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
python3 scripts/generate_cross_system_wiki.py
source ~/.nvm/nvm.sh && nvm use 20 >/dev/null && node --test tests/*.test.js
```

Expected:

- Generator rewrites `wiki/cross_system_scenarios.md` and `wiki/cross_system_scenarios.json`
- Test suite still passes after regeneration

- [ ] **Step 4: Sanity-check the key workbook-derived phrases remain present**

Run:

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot/server
rg -n "Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit|Right femoral neck/head fracture with avascular necrosis|Right eye visual acuity 6/60" wiki/cross_system_scenarios.md wiki/cross_system_scenarios.json
```

Expected:

- `rg` returns hits for all three phrases

- [ ] **Step 5: Commit the final wiki and regression updates**

```bash
cd /Users/marcusong/Documents/trae_projects/FreeBirdsCrew_WhatsApp_AI_Bot
git add server/wiki/SCHEMA.md server/wiki/pi_workflow.md server/wiki/index.md server/wiki/cross_system_scenarios.md server/wiki/cross_system_scenarios.json server/tests/component-extractor.test.js server/tests/intent-router.test.js server/tests/gemini-prompt.test.js
git commit -m "feat: add grouped multi-system intake workflow"
```

---

## Self-Review

### Spec coverage

- Workbook-derived phrasing in `Cross-System Scenarios!D`: covered by Task 2 generator and committed wiki artifacts.
- Runtime knowledge in `server/wiki/`: covered by Task 2 and Task 5.
- Arbitrary-length component extraction: covered by Task 1 extractor and Task 3 router integration.
- Grouped checklist reply behavior: covered by Task 4 prompt shaping and Task 5 wiki rules.
- Support beyond `Two-system` workbook examples: covered by Task 1 synthetic `3+` system tests.

### Placeholder scan

- No `TODO`, `TBD`, or “implement later” placeholders remain.
- Every task includes concrete file paths, commands, and expected outcomes.

### Type consistency

- Shared runtime shape is `responseContext = { components, detectedSystems, responseMode }`.
- Extractor output and Gemini prompt input use the same property names.
- Cross-system artifacts stay under `server/wiki/` for both human-readable and machine-readable forms.
