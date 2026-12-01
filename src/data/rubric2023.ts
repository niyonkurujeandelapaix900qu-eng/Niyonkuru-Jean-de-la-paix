import { ProcedureCode, ProcedureDefinition, RubricSection, StudentEvaluation } from '../types/evaluation';

export const PREP_AND_CASE_SECTIONS: RubricSection[] = [
  {
    roman: 'I',
    title: 'LOG BOOK',
    fullMarks: 3,
    items: [
      { id: 'sec1_logbook', label: 'Presented and well signed', maxMarks: 3 },
    ],
  },
  {
    roman: 'II',
    title: 'PROFESSIONAL APPEARANCE AND PERSONAL HYGIENE',
    fullMarks: 4,
    items: [
      { id: 'sec2_posture', label: '1. Posture', maxMarks: 1 },
      { id: 'sec2_uniform', label: '2. Clean and fitting uniform with a name tag', maxMarks: 1 },
      {
        id: 'sec2_grooming',
        label: '3. Long hair tied up, short clean nails, no varnish, shaved moustache and closed footwear',
        maxMarks: 1,
      },
      { id: 'sec2_handwashing', label: '4. Hand washing', maxMarks: 1 },
    ],
  },
  {
    roman: 'III',
    title: 'INTRODUCTION OF THE STUDENT',
    fullMarks: 2,
    timeLabel: '15 min',
    items: [
      { id: 'sec3_team', label: 'Introduce her/himself to the team/examiner and staff', maxMarks: 0.5 },
      { id: 'sec3_identify', label: 'Identify client correctly', maxMarks: 0.5 },
      { id: 'sec3_client', label: 'Introduce her/himself to the client and the examiner(s) to the client', maxMarks: 0.5 },
      { id: 'sec3_consent', label: 'Seek for client consent', maxMarks: 0.5 },
    ],
  },
  {
    roman: 'IV',
    title: 'COMMUNICATION SKILLS',
    fullMarks: 6,
    items: [
      { id: 'sec4_language', label: 'Use appropriate language to the clients', maxMarks: 1 },
      { id: 'sec4_open_ended', label: 'Demonstrate the use of open ended questions for the purpose of data collection', maxMarks: 1 },
      { id: 'sec4_nonverbal', label: 'Consider and interpret non-verbal/ body language communication of the clients', maxMarks: 1 },
      { id: 'sec4_examiners', label: 'Use appropriate and professional language to the examiners', maxMarks: 1 },
      { id: 'sec4_channels', label: 'Use appropriate channels of communication', maxMarks: 1 },
      { id: 'sec4_team', label: 'Collaborate with team', maxMarks: 1 },
    ],
  },
  {
    roman: 'V',
    title: 'DATA COLLECTION AND PRESENTATION OF THE CASE',
    fullMarks: 20,
    timeLabel: '30 min',
    items: [
      { id: 'sec5_collect', label: "Appropriate data collection (from the patient, personnel and patient's file)", maxMarks: 4 },
      { id: 'sec5_observe', label: 'Demonstrate good observation skills', maxMarks: 2 },
      { id: 'sec5_present', label: 'Presenting essential and holistic data', maxMarks: 4 },
      { id: 'sec5_interpret', label: 'Interpret and analyze findings', maxMarks: 4 },
      { id: 'sec5_diagnosis', label: 'Formulate a minimum of three prioritized nursing diagnosis', maxMarks: 3 },
      {
        id: 'sec5_care_plan',
        label: 'Present client/Family centered nursing care plan (expected outcomes, priorities of nursing interventions)',
        maxMarks: 3,
      },
    ],
  },
];

