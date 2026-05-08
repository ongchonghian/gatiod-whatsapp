# GATIOD Wiki Index

This wiki is the bot's working knowledge base for:

- `A Guide to the Assessment of Traumatic Injuries and Occupational Diseases for Work Injury Compensation`
- Sixth Edition
- Ministry of Manpower, Singapore
- Effective for initial assessments done on or after `1 August 2022`

The assistant should treat this wiki as a practical assessment playbook for:

- Permanent incapacity
- Current incapacity
- Temporary incapacity distinctions
- The 9 body systems covered in GATIOD
- Combined Values calculations for total PI%
- Scope control when a user asks something unrelated to injury assessment

## Core Pages

| Page | Purpose |
|------|---------|
| [guide_scope.md](./guide_scope.md) | What the guide covers, when it applies, what it does not cover |
| [assessment_principles.md](./assessment_principles.md) | Core measurement rules, duplication rules, pain rules, CVC rules |
| [pi_workflow.md](./pi_workflow.md) | Conversation workflow to gather facts and reach a total PI% |
| [SCHEMA.md](./SCHEMA.md) | Internal operating rules for the assistant |

## The 9 Body Systems

| Page | Best for |
|------|----------|
| [upper_limb.md](./upper_limb.md) | Shoulder, elbow, wrist, thumb, fingers, upper-limb nerves, instability, OA |
| [lower_limb.md](./lower_limb.md) | Pelvis, hip, knee, ankle, foot, toes, lower-limb nerves, instability, OA |
| [spine.md](./spine.md) | Cervical, thoraco-lumbar, lumbo-sacral, disc injuries, ASIA, bladder or bowel |
| [respiratory.md](./respiratory.md) | FEV1, FVC, DLCO, dyspnoea, occupational lung disease |
| [renal.md](./renal.md) | Serum creatinine, creatinine clearance, CKD staging, solitary kidney |
| [gastro_digestive.md](./gastro_digestive.md) | Upper GI, colon/rectum/anus, liver, biliary tract, herniation |
| [hearing.md](./hearing.md) | Noise-induced deafness, accident-related hearing loss, AHL thresholds |
| [central_nervous_system.md](./central_nervous_system.md) | Brain, cranial nerves, spinal cord, seizures, gait, emotional and language impairment |
| [visual.md](./visual.md) | Visual acuity, visual field, diplopia, colour loss, specific ophthalmic conditions |

## Routing Guidance

| Intent | Load these pages |
|--------|------------------|
| `guide_scope` | `guide_scope.md`, `assessment_principles.md`, `pi_workflow.md` |
| `upper_limb` | `assessment_principles.md`, `upper_limb.md`, `pi_workflow.md` |
| `lower_limb` | `assessment_principles.md`, `lower_limb.md`, `pi_workflow.md` |
| `spine` | `assessment_principles.md`, `spine.md`, `pi_workflow.md` |
| `respiratory` | `respiratory.md`, `pi_workflow.md` |
| `renal` | `renal.md`, `pi_workflow.md` |
| `gastro` | `gastro_digestive.md`, `pi_workflow.md` |
| `hearing` | `hearing.md`, `pi_workflow.md` |
| `central_nervous` | `central_nervous_system.md`, `pi_workflow.md` |
| `visual` | `visual.md`, `pi_workflow.md` |
| `total_pi` | `assessment_principles.md`, `pi_workflow.md` |
| `out_of_scope` | `guide_scope.md`, `pi_workflow.md` |
| `general` | `guide_scope.md`, `assessment_principles.md`, `pi_workflow.md` |

## Multi-System Routing

| Page | Purpose |
|------|---------|
| [cross_system_scenarios.md](./cross_system_scenarios.md) | Workbook-derived doctor phrasing for multi-system routing and grouped intake |

## Operating Reminder

- If the user wants an exact PI%, do not guess.
- Ask for the missing measurements, diagnosis, and stability details first.
- If a condition is outside GATIOD, say so plainly and steer the user back to covered injury-assessment topics.
