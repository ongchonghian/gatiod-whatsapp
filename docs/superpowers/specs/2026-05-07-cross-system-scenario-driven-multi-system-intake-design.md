# Cross-System Scenario-Driven Multi-System Intake Design

Date: `2026-05-07`

## Summary

Improve the WhatsApp bot so a single user message can contain any subset of the 9 GATIOD body systems, and the bot responds with one grouped checklist covering all detected systems in a single reply.

The workbook `gatiod_injury_scenario_catalogue_cross_system_v3.xlsx`, especially the `Cross-System Scenarios` tab and column `D` (`Doctor-facing combined scenario`), will be used as a development-time source of realistic doctor phrasing. The production bot should not depend on opening the spreadsheet at runtime.

## Problem

The current bot pipeline assumes one primary intent per message, with only a small local keyword safety net. This creates blind spots when a user sends a doctor-style sentence that includes multiple independently compensable components.

Example:

- `Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit; Right femoral neck/head fracture with avascular necrosis.`

This sentence contains at least:

- a `spine` component
- a `lower_limb` component

The current implementation can load multiple wiki contexts if obvious keywords are present, but it does not yet model the message as an arbitrary-length set of components, and it does not yet force the response shape into a grouped multi-system checklist.

## Goals

- Detect multiple injury components from one message across any subset of the 9 GATIOD systems.
- Support `N` detected components, not just `component 1` and `component 2`.
- Use workbook-derived doctor phrasing to improve recognition of realistic combined scenarios.
- Produce one grouped follow-up checklist for all detected systems in a single reply.
- Delay total PI or Combined Values discussion until each detected component is individually assessable.
- Keep runtime behavior deterministic enough that spreadsheet insights remain maintainable in source control.

## Non-Goals

- Runtime spreadsheet parsing in the WhatsApp request path.
- Exact PI calculation from incomplete data.
- Building a full natural-language parser for every clinical nuance.
- Supporting only the workbook's current `Two-system` catalogue shape.

## Source Findings From The Workbook

The `Cross-System Scenarios` sheet contains `360` doctor-facing combined scenarios, all marked as `Two-system`, but they provide strong phrasing coverage for multi-system recognition.

Useful findings:

- The exact failing road-traffic scenario exists in the workbook.
- Common pairings include:
  - `Spine + Lower limb`
  - `Spine + Visual`
  - `Upper limb + Central nervous system`
  - `Lower limb + Visual`
- Frequent reusable component descriptions include:
  - `Cervical prolapsed intervertebral disc with persistent pain, restricted motion and sensory deficit`
  - `Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit`
  - `Right femoral neck/head fracture with avascular necrosis`
  - `Diplopia expected to be reasonably corrected by surgery within central 30 degrees`
  - `Neurologically linked emotional or behavioural disorder, mild limitation`

These examples are valuable as component phrase seeds even though the sheet itself only covers two-system examples.

## Proposed Design

### 1. Introduce a scenario-derived cross-system wiki artifact

Add a repository artifact derived from the workbook under the existing wiki knowledge area, for example:

- `server/wiki/cross_system_scenarios.md`

This generated wiki artifact should contain normalized records such as:

- `doctorFacingScenario`
- `componentDescriptions`
- `componentSystems`
- normalized phrase variants
- optional side or affected-part hints when clearly present

The source of truth for generation is:

- `Cross-System Scenarios!D` for doctor-facing combined scenarios
- component system columns
- component injury description columns

If a compact machine-readable companion is still needed for fast routing, it should be generated from the wiki-side artifact and treated as an implementation detail.

The generated wiki artifact should be created during development and committed to the repo so the bot does not need Excel access in production.

### 2. Replace fixed-pair thinking with arbitrary-length component extraction

Add a new extraction stage in the backend that returns a list of detected components, for example:

```js
[
  {
    system: "spine",
    side: null,
    affectedPart: "lumbo-sacral disc",
    matchedDescription: "lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit",
    sourceSpan: "Lumbo-sacral prolapsed intervertebral disc with persistent pain, restricted motion and motor deficit"
  },
  {
    system: "lower_limb",
    side: "right",
    affectedPart: "femoral head/neck",
    matchedDescription: "right femoral neck/head fracture with avascular necrosis",
    sourceSpan: "Right femoral neck/head fracture with avascular necrosis"
  }
]
```

Key rules:

- Extraction should continue until no more distinct component candidates are found.
- The result model should support up to all `9` systems.
- Multiple components may belong to the same system, but the first implementation only needs to guarantee correct system coverage and useful follow-up intake.
- The extractor should combine:
  - existing local system keywords
  - workbook-derived component phrases
  - light normalization for case, punctuation, slashes, and hyphenation

### 3. Upgrade routing from single intent to system union

The router should continue to obtain the Gemini intent classification, but that classification becomes one signal rather than the only control path.

