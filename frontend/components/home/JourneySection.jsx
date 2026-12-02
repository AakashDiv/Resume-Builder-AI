import { Fragment, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnimatePresence, animate, motion,
  useAnimationFrame, useInView, useMotionValue, useReducedMotion,
} from "framer-motion";
import {
  FaArrowRight, FaBell, FaCheck, FaEnvelope, FaFileLines, FaGlobe,
} from "react-icons/fa6";
import "./JourneySection.css";

const STAGE_MS = 7000;
const EASE = [0.22, 1, 0.36, 1];

/* All companies, roles and numbers below are illustrative demo data. */
const SCAN_LINES = [
  { time: "11:44:35", text: "scanning linkedin · frontend roles", result: "+3 new" },
  { time: "11:44:36", text: "scanning naukri · react developer", result: "0 new" },
  { time: "11:44:36", text: "scanning indeed · ui engineer", result: "+1 new" },
  { time: "11:44:37", text: "scanning glassdoor · web developer", result: "0 new" },
];

const MATCHES = [
  { role: "Senior Frontend Engineer", company: "Northwind Labs", score: 92, good: true },
  { role: "React Developer (Intern)", company: "Acme HR", score: 31 },
  { role: "Lead .NET Engineer", company: "Nimbus", score: 18 },
  { role: "Java Backend, on-site Pune", company: "Zypher", score: 24 },
];

const ALERTS = [
  { icon: FaEnvelope, title: "Email", text: "1 new match · Senior Frontend Engineer" },
  { icon: FaGlobe, title: "Dashboard", text: "1 new match in your feed" },
  { icon: FaBell, title: "Alert", text: "A high-match role just appeared" },
];

const KEYWORDS = ["React", "TypeScript", "Design systems", "Web performance", "Testing", "GraphQL"];

const FORM_FIELDS = [
  { label: "Full name", value: "Aarav Sharma" },
  { label: "Resume", value: "Aarav_Frontend_Northwind.pdf" },
  { label: "Cover letter", value: "Drafted for this role" },
  { label: "Why this company?", value: "I enjoy building fast, accessible interfaces…" },
];

const PIPELINE = ["Applied", "Viewed", "Interview", "Offer"];

/* ─── Small helpers ──────────────────────────────────────────────────────── */

