# GATIOD Injury Assessment WhatsApp Bot

A WhatsApp assistant for work-injury and occupational-disease assessment under Singapore `WICA 2019`, using a local markdown wiki based on `GATIOD Sixth Edition (July 2022)`.

Instead of acting like a general chatbot, this bot is designed to:

- identify whether a case is inside GATIOD scope
- reason over the 9 covered body systems
- ask follow-up questions needed to reach a defensible `PI%`
- combine multiple valid impairment components into a total `PI%`
- redirect unrelated users back to injury-assessment questions

![Dashboard Screenshot](./Dashboard.png)

## Features

- `GATIOD wiki brain`: the knowledge base lives in `server/wiki/` as structured markdown.
- `Intent routing by body system`: upper limb, lower limb, spine, respiratory, renal, gastro-digestive, hearing, central nervous system, and visual.
- `PI workflow`: the assistant asks for the missing diagnosis, measurements, and stability details before attempting a calculation.
- `Scope control`: off-topic questions are politely redirected back to covered injury topics.
- `Fallback rules`: if Gemini is unavailable, keyword rules still keep the assistant inside the injury-assessment lane.
- `Admin dashboard`: monitor connection status, logs, statistics, and fallback rules.

## The Wiki

The bot's domain knowledge is stored in `server/wiki/`.

![Project Architecture](./ProjectArchitecture.png)

| Markdown File | Purpose |
| ------------- | ------- |
| `guide_scope.md` | What GATIOD covers, when it applies, and what is out of scope |
| `assessment_principles.md` | ROM, ankylosis, duplication, pain, and Combined Values rules |
| `pi_workflow.md` | Conversation workflow for gathering facts and calculating PI% |
| `upper_limb.md` | Shoulder, elbow, wrist, hand, fingers, nerves, instability, OA |
| `lower_limb.md` | Pelvis, hip, knee, ankle, foot, toes, nerves, instability, OA |
| `spine.md` | Cervical, thoraco-lumbar, lumbo-sacral, disc injury, ASIA, bladder or bowel |
| `respiratory.md` | FVC, FEV1, DLCO, dyspnoea, occupational lung disease |
| `renal.md` | Creatinine, creatinine clearance, CKD staging, solitary kidney |
| `gastro_digestive.md` | Upper GI, colon/rectum/anus, liver, biliary tract, herniation |
| `hearing.md` | NID vs accident-related hearing loss, AHL thresholds, exclusions |
| `central_nervous_system.md` | Cerebral impairment, cranial nerves, gait, limb power, seizures |
| `visual.md` | Visual acuity, field loss, diplopia, colour loss, ophthalmic add-ons |
| `SCHEMA.md` | Internal response and safety rules |

## Stack

- `Backend`: Node.js, Express, `whatsapp-web.js`
- `AI Engine`: `@google/generative-ai`
- `Database`: SQLite via `better-sqlite3`
- `Frontend Dashboard`: React + Vite

## Installation

### Requirements

- Node.js `18+`
- npm
- A WhatsApp account for the bot
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### Backend

```bash
cd server
npm install

# Setup your API key
cp .env.example .env
# Add GEMINI_API_KEY to .env

npm run dev
```

Scan the QR code in WhatsApp Linked Devices when it appears.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Example Questions

`User:` "Does tinnitus get a PI% under GATIOD hearing assessment?"

`Bot:` "Tinnitus itself is not compensable under the hearing chapter. If you want a hearing PI%, send the AHL at 1, 2, and 3 kHz and whether this is NID or an accident-related case."

`User:` "Combine 25% cervical spine PI with 20% complete bladder incontinence."

`Bot:` "These are separate valid components. Combined Values: 25 + 20 x (100 - 25) / 100 = 40. Total PI% is 40%."

`User:` "I injured my right knee and left ear. Can you calculate total PI?"

`Bot:` "Yes. I need the knee diagnosis and severity or measurements, plus the hearing pathway and AHL values for the affected ear, before I can score each part and combine them."

## Managing the Bot

To update knowledge:

- edit any file in `server/wiki/`

To change assistant behavior:

- edit `server/wiki/SCHEMA.md`

To review interactions:

- use the dashboard
- inspect `server/wiki/log.md`

## Notes

- GATIOD does not cover every injury or body system.
- The assistant should not invent PI values for excluded areas such as skin or psychological conditions when they are outside guide coverage.
- For back injuries, MRI-backed details matter.
- For exact PI%, the assistant still depends on the user providing the necessary measurements and diagnosis details.