export const PROCEDURES_A_TO_L: Record<ProcedureCode, ProcedureDefinition> = {
  A: {
    code: 'A',
    title: 'PHYSICAL EXAMINATION OF PREGNANT WOMAN',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procA_1', label: 'Preparation of the midwife', maxMarks: 2 },
      { id: 'procA_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procA_3', label: 'Preparation of equipment', maxMarks: 2 },
      { id: 'procA_4', label: 'Calculates weeks and determines the expected date of delivery', maxMarks: 3 },
      { id: 'procA_5', label: 'Full physical examination', maxMarks: 4 },
      { id: 'procA_6', label: 'Bladder emptying', maxMarks: 3 },
      { id: 'procA_7', label: 'Fundal height measurement', maxMarks: 3, group: 'Abdominal examination' },
      { id: 'procA_8', label: 'Explore the fetal part lying in the fundus', maxMarks: 3, group: "Leopold's maneuvers" },
      { id: 'procA_9', label: 'Determine the position of the fetal back', maxMarks: 3, group: "Leopold's maneuvers" },
      { id: 'procA_10', label: 'Determine the fetal part lying in the lower abdomen', maxMarks: 3, group: "Leopold's maneuvers" },
      { id: 'procA_11', label: 'Determine if the head of the fetus is well flexed or extended', maxMarks: 3, group: "Leopold's maneuvers" },
      { id: 'procA_12', label: 'Auscultation of Fetal heart rate', maxMarks: 3 },
      { id: 'procA_13', label: 'Concludes and communicates results', maxMarks: 3 },
      { id: 'procA_14', label: 'Give proper and relevant advice to the mother', maxMarks: 3 },
    ],
  },
  B: {
    code: 'B',
    title: 'MONITORING OF MOTHER IN LABOR',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procB_1', label: 'Preparation of midwife', maxMarks: 1 },
      { id: 'procB_2', label: 'Preparation of mother', maxMarks: 1 },
      { id: 'procB_3', label: 'Preparation of equipment', maxMarks: 1 },
      { id: 'procB_4', label: 'Bladder emptying', maxMarks: 2 },
      { id: 'procB_5', label: 'Determine and measure the fundal height', maxMarks: 1 },
      { id: 'procB_6', label: 'Explore the fetal part lying in the fundus', maxMarks: 2, group: "Leopold's maneuvers" },
      { id: 'procB_7', label: 'Determine the position of the fetal back', maxMarks: 2, group: "Leopold's maneuvers" },
      { id: 'procB_8', label: 'Determine the fetal part lying in the lower abdomen', maxMarks: 2, group: "Leopold's maneuvers" },
      { id: 'procB_9', label: 'Determine if the head of the fetus is well flexed or extended', maxMarks: 2, group: "Leopold's maneuvers" },
      { id: 'procB_10', label: 'Determine the degree of descent', maxMarks: 2 },
      { id: 'procB_11', label: 'Auscultation of Fetal heart rate', maxMarks: 2 },
      { id: 'procB_12', label: 'Evaluation of uterine contractions', maxMarks: 2 },
      { id: 'procB_13', label: 'Vulva disinfection', maxMarks: 2, group: 'Vaginal examination' },
      { id: 'procB_14', label: 'Evaluate the dilatation', maxMarks: 3, group: 'Vaginal examination' },
      { id: 'procB_15', label: 'Descent of the presenting part', maxMarks: 3, group: 'Vaginal examination' },
      { id: 'procB_16', label: 'Situation of Membranes and fluids', maxMarks: 2, group: 'Vaginal examination' },
      { id: 'procB_17', label: 'Molding of the fetal head', maxMarks: 2, group: 'Vaginal examination' },
      { id: 'procB_18', label: 'Fill the partograph or/file correctly', maxMarks: 3 },
      { id: 'procB_19', label: 'Conclude and communicates results to the mother', maxMarks: 2 },
      { id: 'procB_20', label: 'Give proper and relevant advice to the mother and provide labor support', maxMarks: 3 },
    ],
  },
  C: {
    code: 'C',
    title: 'ASSISTANCE OF NORMAL DELIVERY (2nd STAGE OF LABOR)',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procC_1', label: 'Preparation of midwife', maxMarks: 2 },
      { id: 'procC_2', label: 'Preparation of mother', maxMarks: 2 },
      { id: 'procC_3', label: 'Preparation of equipment', maxMarks: 2 },
      { id: 'procC_4', label: 'Bladder emptying', maxMarks: 3 },
      { id: 'procC_5', label: 'Vulva disinfection', maxMarks: 2 },
      { id: 'procC_6', label: 'Put the sterile drape', maxMarks: 2 },
      { id: 'procC_7', label: 'Support the perineum properly', maxMarks: 4 },
      { id: 'procC_8', label: 'Assess for episiotomy if necessary', maxMarks: 4 },
      { id: 'procC_9', label: 'Deliver the head and check for cord around the neck', maxMarks: 4 },
      { id: 'procC_10', label: 'Proceed to deliver the shoulder and the rest of the body', maxMarks: 3 },
      { id: 'procC_11', label: "Keep the baby skin to skin on the mother's abdomen", maxMarks: 2 },
      { id: 'procC_12', label: 'Assess for the second baby and administer oxytocin within 1 minute', maxMarks: 3 },
      { id: 'procC_13', label: 'Clamp and cut the cord within 3 minutes', maxMarks: 2 },
      { id: 'procC_14', label: 'Show the baby to the mother to identify the sex and note the time of delivery', maxMarks: 2 },
      { id: 'procC_15', label: 'Give proper and relevant advice to the mother', maxMarks: 3 },
    ],
  },
  D: {
    code: 'D',
    title: 'ACTIVE MANAGEMENT OF THIRD STAGE OF LABOR (AMTSL)',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procD_1', label: 'Preparation of midwife', maxMarks: 2 },
      { id: 'procD_2', label: 'Preparation of mother', maxMarks: 2 },
      { id: 'procD_3', label: 'Preparation of equipment', maxMarks: 2 },
      { id: 'procD_4', label: 'Explain the procedure to the mother', maxMarks: 2 },
      { id: 'procD_5', label: 'Ensure there is no other baby', maxMarks: 2 },
      { id: 'procD_6', label: 'Ensure IM oxytocin was given within 1mn of delivery', maxMarks: 3 },
      { id: 'procD_7', label: 'Bladder emptying', maxMarks: 4 },
      { id: 'procD_8', label: 'Perform Controlled cord traction and deliver the placenta', maxMarks: 4 },
      { id: 'procD_9', label: 'Identify the placenta separation (Schultze or Matthews Duncan)', maxMarks: 1 },
      { id: 'procD_10', label: 'Uterine massage and teach the mother to do it herself', maxMarks: 4 },
      { id: 'procD_11', label: 'Genital area examination', maxMarks: 2 },
      { id: 'procD_12', label: 'Fetal surface (membranes, color, odor, cord)', maxMarks: 2, group: 'Placenta examination' },
      { id: 'procD_13', label: 'Maternal surface (cotyledons)', maxMarks: 2, group: 'Placenta examination' },
      { id: 'procD_14', label: 'Weigh the placenta', maxMarks: 2, group: 'Placenta examination' },
      { id: 'procD_15', label: 'Show the placenta to the mother and explain', maxMarks: 2, group: 'Placenta examination' },
      { id: 'procD_16', label: 'Give proper and relevant advice to the mother', maxMarks: 4 },
    ],
  },
  E: {
    code: 'E',
    title: 'REPAIR OF A TEAR OR EPISIOTOMY',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procE_1', label: 'Preparation of midwife', maxMarks: 2 },
      { id: 'procE_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procE_3', label: 'Preparation of equipment', maxMarks: 2 },
      { id: 'procE_4', label: 'Vulva disinfection', maxMarks: 3 },
      { id: 'procE_5', label: 'Infiltration of the anesthesia (lidocaine 2%)', maxMarks: 2 },
      { id: 'procE_6', label: 'Prepare the vaginal pack with a long tail if needed', maxMarks: 2 },
      { id: 'procE_7', label: 'Assess the vagina under a good source of light', maxMarks: 2, group: 'Repair of the episiotomy' },
      { id: 'procE_8', label: 'Explain to the mother that you are going to insert a vaginal pack', maxMarks: 2, group: 'Repair of the episiotomy' },
      { id: 'procE_9', label: 'Check the starting point', maxMarks: 2, group: 'Repair of the episiotomy' },
      { id: 'procE_10', label: 'Suture the mucosa (continuous suture) from top to downward and tie', maxMarks: 3, group: 'Repair of the episiotomy' },
      { id: 'procE_11', label: 'Suture the perineal muscles from top to downward (interrupted sutures)', maxMarks: 3, group: 'Repair of the episiotomy' },
      { id: 'procE_12', label: 'Suture the skin from vagina opening to the anus', maxMarks: 3, group: 'Repair of the episiotomy' },
      { id: 'procE_13', label: 'Remove the vaginal pack', maxMarks: 2, group: 'Repair of the episiotomy' },
      { id: 'procE_14', label: 'Massage the uterus', maxMarks: 3 },
      { id: 'procE_15', label: 'Inform the mother that you will do rectal examination and do it', maxMarks: 3 },
      { id: 'procE_16', label: 'Health education (hygiene of perineum and management of the episiotomy pain)', maxMarks: 4 },
    ],
  },
  F: {
    code: 'F',
    title: 'IMMEDIATE CARE OF THE NEW BORN',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procF_1', label: 'Preparation of midwife', maxMarks: 2 },
      { id: 'procF_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procF_3', label: 'Preparation of the equipment', maxMarks: 2 },
      { id: 'procF_4', label: 'Create an emotional relationship with the new born', maxMarks: 3 },
      { id: 'procF_5', label: 'Evaluate the APGAR score', maxMarks: 2 },
      { id: 'procF_6', label: 'Clean the newborn if necessary', maxMarks: 2 },
      { id: 'procF_7', label: 'Ligature the umbilical cord 2 times at 3 cm from the umbilicus of the baby, with 1cm of interval', maxMarks: 2 },
      { id: 'procF_8', label: 'Cut the umbilical cord (N.B if cord clamp, put it at 3cm from the umbilicus and cut)', maxMarks: 2 },
      { id: 'procF_9', label: 'Examine the umbilical cord for 1 vein and 2 arteries', maxMarks: 2 },
      { id: 'procF_10', label: 'General examination of the new born (head to toes)', maxMarks: 5 },
      { id: 'procF_11', label: 'Take the Weight, height, head circumference', maxMarks: 2 },
      { id: 'procF_12', label: 'Take the temperature of the new born', maxMarks: 2 },
      { id: 'procF_13', label: 'Drug administration: vit k, ophthalmic ointment', maxMarks: 2 },
      { id: 'procF_14', label: 'Dress the baby', maxMarks: 3 },
      { id: 'procF_15', label: "Baby's identification (Mother's name, birth date and hour, sex)", maxMarks: 2 },
      { id: 'procF_16', label: 'Initiate breastfeeding', maxMarks: 2 },
      { id: 'procF_17', label: 'Give proper and relevant advice to the mother', maxMarks: 3 },
    ],
  },
  G: {
    code: 'G',
    title: 'POST NATAL EXAMINATION',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procG_1', label: 'Preparation of the midwife', maxMarks: 2 },
      { id: 'procG_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procG_3', label: 'Preparation of the equipment', maxMarks: 2 },
      {
        id: 'procG_4',
        label: 'Has the information about the baby (general appearance, nutrition, elimination, sleeping, umbilical cord)',
        maxMarks: 5,
      },
      { id: 'procG_5', label: 'Bladder (Full or empty)', maxMarks: 3, group: 'Assessment of the mother — Full physical exam (head to toes)' },
      { id: 'procG_6', label: 'Head, face and neck', maxMarks: 2, group: 'Assessment of the mother — Full physical exam (head to toes)' },
      { id: 'procG_7', label: 'Upper limbs', maxMarks: 2, group: 'Assessment of the mother — Full physical exam (head to toes)' },
      { id: 'procG_8', label: 'Chest: symmetry, auscultation, and breast', maxMarks: 3, group: 'Assessment of the mother — Full physical exam (head to toes)' },
      { id: 'procG_9', label: 'Inspection of the abdomen', maxMarks: 2, group: 'Abdomen' },
      { id: 'procG_10', label: 'Auscultation of bowel movement', maxMarks: 2, group: 'Abdomen' },
      { id: 'procG_11', label: 'Palpation of the abdomen', maxMarks: 2, group: 'Abdomen' },
      { id: 'procG_12', label: 'Evaluate uterine involution', maxMarks: 3, group: 'Abdomen' },
      { id: 'procG_13', label: 'Lower limbs', maxMarks: 2, group: 'Assessment of the mother — Full physical exam (head to toes)' },
      { id: 'procG_14', label: 'Vulva inspection: Appreciate the discharges (lochia and episiotomy/tear if necessary)', maxMarks: 2 },
      {
        id: 'procG_15',
        label: 'Give proper and relevant advices to the mother (hygiene, family planning, baby care, Immunization, danger signs)',
        maxMarks: 4,
      },
      { id: 'procG_16', label: 'Encourage early ambulation', maxMarks: 2 },
    ],
  },
  H: {
    code: 'H',
    title: 'ASSESSMENT OF THE NEWBORN',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procH_1', label: 'Preparation of midwife', maxMarks: 2 },
      { id: 'procH_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procH_3', label: 'Preparation of the equipment', maxMarks: 3 },
      { id: 'procH_4', label: 'Has the information about the mother (general appearance, nutrition, elimination, sleeping, bleeding)', maxMarks: 5 },
      { id: 'procH_5', label: 'Appearance', maxMarks: 1, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_6', label: 'Vital signs', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_7', label: 'Reflexes are assessed throughout the examination of the appropriate part', maxMarks: 3, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_8', label: 'Head: sutures, fontanels, hair, shape', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_9', label: 'Face: eyes, ears, nose, mouth (cleft lip, cleft palate, tongue tie...)', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_10', label: 'Neck: mobility, stiffness and tumor', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_11', label: 'Trunk: Chest movement and symmetry', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_12', label: 'Upper limbs: assess for symmetry and abnormalities', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_13', label: 'Abdomen: assess for any abnormality, abdominal distension and umbilical cord', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_14', label: "Lower limbs: assess for symmetry and abnormalities; assess for hips dislocation (Barlow's test)", maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_15', label: 'Back: assess for any abnormality', maxMarks: 1, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_16', label: 'Genital organs: assess for elimination and any abnormality', maxMarks: 2, group: 'Full physical assessment of the newborn (head to toe)' },
      { id: 'procH_17', label: 'Anus: elimination', maxMarks: 1, group: 'Full physical assessment of the newborn (head to toe)' },
      {
        id: 'procH_18',
        label: 'Give proper and relevant advices to the mother (hygiene, family planning, baby care, Immunization, danger signs)',
        maxMarks: 4,
      },
    ],
  },
  I: {
    code: 'I',
    title: 'INSERTION OF IMPLANTS (JADELLE / IMPLANON)',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procI_1', label: 'Preparation of the midwife', maxMarks: 2 },
      { id: 'procI_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procI_3', label: 'Preparation of the equipment', maxMarks: 3 },
      { id: 'procI_4', label: 'Assist the client into a comfortable position', maxMarks: 1 },
      { id: 'procI_5', label: "Put the plastic mackintosh under the client's less used arm", maxMarks: 1 },
      { id: 'procI_6', label: 'Wash and disinfect hands', maxMarks: 2 },
      { id: 'procI_7', label: 'Stand to the side of the arm less used', maxMarks: 1 },
      { id: 'procI_8', label: 'Put on the sterile gloves', maxMarks: 2 },
      { id: 'procI_9', label: 'Disinfect the site with the iodized alcohol and let it dry', maxMarks: 2 },
      { id: 'procI_10', label: 'Insert the local anesthesia at the site of the insertion of the trocar where capsules will be inserted, massage to infiltrate the anesthesia', maxMarks: 3 },
      { id: 'procI_11', label: 'Put the middle sized sterile towel under the arm', maxMarks: 1 },
      { id: 'procI_12', label: 'Put the fenestrated sterile towel on the arm', maxMarks: 1 },
      { id: 'procI_13', label: 'Introduce the subcutaneous trocar pointed upwards toward the skin', maxMarks: 2 },
      { id: 'procI_14', label: 'Insert the Implanon / Jadelle in subcutaneous', maxMarks: 2 },
      { id: 'procI_15', label: 'Withdraw the trocar off skin and press with a sterile compress', maxMarks: 2 },
      { id: 'procI_16', label: 'Disinfect the site of the insertion with the iodized alcohol / povidone', maxMarks: 2 },
      { id: 'procI_17', label: 'Apply a compressive dry dressing', maxMarks: 2 },
      { id: 'procI_18', label: 'Put the material used in a solution for Decontamination', maxMarks: 2 },
      { id: 'procI_19', label: 'Remove gloves and wash hands', maxMarks: 2 },
      { id: 'procI_20', label: 'Explain to the client to keep the dressing dry for 7 days', maxMarks: 2 },
      { id: 'procI_21', label: 'Health education relevant to the method', maxMarks: 3 },
    ],
  },
  J: {
    code: 'J',
    title: 'WITHDRAWAL OF IMPLANTS (JADELLE / IMPLANON)',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procJ_1', label: 'Preparation of the midwife', maxMarks: 2 },
      { id: 'procJ_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procJ_3', label: 'Preparation of the equipment', maxMarks: 2 },
      { id: 'procJ_4', label: 'Assist the client into a comfortable position', maxMarks: 2 },
      { id: 'procJ_5', label: 'Put the mackintosh under the client arm', maxMarks: 2 },
      { id: 'procJ_6', label: 'Wash and disinfect hands', maxMarks: 2 },
      { id: 'procJ_7', label: 'Put on the sterile gloves', maxMarks: 2 },
      { id: 'procJ_8', label: 'Disinfect the site extensively with the iodized alcohol / povidone', maxMarks: 2 },
      { id: 'procJ_9', label: 'Make a local anesthesia of 1 to 2ml at the place of the insertion', maxMarks: 3 },
      { id: 'procJ_10', label: 'Put a sterile towel under the arm and a fenestrated sterile towel over the arm', maxMarks: 2 },
      { id: 'procJ_11', label: 'Incision of the capsule bottom at about 1cm', maxMarks: 2 },
      { id: 'procJ_12', label: 'Catch capsules with a clip mosquito and remove it', maxMarks: 2 },
      { id: 'procJ_13', label: 'Show the capsule to the client', maxMarks: 1 },
      { id: 'procJ_14', label: 'Suture if necessary', maxMarks: 2 },
      { id: 'procJ_15', label: 'Disinfect the site with iodized alcohol', maxMarks: 2 },
      { id: 'procJ_16', label: 'Apply a compressive dry dressing', maxMarks: 2 },
      { id: 'procJ_17', label: 'Put the material used in a solution for decontamination', maxMarks: 1 },
      { id: 'procJ_18', label: 'Remove gloves and wash hands', maxMarks: 2 },
      { id: 'procJ_19', label: 'Explain to the client to keep the dressing dry for 7 days', maxMarks: 2 },
      { id: 'procJ_20', label: 'Health education relevant to the method', maxMarks: 3 },
    ],
  },
  K: {
    code: 'K',
    title: 'INSERTION OF IUD',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procK_1', label: 'Preparation of the midwife', maxMarks: 1 },
      { id: 'procK_2', label: 'Preparation of the mother', maxMarks: 1 },
      { id: 'procK_3', label: 'Preparation of the equipment', maxMarks: 1 },
      { id: 'procK_4', label: 'Assist the client to lithotomy position', maxMarks: 1 },
      { id: 'procK_5', label: 'Wash and disinfect the hands', maxMarks: 2 },
      { id: 'procK_6', label: 'Put on gloves', maxMarks: 2 },
      { id: 'procK_7', label: 'Inspect the external genitalia', maxMarks: 1 },
      { id: 'procK_8', label: 'Disinfect vulva region and the perineum', maxMarks: 2 },
      { id: 'procK_9', label: 'Perform speculum exam', maxMarks: 1 },
      { id: 'procK_10', label: 'Inspect the cervix', maxMarks: 1 },
      { id: 'procK_11', label: 'Perform a bimanual vaginal exam', maxMarks: 2 },
      { id: 'procK_12', label: 'Remove gloves and wash hands', maxMarks: 2 },
      { id: 'procK_13', label: 'Put on the sterile gloves', maxMarks: 1 },
      { id: 'procK_14', label: 'Put one sterile towel under the client buttocks', maxMarks: 1 },
      { id: 'procK_15', label: 'Gently insert the speculum', maxMarks: 1 },
      { id: 'procK_16', label: 'Disinfect the cervix', maxMarks: 1 },
      { id: 'procK_17', label: 'Tell the client to cough and at the same time put the clip of tenaculum/Pozzi', maxMarks: 2 },
      { id: 'procK_18', label: 'Gently insert the uterine sound', maxMarks: 1 },
      { id: 'procK_19', label: 'Withdraw the uterine sound', maxMarks: 1 },
      { id: 'procK_20', label: 'Observe the number of cms and adjust cms to the IUD inserter', maxMarks: 2 },
      { id: 'procK_21', label: 'Remove the IUD and its inserter from the pack', maxMarks: 2 },
      { id: 'procK_22', label: 'Pull a little on the tenaculum clip', maxMarks: 1 },
      { id: 'procK_23', label: 'Insert the IUD', maxMarks: 2 },
      { id: 'procK_24', label: 'Remove the tenaculum/Pozzi and the inserter', maxMarks: 1 },
      { id: 'procK_25', label: 'Cut the stitches to 2 cms from the cervix', maxMarks: 1 },
      { id: 'procK_26', label: 'Withdraw the speculum and clean the vulva and the perineum', maxMarks: 2 },
      { id: 'procK_27', label: 'Put the used material in a solution of decontamination', maxMarks: 1 },
      { id: 'procK_28', label: 'Remove gloves and wash hands', maxMarks: 1 },
      { id: 'procK_29', label: 'Health education relevant to the method', maxMarks: 2 },
    ],
  },
  L: {
    code: 'L',
    title: 'REMOVAL OF THE IUD',
    fullMarks: 40,
    timeLabel: '30 min',
    items: [
      { id: 'procL_1', label: 'Preparation of the midwife', maxMarks: 2 },
      { id: 'procL_2', label: 'Preparation of the mother', maxMarks: 2 },
      { id: 'procL_3', label: 'Preparation of the equipment', maxMarks: 2 },
      { id: 'procL_4', label: 'Assist the client to a lithotomy position', maxMarks: 2 },
      { id: 'procL_5', label: 'Wash and disinfect the hands', maxMarks: 3 },
      { id: 'procL_6', label: 'Put on gloves', maxMarks: 2 },
      { id: 'procL_7', label: 'Disinfect the vulva', maxMarks: 3 },
      { id: 'procL_8', label: 'Insert the speculum', maxMarks: 3 },
      { id: 'procL_9', label: 'Disinfect the cervix', maxMarks: 3 },
      { id: 'procL_10', label: 'Withdraw the IUD on stitches with a Kocher forceps', maxMarks: 4 },
      { id: 'procL_11', label: 'Withdraw the speculum and clean the vulva and the perineum', maxMarks: 3 },
      { id: 'procL_12', label: 'Show the IUD to the client', maxMarks: 2 },
      { id: 'procL_13', label: 'Put used materials in a solution of decontamination', maxMarks: 2 },
      { id: 'procL_14', label: 'Remove gloves and wash hands', maxMarks: 2 },
      { id: 'procL_15', label: 'Give health education and give another method if needed', maxMarks: 4 },
    ],
  },
};