function Rise({ children, delay = 0, className = "", ...rest }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

function Ticker({ from = 0, to, delay = 0, suffix = "" }) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : from);
  useEffect(() => {
    if (reduce) return undefined;
    const controls = animate(from, to, {
      duration: 1.3,
      delay,
      ease: "easeOut",
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [from, to, delay, reduce]);
  return <>{value.toLocaleString()}{suffix}</>;
}

function Track({ label, note, position, delay, accent }) {
  const reduce = useReducedMotion();
  return (
    <div className="h4j-track">
      <div className="h4j-track-top"><span>{label}</span><span>{note}</span></div>
      <div className="h4j-track-line">
        <motion.span
          className={`h4j-track-dot${accent ? " is-accent" : ""}`}
          initial={reduce ? false : { left: "0%" }}
          animate={{ left: position }}
          transition={{ duration: 1.6, delay, ease: EASE }}
        />
      </div>
    </div>
  );
}

function SideCard({ kicker, title, children, delay }) {
  return (
    <Rise className="h4j-side" delay={delay}>
      <span className="h4j-kicker">{kicker}</span>
      <h4>{title}</h4>
      <div className="h4j-side-body">{children}</div>
    </Rise>
  );
}

/* ─── Stage 1: Find ──────────────────────────────────────────────────────── */

function FindStage() {
  return (
    <>
      <div className="h4j-main">
        <span className="h4j-kicker">01 · Find → Head start</span>
        <h3>The role finds you. You apply early.</h3>
        <div className="h4j-console">
          {SCAN_LINES.map((line, i) => (
            <Rise key={line.text} className="h4j-log" delay={0.2 + i * 0.35}>
              <span>[{line.time}]</span>
              <span className="h4j-log-text">{line.text}</span>
              <span>{line.result}</span>
            </Rise>
          ))}
          <Rise className="h4j-log is-hit" delay={1.7}>
            <span>[11:44:38]</span>
            <span className="h4j-log-text"><i className="h4j-pulse" />Senior Frontend Engineer</span>
            <b>MATCH 92%</b>
          </Rise>
          <Track label="With alerts" note="spotted early" position="3%" delay={2} accent />
          <Track label="Checking by hand" note="spotted late" position="97%" delay={2} />
          <div className="h4j-stats">
            <div>
              <span>Applicants ahead · early</span>
              <strong className="is-accent">#<Ticker from={40} to={7} delay={2.1} /></strong>
            </div>
            <div>
              <span>Applicants ahead · late</span>
              <strong>#<Ticker from={40} to={1231} delay={2.1} /></strong>
            </div>
          </div>
        </div>
      </div>
      <div className="h4j-aside">
        <SideCard kicker="02 · Quality" title="Matched to your resume" delay={0.15}>
          {MATCHES.map((m, i) => (
            <Rise key={m.role} className={`h4j-row${m.good ? " is-good" : " is-out"}`} delay={0.4 + i * 0.18}>
              <div><b>{m.role}</b><small>{m.company}</small></div>
              <em>{m.score}%</em>
            </Rise>
          ))}
        </SideCard>
        <SideCard kicker="03 · Reach" title="Know when something fits" delay={0.25}>
          {ALERTS.map(({ icon: Icon, title, text }, i) => (
            <Rise key={title} className="h4j-row" delay={1.9 + i * 0.35}>
              <span className="h4j-ico"><Icon /></span>
              <div><b>{title}</b><small>{text}</small></div>
            </Rise>
          ))}
        </SideCard>
      </div>
    </>
  );
}

/* ─── Stage 2: Prep ──────────────────────────────────────────────────────── */

function PrepStage() {
  return (
    <>
      <div className="h4j-main">
        <span className="h4j-kicker">01 · Prep → Tailored</span>
        <h3>Your resume, rewritten for this role.</h3>
        <div className="h4j-console">
          <Rise className="h4j-diff is-old" delay={0.3}>− Worked on the website and fixed bugs.</Rise>
          <Rise className="h4j-diff is-new" delay={1}>+ Rebuilt the checkout flow in React and cut page load time by 38%.</Rise>
          <Rise className="h4j-diff is-old" delay={1.7}>− Helped the team with UI tasks.</Rise>
          <Rise className="h4j-diff is-new" delay={2.4}>+ Shipped a shared component library used across 4 product teams.</Rise>
          <div className="h4j-stats">
            <div><span>ATS score before</span><strong>48%</strong></div>
            <div><span>ATS score after</span><strong className="is-accent"><Ticker from={48} to={94} delay={2.4} suffix="%" /></strong></div>
          </div>
        </div>
      </div>
      <div className="h4j-aside">
        <SideCard kicker="02 · Keywords" title="Gaps found in the job post" delay={0.15}>
          <div className="h4j-chips">
            {KEYWORDS.map((word, i) => (
              <Rise key={word} className="h4j-chip" delay={0.6 + i * 0.3}><FaCheck /> {word}</Rise>
            ))}
          </div>
        </SideCard>
        <SideCard kicker="03 · Cover letter" title="A draft you can edit" delay={0.25}>
          {[100, 92, 96, 64].map((width, i) => (
            <motion.span
              key={width}
              className="h4j-textline"
              initial={{ width: 0 }}
              animate={{ width: `${width}%` }}
              transition={{ duration: 0.7, delay: 1.2 + i * 0.5, ease: EASE }}
            />
          ))}
        </SideCard>
      </div>
    </>
  );
}

/* ─── Stage 3: Apply ─────────────────────────────────────────────────────── */

function ApplyStage() {
  return (
    <>
      <div className="h4j-main">
        <span className="h4j-kicker">01 · Apply → Ready to send</span>
        <h3>Everything ready. You review, then apply.</h3>
        <div className="h4j-console">
          {FORM_FIELDS.map((field, i) => (
            <Rise key={field.label} className="h4j-field" delay={0.3 + i * 0.55}>
              <span>{field.label}</span>
              <div>
                <p>{field.value}</p>
                <motion.i
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.7 + i * 0.55 }}
                >
                  <FaCheck />
                </motion.i>
              </div>
            </Rise>
          ))}
          <Rise className="h4j-send" delay={2.8}>Review and apply <FaArrowRight /></Rise>
        </div>
      </div>
      <div className="h4j-aside">
        <SideCard kicker="02 · Documents" title="Matched set for each job" delay={0.15}>
          {["Tailored resume", "Cover letter", "Short answers"].map((doc, i) => (
            <Rise key={doc} className="h4j-row" delay={0.6 + i * 0.4}>
              <span className="h4j-ico"><FaFileLines /></span>
              <div><b>{doc}</b><small>Northwind Labs</small></div>
            </Rise>
          ))}
        </SideCard>
        <SideCard kicker="03 · Control" title="Nothing goes out unseen" delay={0.25}>
          {["Edit any line", "Export a clean PDF", "Apply when you are happy"].map((item, i) => (
            <Rise key={item} className="h4j-row" delay={1.9 + i * 0.35}>
              <span className="h4j-ico"><FaCheck /></span>
              <div><b>{item}</b></div>
            </Rise>
          ))}
        </SideCard>
      </div>
    </>
  );
}

/* ─── Stage 4: Track ─────────────────────────────────────────────────────── */

