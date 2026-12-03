/*
 * Skills the ATS score understands. The first name is the one shown to users;
 * the others are different ways of writing the same skill.
 */
const SKILLS = [
  // Software
  ["javascript", "java script", "es6"], ["typescript"], ["react", "react.js", "reactjs"], ["react native"],
  ["node.js", "nodejs", "node js", "node"], ["express.js", "expressjs", "express"], ["next.js", "nextjs"],
  ["angular", "angularjs", "angular.js"], ["vue.js", "vuejs", "vue"], ["redux"], ["html", "html5"], ["css", "css3"],
  ["tailwind", "tailwindcss", "tailwind css"], ["bootstrap"], ["python"], ["django"], ["flask"], ["fastapi"],
  ["java"], ["spring boot", "springboot", "spring framework"], ["c++"], ["c#", "csharp"], [".net", "asp.net", "dotnet"],
  ["php"], ["laravel"], ["golang"], ["ruby on rails", "ruby"], ["kotlin"], ["swift"], ["android"], ["ios"], ["flutter"],
  ["mongodb", "mongo db", "mongo"], ["mysql"], ["postgresql", "postgres"], ["redis"], ["sql"], ["firebase"],
  ["rest api", "rest apis", "restful"], ["graphql"], ["microservices", "micro services"], ["git"], ["github"],
  ["docker"], ["kubernetes", "k8s"], ["aws", "amazon web services"], ["azure"], ["gcp", "google cloud"],
  ["ci/cd", "ci cd", "continuous integration"], ["jenkins"], ["linux"], ["terraform"],
  ["selenium"], ["manual testing"], ["automation testing", "test automation"], ["jest"], ["cypress"], ["playwright"],
  // Data and AI
  ["ai", "artificial intelligence"], ["ml", "machine learning"], ["deep learning"], ["nlp", "natural language processing"],
  ["openai"], ["llm", "large language model", "large language models"], ["data analysis", "data analytics"],
  ["power bi", "powerbi"], ["tableau"], ["excel", "ms excel", "microsoft excel", "advanced excel"], ["pandas"], ["numpy"],
  ["spark", "pyspark"], ["statistics"],
  // Design
  ["figma"], ["photoshop"], ["illustrator"], ["canva"], ["ui/ux", "ui ux", "ux design", "ui design", "user experience"],
  // People and hiring
  ["talent acquisition"], ["recruitment", "recruiting", "recruiter"], ["sourcing"], ["screening"], ["onboarding"],
  ["employee engagement"], ["employee relations"], ["payroll"], ["hris"], ["performance management"],
  ["interviewing", "interview coordination"], ["headhunting"], ["boolean search"], ["applicant tracking system", "ats"],
  ["stakeholder management"], ["training and development", "learning and development"],
  // Marketing and sales
  ["seo", "search engine optimization"], ["sem", "search engine marketing"], ["google ads", "adwords"],
  ["google analytics"], ["content marketing"], ["social media"], ["email marketing"], ["digital marketing"],
  ["copywriting"], ["branding"], ["market research"], ["lead generation"], ["crm"], ["salesforce"],
  ["business development"], ["negotiation"], ["account management"], ["cold calling"], ["customer service", "customer support"],
  // Finance and operations
  ["accounting"], ["tally"], ["gst"], ["taxation"], ["auditing", "audit"], ["financial analysis"],
  ["financial modeling", "financial modelling"], ["accounts payable"], ["accounts receivable"], ["reconciliation"],
  ["sap"], ["project management"], ["agile"], ["scrum"], ["jira"], ["supply chain"], ["procurement"], ["logistics"],
  ["inventory management"]
];

/* A database named in the resume also shows the skill it is built on. */
const IMPLIES = { mysql: ["sql"], postgresql: ["sql"], github: ["git"], "react native": ["react"] };

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// "you will excel at" and "express interest" are ordinary English, not skills.
const NOT_FOLLOWED_BY = { excel: "(?!\\s+(?:at|in)\\b)", express: "(?!\\s+(?:your|interest|an?)\\b)" };

const MATCHERS = SKILLS.map(([name, ...aliases]) => ({
  name,
  pattern: new RegExp(
    [name, ...aliases]
      .sort((a, b) => b.length - a.length)
      .map((alias) => `(?<![a-z0-9+#])${escape(alias)}(?![a-z0-9+#])${NOT_FOLLOWED_BY[alias] || ""}`)
      .join("|"),
    "g"
  )
}));

export function findSkills(text) {
  const clean = String(text || "").toLowerCase();
  // Mail addresses and links ("name@node.dev", "github.com/me") are not skill claims.
  const prose = clean.replace(/\S+@\S+|(?:https?:\/\/|www\.)\S+|\b\S+\.(?:com|in|io|dev|org)\/\S*/g, " ");
  const found = new Set(MATCHERS.filter(({ pattern }) => new RegExp(pattern.source).test(prose)).map(({ name }) => name));
  for (const name of [...found]) (IMPLIES[name] || []).forEach((implied) => found.add(implied));
  return found;
}

export function removeSkills(text) {
  return MATCHERS.reduce((rest, { pattern }) => rest.replace(pattern, " "), String(text || "").toLowerCase());
}
