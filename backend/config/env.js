import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(backendRoot, "..");
const externalEnv = { ...process.env };

const nodeEnv = process.env.NODE_ENV || "development";
const envFile = `.env.${nodeEnv}`;

if (nodeEnv === "test") {
  dotenv.config({ path: path.resolve(backendRoot, ".env.test") });
  dotenv.config({ path: path.resolve(projectRoot, ".env.test"), override: false });
} else {
  dotenv.config({ path: path.resolve(backendRoot, ".env") });
  dotenv.config({ path: path.resolve(backendRoot, envFile), override: true });
  dotenv.config({ path: path.resolve(projectRoot, ".env"), override: false });
  dotenv.config({ path: path.resolve(projectRoot, envFile), override: true });
}

Object.assign(process.env, externalEnv);

const requiredVars = ["MONGO_URI", "JWT_SECRET"];
for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  backendPublicUrl: process.env.BACKEND_PUBLIC_URL || `http://localhost:${Number(process.env.PORT || 5000)}`,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  clientBaseUrl: process.env.CLIENT_BASE_URL || process.env.CLIENT_ORIGIN || "http://localhost:5173",
  openAiApiKey: process.env.OPENAI_API_KEY || "",
  openAiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini",
  rapidApiKey: process.env.RAPIDAPI_KEY || "",
  openWebNinjaApiKey: process.env.OPENWEBNINJA_API_KEY || "",
  jsearchCountry: (process.env.JSEARCH_COUNTRY || "in").toLowerCase(),
  searchHistoryDays: Math.max(0, Number(process.env.SEARCH_HISTORY_DAYS ?? 30) || 0),
  jobCacheDays: Math.max(0, Number(process.env.JOB_CACHE_DAYS ?? 30) || 0),
  jobSearchesPerDayFree: Math.max(0, Number(process.env.JOB_SEARCHES_PER_DAY_FREE ?? 1) || 0),
  jobSearchesPerDayPro: Math.max(0, Number(process.env.JOB_SEARCHES_PER_DAY_PRO ?? 10) || 0),
  atsScoresPerDayFree: Math.max(0, Number(process.env.ATS_SCORES_PER_DAY_FREE ?? 3) || 0),
  atsScoresPerDayPro: Math.max(0, Number(process.env.ATS_SCORES_PER_DAY_PRO ?? 20) || 0),
  aiImprovesPerMonthFree: Math.max(0, Number(process.env.AI_IMPROVES_PER_MONTH_FREE ?? 3) || 0),
  aiImprovesPerMonthPro: Math.max(0, Number(process.env.AI_IMPROVES_PER_MONTH_PRO ?? 100) || 0),
  jsearchHost: process.env.JSEARCH_HOST || "jsearch.p.rapidapi.com",
  jsearchNumPages: Math.max(1, Number(process.env.JSEARCH_NUM_PAGES || 1)),
  redisUrl: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  queueEnabled: process.env.QUEUE_ENABLED !== "false",
  autoApplyDryRun: process.env.AUTO_APPLY_DRY_RUN !== "false",
  autoApplyHeadless: process.env.AUTO_APPLY_HEADLESS !== "false",
  autoApplyDelayMs: Math.max(0, Number(process.env.AUTO_APPLY_DELAY_MS || 30000)),
  linkedInEmail: process.env.LINKEDIN_EMAIL || "",
  linkedInPassword: process.env.LINKEDIN_PASSWORD || "",
  naukriEmail: process.env.NAUKRI_EMAIL || "",
  naukriPassword: process.env.NAUKRI_PASSWORD || "",
  schedulerEnabled: process.env.SCHEDULER_ENABLED !== "false",
  schedulerTimezone: process.env.SCHEDULER_TIMEZONE || "Asia/Kolkata",
  jobMatcherCron: process.env.JOB_MATCHER_CRON || "0 9 * * *",
  dailyDigestCron: process.env.DAILY_DIGEST_CRON || "0 9 * * *",
  schedulerRunOnStart: process.env.SCHEDULER_RUN_ON_START === "true",
  emailEnabled: process.env.EMAIL_ENABLED === "true",
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || "ShortlistSetu <no-reply@localhost>",
  planTestEmails: (process.env.PLAN_TEST_EMAILS || "").toLowerCase().split(",").map((email) => email.trim()).filter(Boolean),
  allowTestProUpgrade: process.env.ALLOW_TEST_PRO_UPGRADE === "true" || process.env.NODE_ENV === "development",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  stripeProPriceId: process.env.STRIPE_PRO_PRICE_ID || "",
  adminEmails: String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  pythonBin: process.env.PYTHON_BIN || "python",
  adminEmail: process.env.ADMIN_EMAIL || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET
};
