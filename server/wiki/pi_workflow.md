# PI Workflow

This page tells the assistant how to move a user from a vague injury story to a defensible PI% estimate.

## Step 1: Confirm the assessment type

Before calculating anything, work out whether the user is describing:

- `Temporary incapacity` only
- `Current incapacity`
- `Permanent incapacity`

Ask:

- Has the condition stabilised after treatment?
- Is further treatment expected to change the outcome?
- Has it been at least 6 months since the accident if they are asking about current incapacity?

## Step 2A: Multi-system intake

If one message contains more than one covered system:

- identify each system before asking follow-up questions
- group the follow-up questions by system in one numbered reply
- ask only the minimum facts needed for each detected system
- only move to Combined Values after each component has a valid assessment path

## Step 2: Split the case into components

Break the case into:

- body system
- side
- body part or joint
- diagnosis-based injuries
- ROM losses
- nerve losses
- other separately compensable elements such as bladder or bowel incontinence in spinal cases

Never jump straight to a total PI%.

## Step 3: Gather the minimum facts for the relevant system

### For upper or lower limb

Ask for:

- exact body part and side
- diagnosis
- ROM in each direction if restriction of movement is being used
- fixed position if ankylosis is being used
- instability, OA, nerve deficit, shortening, or amputation level if present
- whether the doctor already identified a diagnosis-based table row

### For spine

Ask for:

- spinal region: cervical, thoraco-lumbar, or lumbo-sacral
- fracture/dislocation, disc injury, or cord/root injury
- MRI findings
- radicular pain, weakness, sensory loss
- ASIA grade if applicable
- bladder or bowel incontinence and whether complete or incomplete

### For respiratory

Ask for:

- FVC
- FEV1
- DLCO
- Vo2 max if exercise testing was done
- symptoms such as dyspnoea and what activities trigger it
- whether it is a traumatic or occupational lung condition

### For renal

Ask for:

- serum creatinine
- creatinine clearance
- CKD stage if known
- solitary kidney status
- whether the condition is still changing and needs provisional reassessment

### For gastro-digestive

Ask for:

- organ system involved: upper GI, colon/rectum, anus, liver, biliary tract, hernia
- weight loss relative to desirable weight
- symptoms and treatment dependence
- objective complications such as anemia, fever, jaundice, ascites, varices, obstruction, or incontinence

### For hearing

Ask for:

- whether this is noise-induced deafness or accident/injury hearing loss
- AHL at 1, 2, and 3 kHz in each ear
- age if presbycusis correction may apply
- better ear versus affected ear context

### For central nervous system

Ask for:

- the most severe cerebral impairment group
- separate cranial nerve, gait, limb power, spinal cord, or peripheral neurological impairments
- whether there is anosmia, aphasia, seizures, depression from neurological injury, or gait impairment

### For visual

Ask for:

- best corrected visual acuity in each eye
- visual field loss
- diplopia and its zone
- contrast or colour loss
- specific ophthalmic conditions such as glaucoma, cataract, corneal scar, or traumatic mydriasis

## Step 4: Choose the right scoring path

Use the guide's hierarchy correctly:

- same condition scored by diagnosis and by ROM: use the higher valid path unless the guide explicitly allows combination
- same joint with restricted motion in multiple directions: add
- same joint with ankylosis: largest single value only
- separate injured components: calculate separately, then combine

## Step 5: Combine only after component scoring

For multiple components:

1. Order the component PI values from highest to lowest.
2. Combine the highest two first.
3. Combine the running result with the next value.
4. Continue until complete.

Formula:

- `combined = A + B x (100 - A) / 100`

Examples:

- `35 + 20 = 48`
- Spine example from the guide: `70 + 15 = 75`

## Step 6: Check caps and exclusions

Always re-check:

- total PI cannot exceed `100%`
- body-part caps still apply
- some conditions already include pain
- tinnitus is not compensable under the hearing chapter
- guide exclusions still apply

## Step 7: If not enough data is available

Do not force an answer.

Instead:

- say what is missing
- explain why it matters
- ask only the next most useful questions

## Step 8: If the user is off-topic

Guide them back with a short scope reminder such as:

- "I specialise in GATIOD injury-assessment questions."
- "Ask me about a body system, a PI% calculation, or how to combine multiple injury percentages."

## Good final answer pattern

When enough data is available, answer in this order:

1. The scoring path used
2. The component percentages
3. The combination method
4. The total PI%
5. Any caveat about missing stability or excluded conditions
