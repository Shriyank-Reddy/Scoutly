// Skills dictionary: "Canonical|alias|alias". A leading "~" marks a common/low-signal skill (half weight).
const TABLE = `
JavaScript|js|javascript|ecmascript|es6
TypeScript|typescript|ts
Python|python|python3
Java|java
C++|c++|cpp
C#|c#|csharp
C|ansi c|c programming|c language|c/c++
Go|golang|go language|go programming
Rust|rust
Ruby|ruby
Swift|swift
Kotlin|kotlin
PHP|php
Scala|scala
R|r programming|r language|rstudio
MATLAB|matlab
SQL|sql|mysql|postgresql|postgres|sqlite|t-sql
NoSQL|nosql|mongodb|dynamodb|cassandra|redis
Bash|bash|shell scripting|shell
PowerShell|powershell
HTML|html|html5
CSS|css|css3|sass|scss
React|react|react.js|reactjs
Next.js|next.js|nextjs
Vue|vue|vue.js
Angular|angular
Node.js|node|node.js|nodejs
Express|express|express.js
Django|django
Flask|flask
FastAPI|fastapi
Spring|spring|spring boot
.NET|.net|dotnet|asp.net
Tailwind CSS|tailwind|tailwindcss
GraphQL|graphql
REST APIs|rest|restful|rest api|rest apis
Machine Learning|machine learning|ml
Deep Learning|deep learning|neural networks
NLP|nlp|natural language processing
Computer Vision|computer vision
LLMs|llm|llms|large language models|generative ai|genai
Reinforcement Learning|reinforcement learning
PyTorch|pytorch
TensorFlow|tensorflow|keras
scikit-learn|scikit-learn|sklearn
Pandas|pandas
NumPy|numpy
Data Analysis|data analysis|data analytics|analytics
Data Science|data science
Data Engineering|data engineering|etl|data pipelines
Spark|spark|pyspark
Hadoop|hadoop
Kafka|kafka
Airflow|airflow
Tableau|tableau
Power BI|power bi|powerbi
Statistics|statistics|statistical
AWS|aws|amazon web services|ec2|s3|lambda
Azure|azure
GCP|gcp|google cloud
Docker|docker|containers
Kubernetes|kubernetes|k8s
Terraform|terraform|infrastructure as code
CI/CD|ci/cd|cicd|continuous integration|github actions|jenkins
Linux|linux|unix
Networking|networking|tcp/ip|dns
Cybersecurity|cybersecurity|cyber security|infosec|information security
Penetration Testing|penetration testing|pentesting|pen testing|red team
Cryptography|cryptography|encryption
Security Engineering|appsec|application security|threat modeling|vulnerability
SIEM|siem|splunk|soc analyst
Reverse Engineering|reverse engineering|malware analysis
Embedded Systems|embedded|firmware|rtos|microcontrollers
Robotics|robotics|ros
Operating Systems|operating systems|kernel
Distributed Systems|distributed systems|microservices
Databases|databases|database design
Algorithms|algorithms|data structures|dsa
Systems Programming|systems programming|low-level
Mobile Development|mobile development|ios|android|react native|flutter
Game Development|game development|unity|unreal
Blockchain|blockchain|web3|solidity|smart contracts
Quantitative Finance|quantitative|quant|trading|algorithmic trading
Finance|finance|financial modeling|fintech
~Git|git|github|version control
~Excel|excel|spreadsheets
~Agile|agile|scrum
~Jira|jira
~Testing|unit testing|testing|jest|pytest|qa
~Figma|figma
UI/UX Design|ux|ui/ux|user experience|ui design|product design
Product Management|product management|product manager|roadmap
Marketing|marketing|seo|content marketing|growth marketing
Research|research|academic research|publications
Technical Writing|technical writing|documentation
~Communication|communication|presentation skills
~Teamwork|teamwork|collaboration|cross-functional
~Problem Solving|problem solving|problem-solving
Open Source|open source|open-source
Hardware|hardware|verilog|vhdl|fpga|circuit design
Computer Architecture|computer architecture|gpu|cuda|hpc
Bioinformatics|bioinformatics|computational biology
`;

