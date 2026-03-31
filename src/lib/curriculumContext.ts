// Curriculum reference data for IGCSE/A-Level subjects (Cambridge, Edexcel, Oxford AQA)
// Injected into Study Agent context when curriculum-related queries are detected.

export const CAMBRIDGE_MATH_CONTEXT = `
CAMBRIDGE IGCSE MATHEMATICS (0580/0980)
Syllabus version: 2023-2025
Assessment: Paper 1 (non-calculator), Paper 2, Paper 3, Paper 4. Extended and Core tiers.

Key topic areas and what students must know:
- Number: HCF, LCM, prime factorization, standard form (scientific notation),
  surds, rational/irrational numbers, percentage change, reverse percentage,
  compound interest formula: A = P(1+r/n)^nt

- Algebra: expanding brackets, factorising quadratics (including completing the square),
  solving simultaneous equations (substitution and elimination),
  quadratic formula: x = (-b ± √(b²-4ac)) / 2a
  function notation f(x), inverse functions, composite functions fog(x)

- Geometry: circle theorems (ALL 8 must be known),
  Pythagoras theorem, trigonometry SOHCAHTOA,
  sine rule: a/sinA = b/sinB = c/sinC
  cosine rule: a² = b² + c² - 2bc·cosA
  area of triangle = ½ab·sinC

- Statistics: mean/median/mode from frequency tables,
  cumulative frequency curves, box plots,
  histograms with frequency density,
  scatter diagrams and correlation

- Probability: tree diagrams, Venn diagrams,
  P(A∪B) = P(A) + P(B) - P(A∩B)
  conditional probability P(A|B)
`;

export const CAMBRIDGE_PHYSICS_CONTEXT = `
CAMBRIDGE IGCSE PHYSICS (0625/0972)
Syllabus version: 2023-2025

Key formulas students MUST know:
- v = u + at (equations of motion)
- s = ut + ½at²
- v² = u² + 2as
- F = ma (Newton's second law)
- W = mg (weight)
- p = mv (momentum)
- KE = ½mv²
- GPE = mgh
- P = W/t (power)
- P = IV, P = I²R, P = V²/R
- V = IR (Ohm's law)
- Q = It (charge)
- E = QV (energy)
- n = sin i / sin r (Snell's law)
- v = fλ (wave equation)
- T = 1/f (period-frequency)

Key concepts for 2023-2025:
- Space physics is now included (planets, stars, life cycle of stars, Big Bang theory)
- Renewable and non-renewable energy sources
- Particle model and changes of state
- Electromagnetic spectrum in order:
  radio, microwave, infrared, visible, UV, X-ray, gamma (increasing frequency)
`;

export const CAMBRIDGE_CHEMISTRY_CONTEXT = `
CAMBRIDGE IGCSE CHEMISTRY (0620/0971)
Syllabus version: 2023-2025

Key content:
- Atomic structure: protons, neutrons, electrons
  Electronic configurations up to atomic number 20
  Isotopes and relative atomic mass

- Bonding: ionic (metal+non-metal), covalent (non-metal+non-metal), metallic bonding

- Mole calculations: n = m/Mr
  concentration c = n/V (mol/dm³)

- Rates of reaction factors:
  temperature, concentration, surface area, catalyst, pressure (gases)

- Organic chemistry (IGCSE level):
  Alkanes CnH2n+2 (methane, ethane, propane...)
  Alkenes CnH2n (ethene, propene...)
  Alcohols CnH2n+1OH
  Carboxylic acids
  Addition and substitution reactions

- Electrochemistry: electrolysis rules,
  products at electrodes, half-equations
`;