function TrackStage() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? 2 : 0);

  useEffect(() => {
    if (reduce) return undefined;
    const timers = [setTimeout(() => setStep(1), 1400), setTimeout(() => setStep(2), 3200)];
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  return (
    <>
      <div className="h4j-main">
        <span className="h4j-kicker">01 · Track → Pipeline</span>
        <h3>Every application, one clear board.</h3>
        <div className="h4j-console">
          <div className="h4j-board">
            {PIPELINE.map((column, i) => (
              <div key={column} className={`h4j-col${i === step ? " is-on" : ""}`}>
                <span>{column}</span>
                {i === step && (
                  <motion.div layoutId="h4j-ticket" className="h4j-ticket" transition={{ duration: 0.6, ease: EASE }}>
                    <b>Northwind Labs</b>
                    <small>Frontend Engineer</small>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
          <div className="h4j-stats">
            <div><span>Applications</span><strong><Ticker to={24} delay={0.3} /></strong></div>
            <div><span>Interviews</span><strong className="is-accent"><Ticker to={5} delay={0.5} /></strong></div>
          </div>
        </div>
      </div>
      <div className="h4j-aside">
        <SideCard kicker="02 · Updates" title="Status at a glance" delay={0.15}>
          {[["Applied", "Northwind Labs"], ["Viewed", "Resume opened"], ["Interview", "Thursday, 3:00 pm"]].map(([title, text], i) => (
            <motion.div
              key={title}
              className="h4j-row"
              initial={false}
              animate={{ opacity: step >= i ? 1 : 0.25 }}
            >
              <span className="h4j-ico"><FaCheck /></span>
              <div><b>{title}</b><small>{text}</small></div>
            </motion.div>
          ))}
        </SideCard>
        <SideCard kicker="03 · Follow-up" title="Know your next move" delay={0.25}>
          {["Send a thank-you note", "Follow up in 5 days"].map((item, i) => (
            <Rise key={item} className="h4j-row" delay={3.4 + i * 0.4}>
              <span className="h4j-ico"><FaBell /></span>
              <div><b>{item}</b></div>
            </Rise>
          ))}
        </SideCard>
      </div>
    </>
  );
}

const STAGES = [
  { id: "find", label: "Find", route: "/app/job-search", cta: "Search jobs", Panel: FindStage,
    desc: "Search roles from major job platforms in one place and see which ones actually fit your resume." },
  { id: "prep", label: "Prep", route: "/app/tailor-resume", cta: "Tailor my resume", Panel: PrepStage,
    desc: "Paste a job description, close the keyword gaps and turn weak bullets into clear results." },
  { id: "apply", label: "Apply", route: "/app/cover-letter", cta: "Write a cover letter", Panel: ApplyStage,
    desc: "Get your resume and cover letter ready for each role, check them, and send with confidence." },
  { id: "track", label: "Track", route: "/app/applications", cta: "Open my tracker", Panel: TrackStage,
    desc: "Keep every application, interview and follow-up together instead of in a spreadsheet." },
];

/* ─── Section ────────────────────────────────────────────────────────────── */

export default function JourneySection() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.25 });
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const progress = useMotionValue(0);
  const stage = STAGES[active];
  const { Panel } = stage;

  const select = (index) => {
    progress.set(0);
    setActive(index);
  };

  /* Auto-advance: runs only while visible and not hovered */
  useAnimationFrame((_, delta) => {
    if (reduce || hovered || !inView) return;
    const next = progress.get() + Math.min(delta, 64) / STAGE_MS;
    if (next >= 1) select((active + 1) % STAGES.length);
    else progress.set(next);
  });

  return (
    <section ref={ref} className="h4-section h4j-section" aria-labelledby="h4j-title">
      <div className="h4-shell">
        <div className="h4-sec-hd h4-sec-hd-center">
          <span className="h4-sec-label">Your job search, end to end</span>
          <h2 id="h4j-title">Find. Prep. Apply. Track.</h2>
        </div>

        <div className="h4j-stepper" role="tablist" aria-label="Job search stages">
          {STAGES.map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 && (
                <span className="h4j-link" aria-hidden="true">
                  {i <= active && <span className="h4j-link-fill" />}
                  {i === active + 1 && <motion.span className="h4j-link-fill" style={{ scaleX: progress }} />}
                </span>
              )}
              <button
                type="button"
                role="tab"
                id={`h4j-tab-${s.id}`}
                aria-selected={i === active}
                aria-controls="h4j-panel"
                className={`h4j-tab${i === active ? " is-active" : ""}`}
                onClick={() => select(i)}
              >
                <small>0{i + 1}</small> {s.label}
              </button>
            </Fragment>
          ))}
        </div>

        <p className="h4j-desc">{stage.desc}</p>

        <div
          id="h4j-panel"
          role="tabpanel"
          aria-labelledby={`h4j-tab-${stage.id}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={stage.id}
              className="h4j-grid"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <Panel />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="h4j-foot">
          <button type="button" className="h4-btn-primary" onClick={() => navigate(stage.route)}>
            {stage.cta} <FaArrowRight />
          </button>
          <small>Demo screens use sample data.</small>
        </div>
      </div>
    </section>
  );
}