export interface Skill {
  name: string;
  weight: number;
  re: RegExp;
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export const SKILLS: Skill[] = TABLE.trim()
  .split('\n')
  .map((line) => {
    const low = line.startsWith('~');
    const [name, ...aliases] = line.replace(/^~/, '').split('|');
    const alt = [...new Set([name.toLowerCase(), ...aliases.map((a) => a.toLowerCase())])]
      .map(esc)
      .sort((a, b) => b.length - a.length);
    // Boundaries that understand c++, c#, node.js, .net (plain \b does not).
    const pre = alt.every((a) => a.startsWith('\\.')) ? '(?<![a-z0-9])' : '(?<![a-z0-9.])';
    return {
      name,
      weight: low ? 0.5 : 1,
      re: new RegExp(`${pre}(?:${alt.join('|')})(?![a-z0-9+#])`, 'i'),
    };
  });

export const SKILL_WEIGHT = new Map(SKILLS.map((s) => [s.name, s.weight]));

// Dates, terms and the city of Silver Spring.
const NOT_THE_FRAMEWORK =
  /\b(?:summer|fall|autumn|winter|semester|quarter|term|break|graduat\w*|co-?op|intern\w*|silver)\b|\d/i;

/** "Spring" is usually the season in a posting. Count it only with a framework cue or in a list of technologies. */
function mentionsSpringFramework(text: string): boolean {
  if (/\bSpring\s?(?:Boot|Framework|MVC|Cloud|WebFlux|Data JPA|Security)\b/i.test(text))
    return true;
  for (const m of text.matchAll(/\bSpring\b/g)) {
    const before = text.slice(Math.max(0, m.index - 14), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 14);
    if (NOT_THE_FRAMEWORK.test(before) || NOT_THE_FRAMEWORK.test(after)) continue;
    if (/[,/|•]\s*$/.test(before) || /^\s*[,/|•]/.test(after)) return true;
  }
  return false;
}

// Names that are also everyday words (or single letters). A dictionary match is not enough evidence, so each has
// its own rule. The failures these prevent were all seen in live postings: "graduating Spring 2028",
// "networking opportunities", "spark innovation", "Unity Catalog", "multi-node", "the rest of the team".
const STRICT = new Map<string, (text: string) => boolean>(
  Object.entries({
    C: /\bC(?:\/C\+\+|\s+(?:programming|language))|\bANSI C\b/,
    R: /\bR\s+(?:programming|language)\b|\bRStudio\b/,
    Go: /\bGolang\b|\bGo\s+(?:programming|language)\b|\b(?:in|with|using) Go\b/,
    Express: /\bExpress\.?js\b|\bNode(?:\.?js)?\s*(?:[,/&+]|and)\s*Express\b/i,
    'REST APIs': /\bRESTful\b|\brest apis?\b|\bREST\b(?! OF\b)/,
    Spark: /\bSpark\b|\bpyspark\b|\bPySpark\b/,
    'Node.js': /(?<![\w-])(?:[Nn]ode\.?js|Node\.?JS|NODE\.?JS|Node(?=\s*(?:[,/&+|•]|$)))/m,
    Networking:
      /\b(?:tcp\/ip|dns|computer networking)\b|(?<!\b(?:social|professional|social and|professional and) )\bnetworking\b(?!\s+(?:opportunit|event|session|lunch|with|across|skills|social|and (?:social|professional|mentor|develop|community)))/i,
    'Game Development': /\bgame development\b|\bUnity\b(?! Catalog)|\bUnreal\b/i,
  }).map(([name, re]) => [name, (text: string) => re.test(text)] as const),
);
STRICT.set('Spring', mentionsSpringFramework);

/** Find canonical skills mentioned in free text. */
export function extractSkills(text: string): string[] {
  return SKILLS.filter((s) => (STRICT.get(s.name) ?? ((t: string) => s.re.test(t)))(text)).map(
    (s) => s.name,
  );
}

export const ALL_SKILL_NAMES = SKILLS.map((s) => s.name);
export function canonicalSkill(input: string): string | null {
  const hit = SKILLS.find((s) => s.name.toLowerCase() === input.trim().toLowerCase());
  if (hit) return hit.name;
  const ex = extractSkills(input);
  return ex[0] ?? null;
}