export const CAMBRIDGE_BIOLOGY_CONTEXT = `
CAMBRIDGE IGCSE BIOLOGY (0610/0970)
Syllabus version: 2023-2025

Key content areas:
- Cell biology: plant vs animal cell differences
  Mitosis (PMAT) and Meiosis
  Diffusion, osmosis, active transport

- Nutrition: balanced diet components,
  photosynthesis: 6CO2 + 6H2O → C6H12O6 + 6O2
  factors affecting rate of photosynthesis

- Respiration:
  Aerobic: C6H12O6 + 6O2 → 6CO2 + 6H2O + energy
  Anaerobic (in humans): glucose → lactic acid
  Anaerobic (in yeast): glucose → ethanol + CO2

- Genetics: DNA structure, genes, alleles
  Dominant/recessive inheritance
  Punnett squares
  Sex determination (XX/XY)
  Genetic diseases: sickle cell, cystic fibrosis

- Ecology: food chains/webs, energy transfer,
  carbon cycle, nitrogen cycle, water cycle
  Biodiversity and conservation
`;

export const CAMBRIDGE_ENGLISH_CONTEXT = `
CAMBRIDGE IGCSE ENGLISH LANGUAGE (0500/0990)
Key assessment objectives 2023-2025:

Reading skills assessed:
- Skimming for gist and main ideas
- Scanning for specific information
- Inference and deduction
- Understanding writer's purpose and audience
- Analyzing language effects
- Summary writing (selecting relevant points)

Writing skills assessed:
- Directed writing (matching tone/purpose/audience)
- Continuous writing (narrative/descriptive/discursive)
- Accuracy in grammar, punctuation, spelling
- Vocabulary range and precision
- Structure and organization
- Paragraphing

Common question types:
- Find and copy questions (direct retrieval)
- Explain how language is used (effect questions)
- Compare two texts
- Write a summary
- Directed writing task
- Extended creative/discursive writing
`;

export const CAMBRIDGE_CS_CONTEXT = `
CAMBRIDGE IGCSE COMPUTER SCIENCE (0478/0984)
Syllabus version: 2023-2025

Key topics:
- Data representation: binary, denary, hexadecimal
  conversions between number systems
  binary addition and overflow
  two's complement for negative numbers
  ASCII and Unicode

- Problem solving and programming:
  Pseudocode syntax (Cambridge specific):
    INPUT, OUTPUT, IF...THEN...ELSE...ENDIF
    FOR...TO...NEXT, WHILE...DO...ENDWHILE
    PROCEDURE, FUNCTION, RETURN
    Arrays: DECLARE name : ARRAY[1:10] OF INTEGER
  Python is the recommended language

- Data structures: arrays, records, stacks,
  queues, linked lists, binary trees

- Algorithms: linear search, binary search,
  bubble sort, insertion sort, merge sort

- Networking: LAN, WAN, client-server,
  peer-to-peer, IP addresses, MAC addresses,
  TCP/IP, HTTP, HTTPS, FTP, DNS

- Database: primary key, foreign key,
  SQL: SELECT, FROM, WHERE, ORDER BY

- Security: encryption, malware types,
  phishing, brute force attacks

- Hardware: CPU components (ALU, CU, registers, cache),
  Von Neumann architecture,
  input/output/storage devices
`;

const CURRICULUM_KEYWORDS: Record<string, string[]> = {
  math: [
    'math', 'maths', 'mathematics', 'algebra', 'geometry', 'quadratic',
    'trigonometry', 'simultaneous', 'equation', 'calculus', 'statistics',
    'probability', 'vectors', 'matrices', 'surds', 'logarithm',
  ],
  physics: [
    'physics', 'force', 'energy', 'circuit', 'newton', 'ohm', 'velocity',
    'acceleration', 'momentum', 'wave', 'electromagnetic', 'gravity',
    'kinetic', 'potential', 'power', 'current', 'voltage', 'resistance',
  ],
  chemistry: [
    'chemistry', 'atom', 'element', 'compound', 'reaction', 'molecule',
    'bond', 'ionic', 'covalent', 'mole', 'electrolysis', 'organic',
    'alkane', 'alkene', 'acid', 'base', 'periodic table', 'electron',
  ],
  biology: [
    'biology', 'cell', 'photosynthesis', 'respiration', 'dna', 'gene',
    'osmosis', 'diffusion', 'mitosis', 'meiosis', 'genetics', 'evolution',
    'ecosystem', 'enzyme', 'protein', 'chromosome', 'nucleus',
  ],
  english: [
    'english', 'writing', 'reading', 'language', 'essay', 'narrative',
    'descriptive', 'inference', 'comprehension', 'vocabulary', 'grammar',
    'punctuation', 'mark scheme', 'directed writing',
  ],
  cs: [
    'computer science', 'computer', 'binary', 'algorithm', 'python',
    'pseudocode', 'programming', 'network', 'database', 'sql', 'cpu',
    'hardware', 'software', 'encryption', 'sorting', 'searching',
  ],
};