Routing behavior:

- detect all possible components from the raw user message
- map components to systems
- union those systems with the classified intent when appropriate
- load wiki context for the full detected system set

This means the response context should be assembled from all detected systems, not only the top-level Gemini intent.

### 4. Enforce grouped checklist reply behavior

When more than one system is detected, the reply should be structured as one grouped checklist covering all detected systems in a single message.

Target shape:

1. Brief acknowledgment of detected systems or components.
2. One numbered checklist item per detected system.
3. Each item asks only the most necessary missing facts for that system.
4. Final note that total PI or Combined Values comes only after each component is individually assessed.

Example reply shape:

1. `Spine:` confirm region, MRI findings, whether the deficit is sensory or motor, and whether the case is current or permanent incapacity.
2. `Lower limb:` confirm side, final diagnosis, whether avascular necrosis is established, and whether there are separate ROM, OA, or nerve findings needing separate scoring.
3. Once each component is clear, I can help assess them separately and then combine valid component percentages using Combined Values.

### 5. Prompting changes

Update the Gemini response prompt so it knows when structured multi-system intake is required.

Add guidance such as:

- If multiple systems are detected, do not answer as a single-system case.
- Acknowledge all detected systems.
- Ask for missing facts in one grouped checklist.
- Do not jump to final PI or Combined Values unless each component is individually assessable.

## Implementation Outline

### New or changed backend pieces

- `server/ai/intentRouter.js`
  - call a dedicated component extraction helper
  - use detected systems rather than a single body-system assumption
- `server/ai/wiki.js`
  - continue supporting multi-intent context loading
  - possibly add helpers for cleaner context assembly logs
- `server/wiki/...`
  - add a new cross-system knowledge page derived from the workbook
- `server/ai/gemini.js`
  - adjust response prompting for grouped multi-system follow-up
- `server/ai/...`
  - add a new helper such as:
    - `componentExtractor.js`
    - `crossSystemScenarioIndex.js`
- `server/tests/...`
  - add regression coverage for spreadsheet-derived cases and synthetic 3+ system cases

### Data pipeline

Recommended approach:

- one development script reads the workbook
- it extracts the reusable component phrase inventory
- it writes a human-readable artifact into `server/wiki/`
- if needed, it also writes a compact machine-readable index for the router

The production app should read from repo-committed artifacts, not from the workbook itself.

## Response Logic Details

### Detection priority

Prefer explicit component phrases over loose anatomical keywords.

Example:

- `right femoral neck/head fracture with avascular necrosis`
  should outrank a generic match on `hip`

### System list behavior

- If no system is confidently detected, keep the current general fallback behavior.
- If one system is detected, current single-system behavior can remain.
- If `2+` systems are detected, enforce grouped checklist output.

### Combined Values guardrail

The bot should explicitly avoid this failure mode:

- seeing multiple components and immediately computing or discussing a total PI without collecting the required inputs for each component

Instead it should state that each component needs to be assessed first.

## Testing Strategy

### Regression tests from the workbook

Add cases derived from `Cross-System Scenarios`, including:

- the exact road-traffic spine + lower-limb scenario
- representative `Spine + Visual`
- representative `Upper limb + Central nervous system`
- representative `Lower limb + Hearing`

### Synthetic higher-order tests

Because the workbook is currently only `Two-system`, add synthetic cases with `3+` systems to prove the architecture is not capped at two.

Example synthetic case shape:

- spine injury phrase
- lower-limb injury phrase
- visual injury phrase

Expected outcome:

- all 3 systems detected
- grouped checklist generated in one reply

### Non-regression checks

- single-system cases still behave normally
- obvious out-of-scope questions still fall back correctly
- total PI questions still use the combined-values workflow only after per-component assessment

## Risks And Mitigations

### Risk: over-triggering on partial phrase overlap

Mitigation:

- prefer stronger component phrase matches first
- normalize text conservatively
- keep a fallback path to generic system keywords

### Risk: workbook-derived patterns become too rigid

Mitigation:

- treat workbook phrases as seeds, not the only valid wording
- continue supporting broader local anatomical keywords

### Risk: multiple components inside the same system

Mitigation:

- design the extraction model to allow multiple components
- in the first implementation, guarantee grouped intake by detected system even if intra-system decomposition remains basic

## Acceptance Criteria

- The exact workbook scenario raised by the user is recognized as both `spine` and `lower_limb`.
- The bot replies with one grouped checklist instead of a single-system follow-up.
- The system architecture supports any subset of the 9 GATIOD systems in one message.
- Spreadsheet-derived phrases improve routing without requiring Excel access at runtime.
- The cross-system knowledge lands in the existing `server/wiki/` area instead of living only as a standalone dataset.
- Regression tests cover workbook-derived and synthetic multi-system cases.