export const POST_PROCEDURE_SECTIONS: RubricSection[] = [
  {
    roman: 'VII',
    title: 'BEHAVIOR AND ATTITUDE OF THE STUDENTS',
    fullMarks: 15,
    items: [
      { id: 'sec7_empathy', label: 'Demonstrate empathy and reassurance to the client', maxMarks: 1 },
      { id: 'sec7_self_control', label: 'Keep Self control', maxMarks: 1 },
      { id: 'sec7_honest', label: 'Honest', maxMarks: 1 },
      { id: 'sec7_confidentiality', label: "Confidentiality of client's health information", maxMarks: 1 },
      { id: 'sec7_critical', label: 'Use of critical thinking', maxMarks: 1 },
      { id: 'sec7_interpersonal', label: 'Maintains interpersonal relationship with client and relatives', maxMarks: 1 },
      { id: 'sec7_privacy', label: "Respect of client's privacy", maxMarks: 1 },
      { id: 'sec7_judgment', label: 'Demonstrate good judgment of the situation', maxMarks: 2 },
      { id: 'sec7_positioning', label: 'Proper positioning of the patient', maxMarks: 1 },
      { id: 'sec7_speed', label: 'Speed', maxMarks: 1 },
      { id: 'sec7_asepsis', label: 'Maintains asepsis', maxMarks: 2 },
      { id: 'sec7_materials', label: 'Proper utilization materials/equipment', maxMarks: 1 },
      { id: 'sec7_resources', label: 'Economical use of available resources', maxMarks: 1 },
    ],
  },
  {
    roman: 'VIII',
    title: 'COMPLETION OF THE PROCEDURES',
    fullMarks: 3,
    items: [
      { id: 'sec8_comfortable', label: 'Leaves the patient comfortable', maxMarks: 1 },
      { id: 'sec8_clears', label: 'Clears away and Wash hands', maxMarks: 1 },
      { id: 'sec8_acknowledge', label: 'Acknowledge the participation of the client', maxMarks: 1 },
    ],
  },
  {
    roman: 'IX',
    title: 'RECORD KEEPING AND REPORT GIVING',
    fullMarks: 2,
    items: [
      { id: 'sec9_records', label: 'Records observations properly', maxMarks: 1 },
      { id: 'sec9_oral', label: 'Gives oral report and observations made on the client or during the procedure', maxMarks: 1 },
    ],
  },
  {
    roman: 'X',
    title: 'THEORETICAL KNOWLEDGE',
    fullMarks: 3,
    items: [
      { id: 'sec10_theory', label: 'Responds to questions with clarity and correctly', maxMarks: 3 },
    ],
  },
  {
    roman: 'XII',
    title: 'AUTO-EVALUATION',
    fullMarks: 2,
    items: [
      { id: 'sec12_autoeval', label: 'Realizes the weaknesses and strengths in their work and responses', maxMarks: 2 },
    ],
  },
];

