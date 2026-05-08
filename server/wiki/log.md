# Injury Assessment Log

## [2026-05-07 21:00] migration
- Repurposed the wiki from creator-content routing to GATIOD injury-assessment routing.
- Replaced legacy markdown content with pages covering:
  - scope and applicability
  - assessment principles
  - total PI% workflow
  - the 9 body systems in GATIOD
- Updated the assistant rules so off-topic questions are redirected back to injury-related queries.

## Logging policy

- This file remains append-only during runtime.
- Interaction summaries should mention the detected intent and the main pages used.
- This file is for internal traceability only.

## Example log format

## [YYYY-MM-DD HH:MM] query | short summary
- Intent: `total_pi`
- Response: replied using `assessment_principles.md`, `pi_workflow.md`

## Reset note

- Legacy creator-assistant interaction history was intentionally removed during the GATIOD migration.
  It was not relevant to the new injury-assessment domain.

## [2026-05-07 13:45] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: general
- Response: Intent: general — replied with wiki context from assessment_principles.md, pi_workflow.md

## [2026-05-07 13:46] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: general
- Response: Intent: general — replied with wiki context from assessment_principles.md, pi_workflow.md

## [2026-05-07 13:46] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine
- Response: Intent: spine — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 13:47] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: general
- Response: Intents: lower_limb, spine — replied with wiki context from assessment_principles.md, lower_limb.md, pi_workflow.md, assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 13:47] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine
- Response: Intents: spine, lower_limb — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, assessment_principles.md, lower_limb.md, pi_workflow.md

## [2026-05-07 13:48] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: general
- Response: Intents: lower_limb, spine — replied with wiki context from assessment_principles.md, lower_limb.md, pi_workflow.md, assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 13:48] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine
- Response: Intents: spine, lower_limb — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, assessment_principles.md, lower_limb.md, pi_workflow.md

## [2026-05-07 13:48] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: lower_limb, spine
- Response: Intents: lower_limb, spine — replied with wiki context from assessment_principles.md, lower_limb.md, pi_workflow.md, spine.md

## [2026-05-07 13:48] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine, lower_limb
- Response: Intents: spine, lower_limb — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, lower_limb.md

## [2026-05-07 16:44] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: lower_limb, spine
- Response: Intents: lower_limb, spine — replied with wiki context from assessment_principles.md, lower_limb.md, pi_workflow.md, spine.md

## [2026-05-07 16:44] query | Cervical prolapsed intervertebral disc with persistent pain, restricted motion a
- Intent: spine
- Response: Intents: spine — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 16:44] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine, lower_limb
- Response: Intents: spine, lower_limb — responseMode: grouped_checklist — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, lower_limb.md, cross_system_scenarios.md

## [2026-05-07 16:44] query | Cervical prolapsed intervertebral disc with persistent pain, restricted motion a
- Intent: spine
- Response: Intents: spine — responseMode: single_system — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 16:46] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine, lower_limb
- Response: Intents: spine, lower_limb — responseMode: grouped_checklist — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, lower_limb.md, cross_system_scenarios.md

## [2026-05-07 16:46] query | Cervical prolapsed intervertebral disc with persistent pain, restricted motion a
- Intent: spine
- Response: Intents: spine — responseMode: single_system — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md

## [2026-05-07 16:56] query | Road traffic accident while working: Lumbo-sacral prolapsed intervertebral disc 
- Intent: spine, lower_limb
- Response: Intents: spine, lower_limb — responseMode: grouped_checklist — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md, lower_limb.md, cross_system_scenarios.md

## [2026-05-07 16:56] query | Cervical prolapsed intervertebral disc with persistent pain, restricted motion a
- Intent: spine
- Response: Intents: spine — responseMode: single_system — replied with wiki context from assessment_principles.md, spine.md, pi_workflow.md
