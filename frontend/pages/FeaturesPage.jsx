import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  FaArrowRight, FaBriefcase, FaCheck, FaClipboardCheck, FaCloudArrowUp, FaCompress,
  FaEnvelopeOpenText, FaFilePdf, FaFolderOpen, FaGaugeHigh, FaKey, FaMagnifyingGlass,
  FaMobileScreen, FaNewspaper, FaPalette, FaRegFileLines, FaWandMagicSparkles
} from "react-icons/fa6";
import Seo from "../components/Seo.jsx";
import TemplateThumbnail from "../components/TemplateThumbnail.jsx";
import { resumeTemplates } from "../data/resumeTemplates.js";
import "./FeaturesPage.css";

const EASE = [0.22, 1, 0.36, 1];

function Reveal({ children, className = "", delay = 0, x = 0, y = 26 }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.65, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* Counts through `length` steps, only while the demo is on screen. */
function useLoop(length, ms) {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return undefined;
    const timer = setInterval(() => setStep((value) => (value + 1) % length), ms);
    return () => clearInterval(timer);
  }, [inView, reduce, length, ms]);
  return [ref, reduce ? length - 1 : step];
}

/* ─── Demo visuals (sample data) ─────────────────────────────────────────── */

const SHOWCASE = ["modern-professional-2", "ats-friendly-resume-7", "professional-cv", "ats-friendly-resume-3"];