export const PROCEDURE_CODES: ProcedureCode[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

export const PROCEDURE_CONCERN_FLAGS = [
  'Asepsis / Infection Prevention',
  'Client Safety & Consent',
  'Clinical Documentation / Partograph',
  'Medication / Oxytocin / Anesthesia Accuracy',
  'Communication & Counseling',
  'Remedial Clinical Practice Recommended',
] as const;

export function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function sumSectionMarks(section: RubricSection, scores: Record<string, number>): number {
  let total = 0;
  for (const item of section.items) {
    const val = scores[item.id] ?? 0;
    total += Math.min(item.maxMarks, Math.max(0, val));
  }
  return roundHalf(total);
}

export function sumProcedureMarks(code: ProcedureCode, scores: Record<string, number>): number {
  const proc = PROCEDURES_A_TO_L[code];
  let total = 0;
  for (const item of proc.items) {
    const val = scores[item.id] ?? 0;
    total += Math.min(item.maxMarks, Math.max(0, val));
  }
  return roundHalf(total);
}

export function calculateEvaluationTotals(evaluation: Pick<StudentEvaluation, 'procedureCode' | 'scores' | 'appeals'>): {
  prepTotal: number;
  procedureTotal: number;
  postTotal: number;
  baseTotal: number;
  appealAdjustment: number;
  finalTotal: number;
} {
  const prepTotal = roundHalf(
    PREP_AND_CASE_SECTIONS.reduce((acc, s) => acc + sumSectionMarks(s, evaluation.scores), 0)
  );
  const procedureTotal = sumProcedureMarks(evaluation.procedureCode, evaluation.scores);
  const postTotal = roundHalf(
    POST_PROCEDURE_SECTIONS.reduce((acc, s) => acc + sumSectionMarks(s, evaluation.scores), 0)
  );
  const baseTotal = roundHalf(prepTotal + procedureTotal + postTotal);
  const appealAdjustment = roundHalf(
    evaluation.appeals
      .filter((a) => a.status === 'Adjusted' || a.status === 'Upheld')
      .reduce((acc, a) => acc + a.adjustment, 0)
  );
  const finalTotal = roundHalf(Math.min(100, Math.max(0, baseTotal + appealAdjustment)));
  return { prepTotal, procedureTotal, postTotal, baseTotal, appealAdjustment, finalTotal };
}
