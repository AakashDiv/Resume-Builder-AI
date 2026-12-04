/*
 * What each plan includes, shown on the pricing and subscription pages.
 * The numbers match the defaults in backend/config/env.js.
 */
import { resumeTemplates } from "./resumeTemplates.js";

export const PRO_PRICE = "₹299";

export const freeFeatures = [
  { text: "Unlimited resume building", yes: true },
  { text: `All ${resumeTemplates.length} resume templates`, yes: true },
  { text: "Unlimited PDF downloads", yes: true },
  { text: "Upload your old resume to fill the builder", yes: true },
  { text: "3 ATS score checks a day", yes: true },
  { text: "3 AI resume improvements a month", yes: true },
  { text: "1 new job search a day", yes: true },
  { text: "Your top 3 job matches", yes: true },
  { text: "Resume tailoring for each job", yes: false },
  { text: "Cover letters", yes: false },
  { text: "Application tracker", yes: false }
];

export const proFeatures = [
  { text: "Everything in Free, with higher limits", yes: true },
  { text: "20 ATS score checks a day", yes: true },
  { text: "100 AI resume improvements a month", yes: true },
  { text: "10 new job searches a day", yes: true },
  { text: "All your job matches", yes: true },
  { text: "Resume tailoring for each job", yes: true },
  { text: "Cover letters", yes: true },
  { text: "AI writing help inside the builder", yes: true },
  { text: "Application tracker", yes: true },
  { text: "Auto-apply and email alerts (coming soon)", yes: false }
];