function BuilderDemo() {
  const [ref, step] = useLoop(SHOWCASE.length, 2600);
  const template = resumeTemplates.find((item) => item.id === SHOWCASE[step]) || resumeTemplates[0];
  return (
    <div ref={ref} className="ft-demo ft-builder">
      <div className="ft-paper">
        <AnimatePresence mode="wait">
          <motion.div
            key={template.id}
            initial={{ opacity: 0, rotateY: -28, x: 30 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            exit={{ opacity: 0, rotateY: 22, x: -30 }}
            transition={{ duration: 0.45, ease: EASE }}
            style={{ width: "100%", height: "100%" }}
          >
            <TemplateThumbnail template={template} renderSource="live" />
          </motion.div>
        </AnimatePresence>
      </div>
      <motion.span className="ft-float ft-float-a" animate={{ y: [0, -8, 0] }} transition={{ duration: 4.5, repeat: Infinity }}>
        <FaFilePdf /> A4 PDF ready
      </motion.span>
      <motion.span className="ft-float ft-float-b" animate={{ y: [0, 8, 0] }} transition={{ duration: 5.5, repeat: Infinity }}>
        <FaPalette /> {template.name}
      </motion.span>
    </div>
  );
}

const KEYWORDS = ["React", "TypeScript", "REST APIs", "Testing", "GraphQL"];

function ScoreDemo() {
  const [ref, step] = useLoop(KEYWORDS.length + 2, 900);
  const found = Math.min(step, KEYWORDS.length);
  const score = 48 + found * 9;
  return (
    <div ref={ref} className="ft-demo">
      <div className="ft-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" className="ft-ring-bg" />
          <motion.circle cx="60" cy="60" r="50" className="ft-ring-fg" pathLength="100" strokeDasharray="100" animate={{ strokeDashoffset: 100 - score }} transition={{ duration: 0.6 }} transform="rotate(-90 60 60)" />
        </svg>
        <strong>{score}</strong>
        <small>ATS score</small>
      </div>
      <div className="ft-chips">
        {KEYWORDS.map((word, index) => (
          <motion.span key={word} className={`ft-chip${index < found ? " is-on" : ""}`} animate={{ scale: index === found - 1 ? [1, 1.14, 1] : 1 }}>
            {index < found ? <FaCheck /> : "+"} {word}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function TailorDemo() {
  const [ref, step] = useLoop(5, 1300);
  return (
    <div ref={ref} className="ft-demo ft-stack">
      <p className={`ft-line is-old${step > 0 ? " is-struck" : ""}`}>Worked on the website and fixed bugs.</p>
      <motion.p className="ft-line is-new" animate={{ opacity: step > 1 ? 1 : 0, x: step > 1 ? 0 : 24 }}>
        Rebuilt the checkout flow in React and fixed recurring defects.
      </motion.p>
      <p className={`ft-line is-old${step > 2 ? " is-struck" : ""}`}>Helped the team with UI tasks.</p>
      <motion.p className="ft-line is-new" animate={{ opacity: step > 3 ? 1 : 0, x: step > 3 ? 0 : 24 }}>
        Built shared UI components used across the product.
      </motion.p>
      <span className="ft-note">You tick and edit every change before it is used.</span>
    </div>
  );
}

const JOBS = [
  { role: "React Developer", company: "Northwind", match: 88 },
  { role: "Frontend Engineer", company: "Acme Labs", match: 74 },
  { role: "Full Stack Developer", company: "Zypher", match: 61 }
];

function JobsDemo() {
  const [ref, step] = useLoop(JOBS.length, 1700);
  return (
    <div ref={ref} className="ft-demo ft-stack">
      <div className="ft-search"><FaMagnifyingGlass /> frontend developer · Delhi NCR</div>
      {JOBS.map((job, index) => (
        <motion.div key={job.role} className={`ft-job${index === step ? " is-on" : ""}`} animate={{ scale: index === step ? 1.03 : 1 }}>
          <div>
            <b>{job.role}</b>
            <small>{job.company}</small>
            <span className="ft-bar"><motion.i initial={{ width: 0 }} whileInView={{ width: `${job.match}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: index * 0.15 }} /></span>
          </div>
          <em>{job.match}%</em>
        </motion.div>
      ))}
    </div>
  );
}

const CHECKLIST = ["Resume chosen", "Cover letter written", "Job page opened", "Marked as applied"];

function ApplyDemo() {
  const [ref, step] = useLoop(CHECKLIST.length + 1, 1100);
  return (
    <div ref={ref} className="ft-demo ft-stack">
      <div className="ft-letter">
        {[96, 88, 92, 60].map((width, index) => (
          <motion.i key={width} initial={{ width: 0 }} whileInView={{ width: `${width}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.2 + index * 0.25 }} />
        ))}
      </div>
      {CHECKLIST.map((item, index) => (
        <div key={item} className={`ft-check${index < step ? " is-on" : ""}`}>
          <span><FaCheck /></span> {item}
        </div>
      ))}
    </div>
  );
}

const COLUMNS = ["Saved", "Applied", "Interview", "Offer"];

function TrackerDemo() {
  const [ref, step] = useLoop(COLUMNS.length, 1600);
  return (
    <div ref={ref} className="ft-demo">
      <div className="ft-board">
        {COLUMNS.map((column, index) => (
          <div key={column} className={`ft-col${index === step ? " is-on" : ""}`}>
            <span>{column}</span>
            {index === step ? (
              <motion.div layoutId="ft-ticket" className="ft-ticket" transition={{ duration: 0.55, ease: EASE }}>
                <b>Northwind</b>
                <small>React Developer</small>
              </motion.div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Content ────────────────────────────────────────────────────────────── */

const FEATURES = [
  {
    id: "builder", icon: FaRegFileLines, accent: "#2563eb", badge: "Free", label: "Resume Builder",
    title: "Build a resume that looks right on paper",
    text: `${resumeTemplates.length} templates with a live A4 preview. What you see is what downloads.`,
    points: ["Clean page breaks and selectable PDF text", "Colour, font and spacing controls", "Fit to one page in one click", "Photo, projects, certifications and more"],
    cta: "Open the builder", to: "/builder", Demo: BuilderDemo
  },
  {
    id: "ats", icon: FaGaugeHigh, accent: "#7c3aed", badge: "Free", label: "ATS Score",
    title: "Know your score before a recruiter does",
    text: "Compare your resume with any job description and see what is missing.",
    points: ["3 free checks a day, 20 on Pro", "Score with a section-by-section breakdown", "Missing keywords from the job post", "Your saved resume is filled in for you", "One click to fix it for that job"],
    cta: "Check my score", to: "/app/ats-score", Demo: ScoreDemo
  },
  {
    id: "tailor", icon: FaWandMagicSparkles, accent: "#0891b2", badge: "Pro", label: "Tailor & AI suggestions",
    title: "Shape your resume around each job",
    text: "Get suggested summary, bullet and keyword changes, then keep only what is true for you.",
    points: ["A new copy per job, original untouched", "Opens straight in the builder", "Enhance with AI inside the editor", "Ready-made phrases while you type"],
    cta: "Tailor my resume", to: "/app/tailor-resume", Demo: TailorDemo
  },
  {
    id: "jobs", icon: FaBriefcase, accent: "#059669", badge: "Free", label: "Job Search",
    title: "Find roles and see how well you fit",
    text: "Search job platforms from one screen and act on a result without copy-pasting.",
    points: ["1 new search a day free, 10 on Pro", "Search by role, location and date posted", "Check match against your resume", "Tailor or write a cover letter from the card", "Export results as CSV"],
    cta: "Search jobs", to: "/app/job-search", Demo: JobsDemo
  },
  {
    id: "apply", icon: FaEnvelopeOpenText, accent: "#db2777", badge: "Pro", label: "Cover Letter & Apply",
    title: "Check everything on one screen, then apply",
    text: "Resume preview, cover letter and job link together. You submit on the job site yourself.",
    points: ["Cover letter draft you can edit", "Download resume and letter as PDF", "Nothing is sent without you", "Save for later or mark as applied"],
    cta: "Write a cover letter", to: "/app/cover-letter", Demo: ApplyDemo
  },
  {
    id: "tracker", icon: FaClipboardCheck, accent: "#d97706", badge: "Pro", label: "Application Tracker",
    title: "Never lose track of an application",
    text: "Every role, status and document in one place instead of a spreadsheet.",
    points: ["Saved, applied, interview, offer and more", "Add applications you sent elsewhere", "Notes for interviews and follow-ups", "See which resume and letter you used"],
    cta: "Open my tracker", to: "/app/applications", Demo: TrackerDemo
  }
];

const EXTRAS = [
  { icon: FaCloudArrowUp, title: "Upload your old resume", text: "Import a PDF or Word file and keep editing." },
  { icon: FaFolderOpen, title: "My Resumes", text: "Keep several versions and choose a primary one." },
  { icon: FaFilePdf, title: "ATS-readable PDFs", text: "Downloads carry real text that can be searched." },
  { icon: FaCompress, title: "One page, tidy", text: "Spacing tightens step by step when content is just over." },
  { icon: FaMobileScreen, title: "Phone and dark mode", text: "Use your workspace wherever you are." },
  { icon: FaKey, title: "Account recovery", text: "Reset a forgotten password with a one-time link." },
  { icon: FaPalette, title: "Your style", text: "Change colours and typography without breaking the layout." },
  { icon: FaNewspaper, title: "Career guides", text: "Practical articles on resumes and job search.", to: "/blog" }
];

const FLOW = ["Build", "Score", "Search", "Tailor", "Apply", "Track"];

/* ─── Page ───────────────────────────────────────────────────────────────── */

export default function FeaturesPage() {
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const [flowRef, flowStep] = useLoop(FLOW.length, 1200);
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <MotionConfig reducedMotion="user">
      <div className="h4-page ft-page">
        <Seo title="Features" description="Resume builder, ATS score, tailoring, job search, cover letters and application tracking in ShortlistSetu." />
        <motion.div className="ft-progress" style={{ scaleX: progress }} aria-hidden="true" />

        <section className="ft-hero">
          <div className="h4-hero-bg" aria-hidden="true">
            <motion.div className="h4-orb h4-orb-blue" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 9, repeat: Infinity }} />
            <div className="h4-orb h4-orb-violet" />
            <div className="h4-dot-grid" />
          </div>
          <div className="h4-shell ft-hero-inner">
            <Reveal><span className="h4-sec-label">Features</span></Reveal>
            <Reveal delay={0.08}>
              <h1>Everything between a blank page and <span className="h4-gradient-text">your next interview</span></h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p>Build your resume, check it against real jobs, tailor it, apply with confidence and keep track of it all.</p>
            </Reveal>
            <Reveal delay={0.24} className="ft-hero-btns">
              <button type="button" className="h4-btn-primary h4-btn-glow" onClick={() => navigate("/builder")}>Build Resume Free <FaArrowRight /></button>
              <button type="button" className="h4-btn-ghost" onClick={() => jump("builder")}>Explore features</button>
            </Reveal>
            <div ref={flowRef} className="ft-flow">
              {FLOW.map((name, index) => (
                <motion.button
                  key={name}
                  type="button"
                  className={`ft-flow-step${index <= flowStep ? " is-on" : ""}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: index === flowStep ? -4 : 0 }}
                  transition={{ delay: index === flowStep ? 0 : 0.05 * index }}
                  onClick={() => jump(FEATURES[index].id)}
                >
                  <small>0{index + 1}</small> {name}
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {FEATURES.map((feature, index) => {
          const { Demo, icon: Icon } = feature;
          const flip = index % 2 === 1;
          return (
            <section key={feature.id} id={feature.id} className={`h4-section ft-row-section${flip ? " is-tinted" : ""}`} style={{ "--ft": feature.accent }}>
              <div className={`h4-shell ft-row${flip ? " is-flipped" : ""}`}>
                <Reveal className="ft-copy" x={flip ? 36 : -36} y={0}>
                  <div className="ft-kicker">
                    <span className="ft-icon"><Icon /></span>
                    <span className="h4-sec-label">{feature.label}</span>
                    <span className={`ft-badge${feature.badge === "Pro" ? " is-pro" : ""}`}>{feature.badge}</span>
                  </div>
                  <h2>{feature.title}</h2>
                  <p>{feature.text}</p>
                  <ul>
                    {feature.points.map((point, i) => (
                      <motion.li key={point} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.09 }}>
                        <span><FaCheck /></span> {point}
                      </motion.li>
                    ))}
                  </ul>
                  <button type="button" className="h4-btn-primary" onClick={() => navigate(feature.to)}>{feature.cta} <FaArrowRight /></button>
                </Reveal>
                <Reveal className="ft-visual" x={flip ? -36 : 36} y={0} delay={0.1}>
                  <Demo />
                </Reveal>
              </div>
            </section>
          );
        })}

        <section className="h4-section">
          <div className="h4-shell">
            <Reveal className="h4-sec-hd h4-sec-hd-center">
              <span className="h4-sec-label">And more</span>
              <h2>The details that save you time</h2>
            </Reveal>
            <div className="ft-grid">
              {EXTRAS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delay={(index % 4) * 0.08}>
                    <motion.article className="ft-card" whileHover={{ y: -8 }} onClick={item.to ? () => navigate(item.to) : undefined} style={item.to ? { cursor: "pointer" } : undefined}>
                      <span className="ft-icon"><Icon /></span>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </motion.article>
                  </Reveal>
                );
              })}
            </div>
            <p className="ft-small">Demo panels show sample data. Pro features need a Pro plan, and AI rewriting needs the AI service to be switched on.</p>
          </div>
        </section>

        <section className="h4-section h4-cta-section">
          <div className="h4-shell">
            <Reveal>
              <div className="h4-cta-panel">
                <div className="h4-cta-orb h4-cta-orb-1" aria-hidden="true" />
                <div className="h4-cta-orb h4-cta-orb-2" aria-hidden="true" />
                <div className="h4-cta-body">
                  <h2>Start with your resume. Everything else follows.</h2>
                  <p>Create it free, then use the tools that move you closer to an offer.</p>
                  <div className="h4-cta-actions">
                    <button type="button" className="h4-cta-btn-primary" onClick={() => navigate("/signup")}>Create Free Account <FaArrowRight /></button>
                    <button type="button" className="h4-cta-btn-outline" onClick={() => navigate("/pricing")}>See Pricing</button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