export function getCurriculumContext(query: string): string {
  const q = query.toLowerCase();

  if (CURRICULUM_KEYWORDS.math.some(k => q.includes(k))) return CAMBRIDGE_MATH_CONTEXT;
  if (CURRICULUM_KEYWORDS.physics.some(k => q.includes(k))) return CAMBRIDGE_PHYSICS_CONTEXT;
  if (CURRICULUM_KEYWORDS.chemistry.some(k => q.includes(k))) return CAMBRIDGE_CHEMISTRY_CONTEXT;
  if (CURRICULUM_KEYWORDS.biology.some(k => q.includes(k))) return CAMBRIDGE_BIOLOGY_CONTEXT;
  if (CURRICULUM_KEYWORDS.cs.some(k => q.includes(k))) return CAMBRIDGE_CS_CONTEXT;
  if (CURRICULUM_KEYWORDS.english.some(k => q.includes(k))) return CAMBRIDGE_ENGLISH_CONTEXT;

  return 'Apply general IGCSE/A-Level academic standards and examiner language.';
}

const CURRICULUM_DETECTION_KEYWORDS = [
  'igcse', 'gcse', 'cambridge', 'edexcel', 'oxford aqa', 'a-level', 'as-level',
  'syllabus', 'exam', 'paper', 'mark scheme', 'grade',
  ...CURRICULUM_KEYWORDS.math,
  ...CURRICULUM_KEYWORDS.physics,
  ...CURRICULUM_KEYWORDS.chemistry,
  ...CURRICULUM_KEYWORDS.biology,
  ...CURRICULUM_KEYWORDS.english,
  ...CURRICULUM_KEYWORDS.cs,
];

export function isCurriculumRelated(text: string): boolean {
  const lower = text.toLowerCase();
  return CURRICULUM_DETECTION_KEYWORDS.some(kw => lower.includes(kw));
}

// Maps query text to a clean subject name for the RAG subject_filter parameter.
// Returns undefined when no subject is detected so the RAG search is unfiltered.
export function detectSubject(text: string): string | undefined {
  const q = text.toLowerCase();
  if (CURRICULUM_KEYWORDS.biology.some(k => q.includes(k)))   return 'Biology';
  if (CURRICULUM_KEYWORDS.chemistry.some(k => q.includes(k))) return 'Chemistry';
  if (CURRICULUM_KEYWORDS.physics.some(k => q.includes(k)))   return 'Physics';
  if (CURRICULUM_KEYWORDS.math.some(k => q.includes(k)))      return 'Mathematics';
  if (CURRICULUM_KEYWORDS.cs.some(k => q.includes(k)))        return 'Computer Science';
  if (CURRICULUM_KEYWORDS.english.some(k => q.includes(k)))   return 'English Language';
  return undefined;
}

export function buildCurriculumAddendum(messageText: string): string {
  return `

CURRICULUM ACCURACY NOTICE:
This question appears to be related to IGCSE/GCSE level curriculum. Apply these additional rules:

1. ALWAYS use the correct formula/definition as specified in the official Cambridge, Edexcel, or Oxford AQA syllabus (2023-2025 versions).
2. If the student mentions a specific board (Cambridge/Edexcel/AQA) tailor your answer to that board's specific requirements and mark scheme language.
3. When explaining processes, use the exact terminology the examiner expects to see.
4. For mark scheme questions, structure answers with the number of marks in mind — each mark requires one distinct correct point.
5. Always mention if something varies between exam boards to avoid confusion.
6. Current syllabus years: Cambridge 2023-2025, Edexcel 2024-2025, Oxford AQA 2024-2025.

Relevant curriculum reference for this query:
${getCurriculumContext(messageText)}`;
}
