import { useEffect, useMemo, useRef, useState } from "react";
import { exportResumePdf } from "../utils/resumeExport.js";
import { readPendingApply } from "../services/pendingApply.js";
import SavedResumesModal from "../components/SavedResumesModal.jsx";
import { isAuthenticated } from "../services/authStorage.js";
import { clearPendingDesign, readPendingDesign, saveCurrentResume } from "../services/savedResumeApi.js";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  FaBars,
  FaBriefcase,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
  FaCircle,
  FaCircleCheck,
  FaCirclePlus,
  FaDownload,
  FaEnvelope,
  FaEye,
  FaFileLines,
  FaFlagCheckered,
  FaGraduationCap,
  FaLightbulb,
  FaMagnifyingGlassMinus,
  FaMagnifyingGlassPlus,
  FaPenToSquare,
  FaPrint,
  FaXmark,
  FaUser
} from "react-icons/fa6";
import TemplateThumbnail from "../components/TemplateThumbnail.jsx";
import DesignableResumePreview from "../components/ResumePdf/common/DesignableResumePreview.jsx";
import ResumeUploadModal from "../components/ResumeUploadModal.jsx";
import { getTemplateById, resumeTemplates } from "../data/resumeTemplates.js";
import { useResumeBuilder } from "../context/ResumeBuilderContext.jsx";
import {
  buildProfessionalQualityReport,
  estimateResumePageCount,
  normalizeResumeForPdf
} from "../utils/resumePdfQuality.js";
import { fetchResumeSuggestions } from "../services/resumeApi.js";

const steps = [
  { key: "header", label: "Header", icon: FaUser },
  { key: "experience", label: "Experience", icon: FaBriefcase },
  { key: "education", label: "Education", icon: FaGraduationCap },
  { key: "skills", label: "Skills", icon: FaLightbulb },
  { key: "summary", label: "Summary", icon: FaFileLines },
  { key: "additional", label: "Additional Details", icon: FaCirclePlus },
  { key: "finalize", label: "Finalize", icon: FaFlagCheckered }
];
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const A4_WIDTH_MM = "210mm";
const A4_HEIGHT_MM = "297mm";
const EXPERIENCE_PHRASE_LIBRARY = [
  { tags: ["front end developer", "frontend", "react"], text: "Developed responsive web applications using HTML, CSS, and JavaScript frameworks." },
  { tags: ["front end developer", "frontend", "ui"], text: "Collaborated with designers to implement user-friendly interfaces and improve usability." },
  { tags: ["front end developer", "frontend", "performance"], text: "Optimized page load performance and reduced bundle size by refactoring legacy components." },
  { tags: ["front end developer", "frontend", "api"], text: "Integrated REST APIs and handled asynchronous state updates for dynamic user workflows." },
  { tags: ["backend developer", "node", "api"], text: "Built and maintained scalable API endpoints with proper validation, logging, and error handling." },
  { tags: ["backend developer", "database"], text: "Designed database schemas and improved query performance through indexing and optimization." },
  { tags: ["full stack developer", "fullstack"], text: "Delivered end-to-end features across frontend, backend, and database layers in agile sprints." },
  { tags: ["software engineer", "testing"], text: "Wrote unit and integration tests to improve release confidence and reduce regressions." },
  { tags: ["software engineer", "collaboration"], text: "Partnered with cross-functional teams to translate business needs into technical solutions." },
  { tags: ["devops", "deployment"], text: "Automated CI/CD pipelines and standardized deployment steps to reduce release time." },
  { tags: ["data analyst", "sql"], text: "Analyzed large datasets using SQL and BI tools to generate actionable business insights." },
  { tags: ["project manager", "stakeholder"], text: "Coordinated stakeholders, tracked milestones, and ensured on-time delivery of project goals." },
  { tags: ["general"], text: "Led process improvements that increased team productivity and reduced turnaround times." },
  { tags: ["general"], text: "Documented key workflows and created SOPs to improve onboarding and knowledge transfer." },
  { tags: ["general"], text: "Mentored junior team members and provided regular code and process feedback." }
];
const EDUCATION_DETAIL_LIBRARY = [
  "Relevant coursework: Data Structures, Operating Systems, DBMS, Computer Networks.",
  "Completed capstone project focused on scalable web application architecture.",
  "Graduated with distinction and maintained strong academic performance throughout program.",
  "Participated in technical workshops, hackathons, and peer-learning sessions.",
  "Led student team projects and presented outcomes to faculty and peers.",
  "Completed online certifications in cloud fundamentals and modern web development.",
  "Published dissertation on applied machine learning for business use cases.",
  "Served as class representative and coordinated academic events and activities.",
  "Conducted research and documented findings with structured methodology.",
  "Received merit scholarship for academic excellence."
];
const SKILL_LIBRARY = [
  "Code reviews",
  "JavaScript frameworks",
  "Problem solving",
  "Effective communication",
  "Integration testing",
  "Web development",
  "User interface design",
  "Responsive design",
  "Team collaboration",
  "Attention to detail",
  "API integration",
  "Version control (Git)",
  "Debugging",
  "Performance optimization",
  "Stakeholder communication"
];
const SUMMARY_LIBRARY = [
  {
    title: "Technical Skills & Collaboration",
    text:
      "Proficient Front End Developer with expertise in code reviews and JavaScript frameworks. Committed to enhancing user experiences through effective communication and team collaboration."
  },
  {
    title: "Problem Solving & Usability",
    text:
      "Detail-oriented Front End Developer skilled in conducting integration testing and developing responsive web applications. Collaborated with designers to create user-friendly interfaces that significantly improve usability and overall user satisfaction."
  },
  {
    title: "Full Stack Delivery",
    text:
      "Results-driven developer with experience building end-to-end product features across frontend and backend systems. Focused on performance, maintainability, and delivering measurable business impact."
  },
  {
    title: "Operations & Leadership",
    text:
      "Organized professional with a strong track record in process improvements, stakeholder coordination, and mentoring team members to deliver high-quality outcomes on schedule."
  }
];
const FONT_STYLE_OPTIONS = [
  { label: "Template default", value: "default" },
  { label: "Inter", value: "inter" },
  { label: "Roboto", value: "roboto" },
  { label: "Lato", value: "lato" },
  { label: "Poppins", value: "poppins" },
  { label: "Merriweather", value: "merriweather" }
];
const DEGREE_OPTIONS = [
  "High School Diploma",
  "Associate Degree",
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate (PhD)",
  "MBA",
  "Diploma",
  "Certification"
];
const MONTH_OPTIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HEADER_COLOR_PRESETS = ["#1e2d3d", "#3a6186", "#4a8fa8", "#0f766e", "#b45309", "#7c3aed"];
const BACKGROUND_COLOR_PRESETS = ["#0f172a", "#1e2d3d", "#f4f6f8", "#f5f1eb", "#ffffff", "#e2ebf0"];
const TEXT_COLOR_PRESETS = ["#0f172a", "#1e2d3d", "#2d3748", "#475569", "#6b7a8d", "#ffffff"];
const DEMO_RESUME_DATA = {
  header: {
    fullName: "Aakash Ralhan",
    email: "aakash.ralhan@example.com",
    phone: "+91 98765 43210",
    location: "New Delhi, India",
    headline: "MERN Stack Developer | React, Node.js, MongoDB",
    photo: ""
  },
  summary: {
    text:
      "MERN Stack Developer with hands-on experience building responsive web apps, REST APIs, resume automation tools, job matching workflows, and admin dashboards. Strong in React, Node.js, Express, MongoDB, TailwindCSS, authentication, API integration, debugging, and performance-focused development."
  },
  experience: [
    {
      jobTitle: "Full Stack Developer",
      employer: "Javin Global",
      city: "New Delhi",
      country: "India",
      startDate: "May 2025",
      endDate: "Present",
      currentlyWorking: true,
      bullets:
        "Built full-stack features using React, Node.js, Express, and MongoDB for candidate profiles, resume workflows, job search, and dashboard experiences.\nCreated secure REST APIs with JWT authentication, validation, centralized error handling, and reusable service layers.\nImproved dashboard responsiveness and reduced repeated UI defects by standardizing TailwindCSS components and form states.\nIntegrated job APIs, queue processing, and automation services to support resume-job matching and application tracking workflows."
    },
    {
      jobTitle: "Frontend Developer",
      employer: "Freelance & Personal Projects",
      city: "Remote",
      country: "India",
      startDate: "Jan 2023",
      endDate: "Apr 2025",
      currentlyWorking: false,
      bullets:
        "Delivered responsive websites and React interfaces for portfolio, dashboard, and business use cases with mobile-first layouts.\nConverted design references into reusable components with consistent spacing, typography, alignment, and cross-browser behavior.\nImproved web performance through image optimization, cleaner component structure, lazy loading, and reduced layout shifts."
    }
  ],
  education: [
    {
      degree: "Bachelor's Degree",
      institution: "National Institute of Information Technology",
      fieldOfStudy: "Computer Science",
      city: "Shimla",
      country: "India",
      startDate: "2018",
      endDate: "2022",
      currentlyStudying: false,
      details:
        "Relevant coursework: Data Structures, DBMS, Operating Systems, Computer Networks, Web Development.\nCompleted academic projects involving database modeling, API development, and responsive frontend implementation."
    },
    {
      degree: "Diploma",
      institution: "SD Senior Secondary School",
      fieldOfStudy: "Non Medical",
      city: "Shimla",
      country: "India",
      startDate: "2016",
      endDate: "2018",
      currentlyStudying: false,
      details: "Built strong fundamentals in mathematics, analytical thinking, and computer science basics."
    }
  ],
  skills: {
    primarySkills:
      "React, JavaScript, Node.js, Express.js, MongoDB, REST APIs, TailwindCSS, HTML5, CSS3, Git, JWT Authentication, API Integration, Redis, Puppeteer, Debugging, Performance Optimization"
  },
  additional: {
    linkedin: "linkedin.com/in/aakash-ralhan",
    portfolio: "github.com/aakash-ralhan",
    certifications: "",
    sections: [
      {
        id: "projects",
        title: "Projects",
        items: [
          "AI Resume & Job Automation Platform | Full Stack | 2026 | Built a React, Node.js, MongoDB, Redis, Puppeteer, and OpenAI-ready platform for resume building, job scraping, match scoring, scheduled automation, and email notifications.",
          "Professional Resume Rendering Engine | Frontend | 2026 | Created a shared A4 resume renderer for live preview, print, and PDF export with reusable sections, typography tokens, themes, and page-safe rendering.",
          "Job Scraper & Matching Pipeline | Backend | 2026 | Integrated JSearch API, Python scraper fallback, embedding cache, deduplication, semantic scoring, and premium auto-apply queue workflows."
        ]
      },
      {
        id: "certifications_licenses",
        title: "Certifications & Licenses",
        items: ["Full Stack Web Development Certification", "MongoDB Basics Certification"]
      },
      {
        id: "languages",
        title: "Languages",
        items: ["English", "Hindi"]
      }
    ]
  }
};

function getTemplateColorPresets(template) {
  const templateId = String(template?.id || "");
  if (templateId === "simple-professional") {
    return {
      accent: ["#2563a8", "#1a4f8a", "#3b82f6", "#0f766e", "#7c3aed", "#b45309"],
      background: ["#ffffff", "#f4f1ec", "#f0ece4", "#eef3fa", "#fafafa", "#e8e4dc"],
      text: ["#1a1a1a", "#3d3d3d", "#6b6b6b", "#374151", "#111827", "#ffffff"]
    };
  }
  if (templateId === "modern-isabel") {
    return {
      accent: ["#e8a820", "#f0b833", "#d49a1b", "#242424", "#2e2e2e", "#666666"],
      background: ["#2e2e2e", "#242424", "#ffffff", "#f7f7f5", "#e0ddd8", "#d6d3cc"],
      text: ["#2d2d2d", "#666666", "#242424", "#ffffff", "#e8a820", "#f0b833"]
    };
  }
  if (templateId === "professional-cv") {
    return {
      accent: ["#2d2d2d", "#1a1a1a", "#2e4057", "#1e3a5f", "#3d2b56", "#1a3a2a"],
      background: ["#2d2d2d", "#1a1a1a", "#2e4057", "#1e3a5f", "#3d2b56", "#374151"],
      text: ["#111827", "#1a1a1a", "#374151", "#4b5563", "#ffffff", "#f9fafb"]
    };
  }
  if (templateId === "creative-1") {
    return {
      accent: ["#626465", "#555759", "#6f7173", "#ff9f18", "#3f3f46", "#111827"],
      background: ["#626465", "#555759", "#6f7173", "#ffffff", "#fbfbfa", "#f4f4f2"],
      text: ["#66676a", "#555759", "#3f3f46", "#ffffff", "#ff9f18", "#111827"]
    };
  }
  if (templateId === "creative-2") {
    return {
      accent: ["#444a4d", "#3f4548", "#4a4f52", "#c9c9c9", "#ffffff", "#111827"],
      background: ["#444a4d", "#f4f4f4", "#ffffff", "#fbfbfb", "#e5e7eb", "#f9fafb"],
      text: ["#4a4f52", "#111827", "#444a4d", "#ffffff", "#6b7280", "#000000"]
    };
  }
  if (templateId === "modern-professional-1") {
    return {
      accent: ["#303b4d", "#1f3449", "#263345", "#435166", "#607084", "#111827"],
      background: ["#303b4d", "#e2e2e2", "#ffffff", "#f4f5f7", "#edf0f3", "#f9fafb"],
      text: ["#313b4b", "#1f2937", "#4b5563", "#607084", "#ffffff", "#111827"]
    };
  }
  if (templateId === "modern-professional-2") {
    return {
      accent: ["#173b5a", "#2f4359", "#4c91c9", "#255f93", "#1f2937", "#111827"],
      background: ["#ffffff", "#f8fafc", "#f1f5f9", "#173b5a", "#2f4359", "#4c91c9"],
      text: ["#20272b", "#555555", "#173b5a", "#2f4359", "#ffffff", "#111827"]
    };
  }
  if (templateId === "modern-professional-3") {
    return {
      accent: ["#333c4c", "#273140", "#3f4858", "#5b6473", "#111827", "#000000"],
      background: ["#e4ebf3", "#dbe4ee", "#ffffff", "#f8fafc", "#333c4c", "#273140"],
      text: ["#333c4c", "#737373", "#4b5563", "#111827", "#ffffff", "#000000"]
    };
  }
  if (templateId === "modern-professional-4") {
    return {
      accent: ["#173d5a", "#12334c", "#1f4b6d", "#2f4359", "#111827", "#000000"],
      background: ["#173d5a", "#12334c", "#1f4b6d", "#ffffff", "#f8fafc", "#f1f5f9"],
      text: ["#183c58", "#555555", "#173d5a", "#374151", "#ffffff", "#111827"]
    };
  }
  if (templateId === "black-white-minimalist") {
    return {
      accent: ["#323b4c", "#111111", "#2b3443", "#3f4654", "#1f2937", "#475569"],
      background: ["#323b4c", "#111111", "#2b3443", "#3f4654", "#1f2937", "#475569"],
      text: ["#323846", "#111827", "#333333", "#4b5563", "#ffffff", "#f9fafb"]
    };
  }
  if (templateId === "white-black-modern-minimalist") {
    return {
      accent: ["#272929", "#111111", "#2f3437", "#3d3d3d", "#1f2937", "#475569"],
      background: ["#272929", "#111111", "#2f3437", "#3d3d3d", "#1f2937", "#475569"],
      text: ["#3d3d3d", "#272727", "#737373", "#111827", "#ffffff", "#f9fafb"]
    };
  }
  if (templateId === "ats-friendly-resume-1") {
    return {
      accent: ["#2e3d50", "#111827", "#1f2937", "#334155", "#475569", "#000000"],
      background: ["#ffffff", "#f8fafc", "#f5f7fb", "#eef2f7", "#e2e8f0", "#f9fafb"],
      text: ["#2e3d50", "#111827", "#1f2937", "#334155", "#475569", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-2") {
    return {
      accent: ["#000000", "#111827", "#1f2937", "#334155", "#475569", "#0000ff"],
      background: ["#ffffff", "#f8fafc", "#f5f7fb", "#eef2f7", "#e2e8f0", "#f9fafb"],
      text: ["#000000", "#111827", "#1f2937", "#334155", "#475569", "#0000ff"]
    };
  }
  if (templateId === "ats-friendly-resume-3") {
    return {
      accent: ["#8055a2", "#6f4592", "#8b5fb0", "#5b3a78", "#334155", "#111827"],
      background: ["#ffffff", "#f8fafc", "#f5f7fb", "#faf7fd", "#eef2f7", "#f9fafb"],
      text: ["#1e1e1e", "#111827", "#334155", "#475569", "#8055a2", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-4") {
    return {
      accent: ["#1674ea", "#0f63d6", "#2563eb", "#1d4ed8", "#111827", "#000000"],
      background: ["#ffffff", "#f8fafc", "#f5f7fb", "#eef2f7", "#e2e8f0", "#f9fafb"],
      text: ["#1f2430", "#111827", "#374151", "#4b5563", "#1674ea", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-5") {
    return {
      accent: ["#111111", "#000000", "#2d2d2d", "#4f4f4f", "#334155", "#1f2937"],
      background: ["#ffffff", "#fbfbfb", "#f8fafc", "#f5f5f5", "#eef2f7", "#f9fafb"],
      text: ["#111111", "#000000", "#2d2d2d", "#4f4f4f", "#374151", "#1f2937"]
    };
  }
  if (templateId === "ats-friendly-resume-6") {
    return {
      accent: ["#6366f1", "#4f46e5", "#5b5ff0", "#7c3aed", "#2563eb", "#111827"],
      background: ["#ffffff", "#fbfbff", "#f8fafc", "#f5f7ff", "#eef2ff", "#f9fafb"],
      text: ["#1d1d1f", "#111827", "#3f3f46", "#555555", "#6366f1", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-7") {
    return {
      accent: ["#2562a0", "#0d8bff", "#1d4ed8", "#31343a", "#55575c", "#111827"],
      background: ["#ffffff", "#d9edff", "#eef7ff", "#f8fafc", "#f5f7fb", "#f9fafb"],
      text: ["#31343a", "#111827", "#55575c", "#2562a0", "#0d8bff", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-8") {
    return {
      accent: ["#0f6890", "#0b5fa5", "#1d4ed8", "#000000", "#374151", "#111827"],
      background: ["#ffffff", "#fbfdff", "#f8fafc", "#f5f7fb", "#eef6fb", "#f9fafb"],
      text: ["#000000", "#111827", "#1f2937", "#374151", "#0f6890", "#0b5fa5"]
    };
  }
  if (templateId === "ats-friendly-resume-9") {
    return {
      accent: ["#df3527", "#c93024", "#ef4444", "#3a3a3d", "#5f5f62", "#111827"],
      background: ["#ffffff", "#fbfbfb", "#f8fafc", "#f5f5f5", "#eef2f7", "#f9fafb"],
      text: ["#3a3a3d", "#111827", "#6f6f73", "#5f5f62", "#df3527", "#000000"]
    };
  }
  if (templateId === "ats-friendly-resume-10") {
    return {
      accent: ["#1557e6", "#1d4ed8", "#2563eb", "#0b5fa5", "#171717", "#5d5d5d"],
      background: ["#ffffff", "#fbfdff", "#f8fafc", "#f5f7fb", "#eef6ff", "#f9fafb"],
      text: ["#171717", "#111827", "#5d5d5d", "#374151", "#1557e6", "#000000"]
    };
  }
  return {
    accent: HEADER_COLOR_PRESETS,
    background: BACKGROUND_COLOR_PRESETS,
    text: TEXT_COLOR_PRESETS
  };
}

function supportsHeaderColorPicker(template) {
  const templateId = String(template?.id || "");
  return template?.category === "Modern" || ["modern-edge", "tech-focus", "creative-grid", "simple-professional", "professional-cv", "creative-1", "creative-2", "modern-professional-1", "modern-professional-2", "modern-professional-3", "modern-professional-4", "black-white-minimalist", "white-black-modern-minimalist", "ats-friendly-resume-1", "ats-friendly-resume-2", "ats-friendly-resume-3", "ats-friendly-resume-4", "ats-friendly-resume-5", "ats-friendly-resume-6", "ats-friendly-resume-7", "ats-friendly-resume-8", "ats-friendly-resume-9", "ats-friendly-resume-10"].includes(templateId);
}

function getTemplateColorDefaults(template) {
  const templateId = String(template?.id || "");
  if (templateId === "modern-edge") {
    return {
      accentColor: template?.accent || "#4a8fa8",
      headerBgColor: "#1e2d3d",
      sidebarBgColor: "#f4f6f8",
      mainBgColor: "#ffffff",
      primaryTextColor: "#1e2d3d",
      mutedTextColor: "#6b7a8d",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "tech-focus") {
    return {
      accentColor: template?.accent || "#c9a96e",
      headerBgColor: "#1e2a38",
      sidebarBgColor: "#1e2a38",
      mainBgColor: "#f5f1eb",
      primaryTextColor: "#1e2a38",
      mutedTextColor: "#7a7a7a",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "modern-isabel") {
    return {
      accentColor: template?.accent || "#e8a820",
      headerBgColor: "#2e2e2e",
      sidebarBgColor: "#2e2e2e",
      mainBgColor: "#ffffff",
      primaryTextColor: "#2d2d2d",
      mutedTextColor: "#666666",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "simple-professional") {
    return {
      accentColor: template?.accent || "#2563a8",
      headerBgColor: "#1a1a1a",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#1a1a1a",
      mutedTextColor: "#6b6b6b",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "professional-cv") {
    return {
      accentColor: template?.accent || "#2d2d2d",
      headerBgColor: "#2d2d2d",
      sidebarBgColor: "#2d2d2d",
      mainBgColor: "#ffffff",
      primaryTextColor: "#111827",
      mutedTextColor: "#4b5563",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "creative-1") {
    return {
      accentColor: template?.accent || "#626465",
      headerBgColor: "#626465",
      sidebarBgColor: "#626465",
      mainBgColor: "#fbfbfa",
      primaryTextColor: "#66676a",
      mutedTextColor: "#66676a",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "creative-2") {
    return {
      accentColor: template?.accent || "#444a4d",
      headerBgColor: "#444a4d",
      sidebarBgColor: "#f4f4f4",
      mainBgColor: "#ffffff",
      primaryTextColor: "#4a4f52",
      mutedTextColor: "#6b7280",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "modern-professional-1") {
    return {
      accentColor: template?.accent || "#303b4d",
      headerBgColor: "#303b4d",
      sidebarBgColor: "#e2e2e2",
      mainBgColor: "#ffffff",
      primaryTextColor: "#313b4b",
      mutedTextColor: "#4b5563",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "modern-professional-2") {
    return {
      accentColor: template?.accent || "#173b5a",
      headerBgColor: "#173b5a",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#20272b",
      mutedTextColor: "#555555",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "modern-professional-3") {
    return {
      accentColor: template?.accent || "#333c4c",
      headerBgColor: "#333c4c",
      sidebarBgColor: "#e4ebf3",
      mainBgColor: "#ffffff",
      primaryTextColor: "#333c4c",
      mutedTextColor: "#737373",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "modern-professional-4") {
    return {
      accentColor: template?.accent || "#173d5a",
      headerBgColor: "#173d5a",
      sidebarBgColor: "#173d5a",
      mainBgColor: "#ffffff",
      primaryTextColor: "#183c58",
      mutedTextColor: "#555555",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "black-white-minimalist") {
    return {
      accentColor: template?.accent || "#323b4c",
      headerBgColor: "#323b4c",
      sidebarBgColor: "#323b4c",
      mainBgColor: "#ffffff",
      primaryTextColor: "#323846",
      mutedTextColor: "#747474",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "white-black-modern-minimalist") {
    return {
      accentColor: template?.accent || "#272929",
      headerBgColor: "#272929",
      sidebarBgColor: "#272929",
      mainBgColor: "#ffffff",
      primaryTextColor: "#3d3d3d",
      mutedTextColor: "#737373",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-1") {
    return {
      accentColor: template?.accent || "#2e3d50",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#2e3d50",
      mutedTextColor: "#475569",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-2") {
    return {
      accentColor: template?.accent || "#000000",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#000000",
      mutedTextColor: "#111827",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-3") {
    return {
      accentColor: template?.accent || "#8055a2",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#1e1e1e",
      mutedTextColor: "#334155",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-4") {
    return {
      accentColor: template?.accent || "#1674ea",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#1f2430",
      mutedTextColor: "#4b5563",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-5") {
    return {
      accentColor: template?.accent || "#111111",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#111111",
      mutedTextColor: "#4f4f4f",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-6") {
    return {
      accentColor: template?.accent || "#6366f1",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#1d1d1f",
      mutedTextColor: "#555555",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-7") {
    return {
      accentColor: template?.accent || "#2562a0",
      headerBgColor: "#d9edff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#31343a",
      mutedTextColor: "#55575c",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-8") {
    return {
      accentColor: template?.accent || "#0f6890",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#000000",
      mutedTextColor: "#374151",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-9") {
    return {
      accentColor: template?.accent || "#df3527",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#3a3a3d",
      mutedTextColor: "#6f6f73",
      inverseTextColor: "#ffffff"
    };
  }
  if (templateId === "ats-friendly-resume-10") {
    return {
      accentColor: template?.accent || "#1557e6",
      headerBgColor: "#ffffff",
      sidebarBgColor: "#ffffff",
      mainBgColor: "#ffffff",
      primaryTextColor: "#171717",
      mutedTextColor: "#5d5d5d",
      inverseTextColor: "#ffffff"
    };
  }
  return {
    accentColor: template?.accent || "#2563eb",
    headerBgColor: "#1e2d3d",
    sidebarBgColor: "#f8fafc",
    mainBgColor: "#ffffff",
    primaryTextColor: "#0f172a",
    mutedTextColor: "#64748b",
    inverseTextColor: "#ffffff"
  };
}
const ADDITIONAL_PRESET_SECTIONS = [
  { key: "projects", title: "Projects", defaultItems: ["Project Name | Full Stack | 2026 | Brief description of what you built and the problem it solved."] },
  { key: "languages", title: "Languages", defaultItems: ["English"] },
  { key: "websites_social", title: "Websites & Social Links", defaultItems: ["Portfolio: https://"] },
  { key: "activities", title: "Activities", defaultItems: ["Volunteer / extracurricular activity"] },
  { key: "references", title: "References", defaultItems: ["Available on request"] },
  { key: "certifications_licenses", title: "Certifications & Licenses", defaultItems: ["Certification name"] },
  { key: "awards_honors", title: "Awards & Honors", defaultItems: ["Award name"] }
];

function splitByCommaOrLine(text) {
  const normalized = extractPlainText(text);
  return normalized
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitMonthYear(value) {
  // Accepts "May 2022", "May", "2022" and "September 2022".
  const text = String(value || "").trim();
  const word = text.match(/^[A-Za-z]+/)?.[0].slice(0, 3).toLowerCase() || "";
  const month = MONTH_OPTIONS.find((item) => item.toLowerCase() === word) || "";
  const year = text.match(/\b(19|20)\d{2}\b/)?.[0] || "";
  return { month, year };
}

function composeMonthYear(month, year) {
  const safeMonth = String(month || "").trim();
  const safeYear = String(year || "").trim();
  if (safeMonth && safeYear) return `${safeMonth} ${safeYear}`;
  return safeYear || safeMonth;
}

function splitBullets(text) {
  const raw = String(text || "");
  if (!raw.trim()) return [];

  if (raw.includes("<")) {
    const parser = document.createElement("div");
    parser.innerHTML = raw;
    const listItems = Array.from(parser.querySelectorAll("li"))
      .map((li) => li.textContent?.trim().replace(/^[-*]\s*/, ""))
      .filter(Boolean);
    if (listItems.length) return listItems;
  }

  return extractPlainText(raw)
    .split(/\r?\n/)
    .map((item) => item.trim().replace(/^[-*]\s*/, ""))
    .filter(Boolean);
}

function extractPlainText(value) {
  const raw = String(value || "");
  if (!raw.includes("<")) return raw;
  if (typeof document === "undefined") {
    return raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(li|p|div)>/gi, "\n")
      .replace(/<[^>]+>/g, "");
  }

  const parser = document.createElement("div");
  parser.innerHTML = raw;
  const lines = [];
  let currentLine = "";

  const pushLine = () => {
    const cleanLine = currentLine.replace(/\s+/g, " ").trim();
    if (cleanLine) lines.push(cleanLine);
    currentLine = "";
  };

  const walk = (node) => {
    if (node.nodeType === 3) {
      currentLine += node.textContent || "";
      return;
    }

    if (node.nodeType !== 1) return;

    const tag = node.tagName.toLowerCase();
    if (tag === "br") {
      pushLine();
      return;
    }

    Array.from(node.childNodes).forEach(walk);

    if (["div", "p", "li", "tr"].includes(tag)) {
      pushLine();
    }
  };

  Array.from(parser.childNodes).forEach(walk);
  pushLine();
  return lines.join("\n");
}

function getAdditionalSections(additional) {
  return Array.isArray(additional?.sections) ? additional.sections : [];
}

function getSectionByTitle(additional, title) {
  return getAdditionalSections(additional).find(
    (section) => String(section?.title || "").trim().toLowerCase() === String(title || "").trim().toLowerCase()
  );
}

function isHeaderComplete(data) {
  return Boolean(data.header.fullName && data.header.email);
}

function isExperienceComplete(data) {
  return data.experience.some((item) => item.jobTitle && item.employer);
}

function isEducationComplete(data) {
  return data.education.some((item) => item.degree && item.institution);
}

function isSkillsComplete(data) {
  return Boolean(data.skills.primarySkills.trim());
}

function isSummaryComplete(data) {
  return Boolean(data.summary.text.trim());
}

function isAdditionalComplete(data) {
  const hasBasic = Boolean(data.additional.linkedin.trim() || data.additional.github?.trim() || data.additional.portfolio.trim() || data.additional.certifications.trim());
  const hasSections = getAdditionalSections(data.additional).some((section) => splitBullets((section.items || []).join("\n")).length);
  return hasBasic || hasSections;
}

export default function ResumeBuilderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedTemplateId, setSelectedTemplateId] = useState(() => getTemplateById(searchParams.get("template")).id);
  const selectedTemplate = useMemo(() => getTemplateById(selectedTemplateId), [selectedTemplateId]);
  const previewRef = useRef(null);

  const {
    resumeData,
    updateHeader,
    updateSummary,
    updateSkills,
    updateAdditional,
    updateExperience,
    addExperience,
    removeExperience,
    updateEducation,
    addEducation,
    removeEducation,
    resetDraft,
    loadDraft
  } = useResumeBuilder();

  const [activeStep, setActiveStep] = useState("header");
  const [downloading, setDownloading] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const initialTemplate = useMemo(() => getTemplateById(searchParams.get("template")), [searchParams]);
  const initialColorDefaults = useMemo(() => getTemplateColorDefaults(initialTemplate), [initialTemplate]);
  const [designSettings, setDesignSettings] = useState({
    accentColor: initialColorDefaults.accentColor,
    headerBgColor: initialColorDefaults.headerBgColor,
    sidebarBgColor: initialColorDefaults.sidebarBgColor,
    mainBgColor: initialColorDefaults.mainBgColor,
    primaryTextColor: initialColorDefaults.primaryTextColor,
    mutedTextColor: initialColorDefaults.mutedTextColor,
    inverseTextColor: initialColorDefaults.inverseTextColor,
    fontStyle: "default",
    fontSize: 11,
    headingSize: 34,
    sectionSpacing: 18,
    paragraphSpacing: 8,
    lineSpacing: 1.45,
    sideMargin: 24,
    paragraphIndent: 0
  });
  const [finalizeFocus, setFinalizeFocus] = useState("resume_sections");
  const [isFinalizeSectionsOpen, setIsFinalizeSectionsOpen] = useState(true);
  const [isFinalizeScoreOpen, setIsFinalizeScoreOpen] = useState(true);
  const previewViewportRef = useRef(null);
  const pdfRef = useRef(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [previewContentHeight, setPreviewContentHeight] = useState(A4_HEIGHT_PX);
  const [estimatedPages, setEstimatedPages] = useState(1);
  const [saveNotice, setSaveNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [handedOver] = useState(readPendingDesign);
  const pendingDesignRef = useRef(handedOver);
  useEffect(() => clearPendingDesign, []);

  const normalizedResult = useMemo(() => normalizeResumeForPdf(resumeData), [resumeData]);
  const resumeForRender = useMemo(
    () => ({ ...normalizedResult.data, _warnings: normalizedResult.warnings }),
    [normalizedResult]
  );
  const qualityReport = useMemo(
    () =>
      buildProfessionalQualityReport({
        rawData: resumeData,
        normalizedData: resumeForRender,
        estimatedPages
      }),
    [resumeData, resumeForRender, estimatedPages]
  );

  useEffect(() => {
    const queryTemplateId = searchParams.get("template");
    if (!queryTemplateId) return;
    if (queryTemplateId !== selectedTemplateId) {
      setSelectedTemplateId(getTemplateById(queryTemplateId).id);
    }
  }, [searchParams, selectedTemplateId]);

  useEffect(() => {
    const nextDefaults = getTemplateColorDefaults(selectedTemplate);
    // A saved resume brings its own design, which wins over the template defaults.
    const pending = pendingDesignRef.current;
    const saved = pending?.templateId === selectedTemplate.id ? pending.design : null;
    if (!saved) pendingDesignRef.current = null;
    setDesignSettings((prev) => ({ ...prev, ...nextDefaults, ...saved }));
  }, [selectedTemplate.id]);

  const completedMap = useMemo(
    () => ({
      header: isHeaderComplete(resumeData),
      experience: isExperienceComplete(resumeData),
      education: isEducationComplete(resumeData),
      skills: isSkillsComplete(resumeData),
      summary: isSummaryComplete(resumeData),
      additional: isAdditionalComplete(resumeData),
      finalize: false
    }),
    [resumeData]
  );

  const progressPercent = useMemo(() => {
    const done = Object.values(completedMap).filter(Boolean).length;
    return Math.round((done / (steps.length - 1)) * 100);
  }, [completedMap]);

  useEffect(() => {
    if (activeStep === "finalize") return;
    const node = previewViewportRef.current;
    if (!node) return;

    let rafId = 0;
    let retries = 0;

    const updateScale = () => {
      const measuredWidth = node.getBoundingClientRect().width || node.clientWidth || 0;
      if (measuredWidth < 120) return false;

      const style = window.getComputedStyle(node);
      const chrome = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]
        .reduce((total, key) => total + (Number.parseFloat(style[key]) || 0), 0);
      const availableWidth = Math.max(measuredWidth - chrome - 8, 1);
      const nextScale = Math.min(1, availableWidth / A4_WIDTH_PX);
      setPreviewScale(Number.isFinite(nextScale) && nextScale > 0 ? nextScale : 1);
      return true;
    };

    const primeScale = () => {
      const hasMeasuredWidth = updateScale();
      if (!hasMeasuredWidth && retries < 12) {
        retries += 1;
        rafId = requestAnimationFrame(primeScale);
      }
    };

    const scheduleScaleUpdate = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        updateScale();
      });
    };

    primeScale();
    const observer = new ResizeObserver(scheduleScaleUpdate);
    observer.observe(node);
    window.addEventListener("resize", scheduleScaleUpdate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", scheduleScaleUpdate);
    };
  }, [activeStep]);

  useEffect(() => {
    const node = pdfRef.current;
    if (!node) return;

    let rafId = 0;
    const updatePages = () => {
      const nextPages = estimateResumePageCount(node, A4_HEIGHT_PX);
      setEstimatedPages(nextPages);
    };

    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePages);
    };

    updatePages();
    const observer = new ResizeObserver(schedule);
    observer.observe(node);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [resumeForRender, designSettings, selectedTemplate.id]);

  useEffect(() => {
    if (activeStep === "finalize") return;
    const node = previewRef.current;
    if (!node) return;

    let rafId = 0;
    const updateHeight = () => {
      setPreviewContentHeight(Math.max(A4_HEIGHT_PX, node.scrollHeight || node.getBoundingClientRect().height || A4_HEIGHT_PX));
    };
    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateHeight);
    };

    updateHeight();
    const observer = new ResizeObserver(schedule);
    observer.observe(node);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [activeStep, resumeForRender, designSettings, selectedTemplate.id]);

  async function handlePhotoUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateHeader("photo", String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }

  async function downloadPdf(options) {
    const targetNode = pdfRef.current || previewRef.current;
    if (!targetNode || downloading) return;

    setDownloading(true);
    try {
      await exportResumePdf(targetNode, `${(resumeForRender.header.fullName || "resume").trim().replace(/\s+/g, "_")}.pdf`, { print: options?.print === true });
    } finally {
      setDownloading(false);
    }
  }

  function goToNextStep() {
    const index = steps.findIndex((step) => step.key === activeStep);
    const next = steps[index + 1];
    if (next) setActiveStep(next.key);
  }

  function goToPreviousStep() {
    const index = steps.findIndex((step) => step.key === activeStep);
    const previous = steps[index - 1];
    if (previous) setActiveStep(previous.key);
  }

  function selectTemplate(templateId) {
    const normalized = getTemplateById(templateId).id;
    setSelectedTemplateId(normalized);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("template", normalized);
    setSearchParams(nextParams, { replace: true });
  }

  function fillDemoData() {
    loadDraft(DEMO_RESUME_DATA);
    setActiveStep("finalize");
  }

  function showNotice(message) {
    setSaveNotice(message);
    window.setTimeout(() => setSaveNotice(""), 3500);
  }

  async function handleSaveDraft({ asNew = false } = {}) {
    localStorage.setItem("resume_builder_manual_save_at", new Date().toISOString());
    if (!isAuthenticated()) {
      showNotice("Saved on this device. Log in to save it to your account.");
      return false;
    }
    setSaving(true);
    try {
      const item = await saveCurrentResume({ data: resumeData, templateId: selectedTemplate.id, designSettings }, { asNew });
      showNotice(`Saved to your account: ${item.title}`);
      return true;
    } catch (error) {
      const reason = error?.response?.status === 401
        ? "Your session has expired. Log in again to save to your account."
        : error?.response?.data?.message || "The server could not be reached.";
      showNotice(`Saved on this device only. ${reason}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function openSavedResume(item) {
    const templateId = getTemplateById(item.templateId).id;
    loadDraft(item.data);
    if (templateId !== selectedTemplate.id) {
      pendingDesignRef.current = { templateId, design: item.designSettings };
      selectTemplate(templateId);
    } else {
      setDesignSettings((prev) => ({ ...prev, ...item.designSettings }));
    }
    setActiveStep("header");
  }

  const effectivePreviewScale = previewScale * previewZoom;
  const activeStepIndex = steps.findIndex((step) => step.key === activeStep);
  const activeStepLabel = steps.find((item) => item.key === activeStep)?.label || "Resume Builder";
  const missingChecks = (qualityReport.checks || []).filter((check) => check.status !== "ok");

  return (
    <div
      className={`premium-builder grid print:block ${
        activeStep === "finalize"
          ? isSidebarExpanded
            ? "xl:grid-cols-[240px,minmax(0,1fr)]"
            : "xl:grid-cols-[78px,minmax(0,1fr)]"
          : isSidebarExpanded
            ? "xl:grid-cols-[240px,minmax(0,1fr),340px]"
            : "xl:grid-cols-[78px,minmax(0,1fr),340px]"
      } min-h-screen`}
    >
      <aside className={`premium-sidebar ${isSidebarExpanded ? "is-expanded" : "is-compact"} print:hidden`}>
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            {isSidebarExpanded ? (
              <div>
                <p className="text-xs font-black uppercase text-slate-500">Your Progress</p>
                <p className="mt-1 text-sm font-bold text-slate-950">{progressPercent}% complete</p>
              </div>
            ) : <span />}
            <button
              type="button"
              onClick={() => setIsSidebarExpanded((prev) => !prev)}
              className="premium-icon-button"
              title={isSidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
            >
              {isSidebarExpanded ? <FaChevronLeft aria-hidden /> : <FaBars aria-hidden />}
            </button>
          </div>
          <div className="premium-progress-ring" style={{ "--progress": progressPercent }}>
            <svg viewBox="0 0 72 72" aria-hidden>
              <circle cx="36" cy="36" r="30" />
              <circle cx="36" cy="36" r="30" />
            </svg>
            <strong>{progressPercent}%</strong>
          </div>
          {isSidebarExpanded ? (
            <p className="mt-2 text-xs text-slate-500">
              {progressPercent === 100 ? "Complete" : `${steps.length - 1 - Object.values(completedMap).filter(Boolean).length} steps left`}
            </p>
          ) : null}
        </div>

        <nav className="mt-5 space-y-2">
          {steps.map((step) => {
            const active = activeStep === step.key;
            const done = completedMap[step.key];
            const StepIcon = step.icon;
            return (
              <button
                key={step.key}
                onClick={() => setActiveStep(step.key)}
                className={`premium-step-button ${active ? "is-active" : ""} ${done ? "is-done" : ""} ${isSidebarExpanded ? "is-expanded" : "is-compact"}`}
                title={step.label}
              >
                {isSidebarExpanded ? (
                  <>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="premium-step-icon">{done ? <FaCheck aria-hidden /> : steps.findIndex((item) => item.key === step.key) + 1}</span>
                      <span className="min-w-0">
                        <span className="block truncate">{step.label}</span>
                        <span className="block text-[10px] font-semibold text-slate-400">{done ? "Done" : active ? "In progress" : "Pending"}</span>
                      </span>
                    </span>
                    <span className={`text-xs ${done ? "text-emerald-600" : active ? "text-blue-600" : "text-slate-400"}`}>
                      {done ? <FaCircleCheck aria-label="Complete" /> : active ? <FaChevronRight aria-label="Current" /> : <FaCircle aria-label="Not started" />}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="premium-step-icon">
                      {done ? <FaCheck aria-hidden /> : steps.findIndex((item) => item.key === step.key) + 1}
                    </span>
                    <span className="premium-step-label">{step.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {isSidebarExpanded ? (
          <div className="premium-ats-card premium-template-chip mt-5">
            <p className="text-xs font-black uppercase text-slate-500">Template</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex h-3 w-3 rounded-full" style={{ background: selectedTemplate.accent || "#06B6D4" }} />
              <span className="text-xs font-bold text-slate-500">{selectedTemplate.category}</span>
            </div>
            <p className="mt-2 text-xs font-bold leading-5 text-slate-500">{selectedTemplate.name}</p>
            <button type="button" onClick={() => window.location.assign("/templates")} className="mt-2 text-xs font-black text-blue-600">Change</button>
          </div>
        ) : null}
      </aside>

      <section className={`premium-editor-panel print:hidden ${activeStep === "finalize" ? "is-finalize" : ""}`}>
        <header className="premium-action-bar">
          <div className="premium-action-title-row">
            <button
              type="button"
              onClick={goToPreviousStep}
              disabled={activeStep === "header"}
              className="premium-builder-back-button"
              aria-label="Back to previous section"
            >
              <FaChevronLeft />
            </button>
            <div className="min-w-0">
              <p className="premium-step-number-chip">{String(activeStepIndex + 1).padStart(2, "0")}</p>
              <h2 className="mt-1 text-3xl font-black text-slate-950">{activeStepLabel}</h2>
              <p className="mt-1 text-sm text-slate-500">Template: {selectedTemplate.name} · Autosaved locally</p>
            </div>
          </div>
          <div className="premium-toolbar">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="premium-ghost-button"
            >
              Upload Resume
            </button>
            <button
              type="button"
              onClick={fillDemoData}
              className="premium-ghost-button"
            >
              Fill Demo Data
            </button>
            <button onClick={resetDraft} className="premium-ghost-button">
              Reset Draft
            </button>
            <button type="button" onClick={() => handleSaveDraft()} disabled={saving} className="premium-ghost-button">
              {saving ? "Saving..." : "Save Resume"}
            </button>
            <button type="button" onClick={() => setIsLibraryOpen(true)} className="premium-ghost-button">
              My Resumes
            </button>
            <button
              onClick={() => setIsPreviewOpen(true)}
              className="premium-secondary-button"
            >
              <FaEye className="text-xs" />
              <span>Preview</span>
            </button>
            <button onClick={downloadPdf} className="premium-primary-button">
              <FaDownload className="text-xs" />
              <span>{downloading ? "Preparing..." : "Download PDF"}</span>
            </button>
          </div>
        </header>
        {readPendingApply()?.job?.title && isAuthenticated() ? (
          <p className="mx-4 mt-3 rounded-xl bg-blue-50 px-4 py-2 text-sm text-blue-800">
            Preparing an application for <strong>{readPendingApply().job.title}</strong>. Save your changes, then{" "}
            <Link to="/app/apply" className="font-bold underline">return to the review</Link>.
          </p>
        ) : null}
        {saveNotice ? <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">{saveNotice}</p> : null}

        <div className={`premium-engagement-grid mb-5 ${activeStep === "finalize" ? "is-finalize-compact" : ""}`}>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Completion</p>
            <p className="mt-1 text-2xl font-black text-slate-950">{progressPercent}%</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Resume Score</p>
            <p className="mt-1 text-2xl font-black text-slate-950">{qualityReport.score}/100</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Missing Sections</p>
            <p className="mt-1 text-2xl font-black text-slate-950">{Math.max(0, Object.values(completedMap).filter((done) => !done).length - 1)}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">Pages</p>
            <p className="mt-1 text-2xl font-black text-slate-950">{estimatedPages}</p>
          </div>
        </div>

        <div className={`transition-all duration-300 ${activeStep === "finalize" ? "premium-finalize-stage" : ""}`}>
          {renderStepForm(activeStep, resumeData, {
            updateHeader,
            updateSummary,
            updateSkills,
            updateAdditional,
            updateExperience,
            addExperience,
            removeExperience,
            updateEducation,
            addEducation,
            removeEducation,
            handlePhotoUpload,
            goToStep: setActiveStep,
            selectedTemplateId,
            selectTemplate,
            designSettings,
            setDesignSettings,
            selectedTemplate,
            finalizeFocus,
            setFinalizeFocus,
            isFinalizeSectionsOpen,
            setIsFinalizeSectionsOpen,
            isFinalizeScoreOpen,
            setIsFinalizeScoreOpen,
            estimatedPages,
            downloadPdf,
            downloading,
            openPreview: () => setIsPreviewOpen(true),
            resumeData,
            previewData: resumeForRender,
            qualityReport
          })}
        </div>
        <div className="premium-nav-footer">
          <button
            type="button"
            onClick={goToPreviousStep}
            disabled={activeStep === "header"}
            className="premium-ghost-button disabled:cursor-not-allowed disabled:opacity-50"
          >
            ← Previous Section
          </button>
          <span>Step {activeStepIndex + 1} of {steps.length}</span>
          <button
            type="button"
            onClick={goToNextStep}
            disabled={activeStep === "finalize"}
            className="premium-primary-button disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next Section →
          </button>
        </div>
      </section>

      {activeStep !== "finalize" ? (
      <section className="premium-preview-panel print:border-0 print:bg-white print:p-0">
        <div className="premium-preview-header print:hidden">
          <div className="premium-live-label">
            <span />
            <p className="text-xs font-black uppercase text-slate-500">Live Resume Preview</p>
            <p className="mt-1 text-sm font-bold text-slate-950">A4 document · {estimatedPages} page{estimatedPages > 1 ? "s" : ""}</p>
          </div>
          <div className="premium-zoom-controls">
            <button type="button" onClick={() => setPreviewZoom((value) => Math.max(0.65, Number((value - 0.1).toFixed(2))))}>-</button>
            <span>{Math.round(previewZoom * 100)}%</span>
            <button type="button" onClick={() => setPreviewZoom((value) => Math.min(1.25, Number((value + 0.1).toFixed(2))))}>+</button>
          </div>
        </div>
        <div className="premium-page-indicator print:hidden">
          <span>Page 1</span>
          {estimatedPages > 1 ? <span>Multi-page export ready</span> : <span>Single-page target</span>}
        </div>
        <div ref={previewViewportRef} className="premium-preview-viewport">
          <div style={{ width: `${A4_WIDTH_PX * effectivePreviewScale}px`, height: `${previewContentHeight * effectivePreviewScale}px`, overflow: "hidden" }}>
            <div
              ref={previewRef}
              className="origin-top-left bg-white"
              style={{
                width: `${A4_WIDTH_PX}px`,
                minHeight: `${A4_HEIGHT_PX}px`,
                transform: `scale(${effectivePreviewScale})`
              }}
            >
              <DesignableResumePreview
                selectedTemplate={selectedTemplate}
                resumeData={resumeForRender}
                designSettings={designSettings}
                mode="preview"
                onPageCountChange={setEstimatedPages}
              />
            </div>
          </div>
        </div>
        <footer className="premium-preview-footer print:hidden">
          <span>{selectedTemplate.name}</span>
          <button type="button" onClick={() => window.location.assign("/templates")}>Change</button>
          <em>Page 1 of {estimatedPages}</em>
        </footer>
      </section>
      ) : null}

      <div className="pointer-events-none fixed -left-[10000px] top-0" aria-hidden>
        <div
          ref={pdfRef}
          style={{
            width: `${A4_WIDTH_PX}px`,
            minHeight: `${A4_HEIGHT_PX}px`,
            background: "#ffffff"
          }}
        >
          <DesignableResumePreview
            selectedTemplate={selectedTemplate}
            resumeData={resumeForRender}
            designSettings={designSettings}
            mode="pdf"
            onPageCountChange={setEstimatedPages}
          />
        </div>
      </div>

      {isPreviewOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="mx-auto flex h-full w-full max-w-[1200px] flex-col rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-semibold text-slate-700">Resume Preview (A4)</p>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              <div className="mx-auto bg-white shadow-sm" style={{ width: A4_WIDTH_MM, minHeight: A4_HEIGHT_MM }}>
                <DesignableResumePreview
                  selectedTemplate={selectedTemplate}
                  resumeData={resumeForRender}
                  designSettings={designSettings}
                  mode="print"
                  onPageCountChange={setEstimatedPages}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <SavedResumesModal
        open={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onOpenResume={openSavedResume}
        onSaveAsNew={() => handleSaveDraft({ asNew: true })}
      />

      <ResumeUploadModal
        open={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        templateId={selectedTemplateId}
      />
    </div>
  );
}

function renderStepForm(step, data, actions) {
  if (step === "header") {
    const showColorPicker = supportsHeaderColorPicker(actions.selectedTemplate);
    const colorPresets = getTemplateColorPresets(actions.selectedTemplate);

    return (
      <div className="space-y-3">
        <div className="builder-section-card grid gap-3 md:grid-cols-2">
          <Input label="Full Name" value={data.header.fullName} onChange={(v) => actions.updateHeader("fullName", v)} />
          <Input label="Headline" value={data.header.headline || ""} onChange={(v) => actions.updateHeader("headline", v)} />
          <Input label="Email" value={data.header.email} onChange={(v) => actions.updateHeader("email", v)} />
          <Input label="Phone" value={data.header.phone} onChange={(v) => actions.updateHeader("phone", v)} />
          <Input label="Location" value={data.header.location} onChange={(v) => actions.updateHeader("location", v)} />
        </div>

        <div className="builder-section-card rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-sm font-semibold text-slate-700">Image Section</p>
          <p className="mt-0.5 text-xs text-slate-500">If the selected template/PDF design supports profile image, it will be shown in preview and export.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="h-20 w-20 overflow-hidden rounded-lg border border-slate-300 bg-white">
              {data.header.photo ? (
                <img src={data.header.photo} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-[10px] font-semibold text-slate-400">NO IMAGE</div>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
              Upload Image
              <input
                type="file"
                accept="image/*"
                onChange={(event) => actions.handlePhotoUpload(event.target.files?.[0])}
                onClick={(event) => {
                  event.currentTarget.value = "";
                }}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => actions.updateHeader("photo", "")}
              className="builder-action-badge is-remove"
            >
              Remove
            </button>
          </div>
        </div>

        {showColorPicker ? (
          <details className="group rounded-xl border border-slate-200 bg-slate-50 p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
              <span>Resume color setting</span>
              <FaChevronRight className="text-xs text-slate-500 transition group-open:rotate-90" aria-hidden />
            </summary>
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-700">Template Color</p>
                <p className="mt-0.5 text-xs text-slate-500">Choose one of the default colors or set a custom color.</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {colorPresets.accent.map((color) => {
                    const isActive = (actions.designSettings?.accentColor || "").toLowerCase() === color.toLowerCase();
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => actions.setDesignSettings((prev) => ({ ...prev, accentColor: color }))}
                        className={`h-7 w-7 rounded-full border-2 transition ${isActive ? "border-slate-700" : "border-white/80 hover:border-slate-400"}`}
                        style={{ backgroundColor: color }}
                        title={color}
                        aria-label={`Select color ${color}`}
                      />
                    );
                  })}
                  <label className="ml-1 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-600">
                    Custom
                    <input
                      type="color"
                      value={actions.designSettings?.accentColor || "#2563eb"}
                      onChange={(event) => actions.setDesignSettings((prev) => ({ ...prev, accentColor: event.target.value }))}
                      className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <p className="text-sm font-semibold text-slate-700">Background Colors</p>
                <p className="mt-0.5 text-xs text-slate-500">Change header, sidebar, and main background colors.</p>

                {[
                  { key: "headerBgColor", label: "Header BG", fallback: "#1e2d3d" },
                  { key: "sidebarBgColor", label: "Sidebar BG", fallback: "#f4f6f8" },
                  { key: "mainBgColor", label: "Main BG", fallback: "#ffffff" }
                ].map((item) => (
                  <div key={item.key} className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{item.label}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {colorPresets.background.map((color) => {
                        const current = String(actions.designSettings?.[item.key] || item.fallback).toLowerCase();
                        const isActive = current === color.toLowerCase();
                        return (
                          <button
                            key={`${item.key}-${color}`}
                            type="button"
                            onClick={() => actions.setDesignSettings((prev) => ({ ...prev, [item.key]: color }))}
                            className={`h-7 w-7 rounded-full border-2 transition ${isActive ? "border-slate-700" : "border-white/80 hover:border-slate-400"}`}
                            style={{ backgroundColor: color }}
                            title={color}
                            aria-label={`${item.label} ${color}`}
                          />
                        );
                      })}
                      <label className="ml-1 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-600">
                        Custom
                        <input
                          type="color"
                          value={actions.designSettings?.[item.key] || item.fallback}
                          onChange={(event) => actions.setDesignSettings((prev) => ({ ...prev, [item.key]: event.target.value }))}
                          className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-4">
                <p className="text-sm font-semibold text-slate-700">Text Colors</p>
                <p className="mt-0.5 text-xs text-slate-500">Change primary, muted, and light text colors.</p>

                {[
                  { key: "primaryTextColor", label: "Primary Text", fallback: "#1e2d3d" },
                  { key: "mutedTextColor", label: "Muted Text", fallback: "#6b7a8d" },
                  { key: "inverseTextColor", label: "Inverse Text", fallback: "#ffffff" }
                ].map((item) => (
                  <div key={item.key} className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{item.label}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {colorPresets.text.map((color) => {
                        const current = String(actions.designSettings?.[item.key] || item.fallback).toLowerCase();
                        const isActive = current === color.toLowerCase();
                        return (
                          <button
                            key={`${item.key}-${color}`}
                            type="button"
                            onClick={() => actions.setDesignSettings((prev) => ({ ...prev, [item.key]: color }))}
                            className={`h-7 w-7 rounded-full border-2 transition ${isActive ? "border-slate-700" : "border-white/80 hover:border-slate-400"}`}
                            style={{ backgroundColor: color }}
                            title={color}
                            aria-label={`${item.label} ${color}`}
                          />
                        );
                      })}
                      <label className="ml-1 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-600">
                        Custom
                        <input
                          type="color"
                          value={actions.designSettings?.[item.key] || item.fallback}
                          onChange={(event) => actions.setDesignSettings((prev) => ({ ...prev, [item.key]: event.target.value }))}
                          className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </details>
        ) : null}
      </div>
    );
  }

  if (step === "experience") {
    return (
      <div className="space-y-4">
        {data.experience.map((item, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Experience #{index + 1}</p>
              <button
                type="button"
                onClick={() => actions.removeExperience(index)}
                disabled={data.experience.length === 1}
                className="builder-action-badge is-remove disabled:cursor-not-allowed disabled:opacity-40"
              >
                - Remove
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Job Title" value={item.jobTitle} onChange={(v) => actions.updateExperience(index, "jobTitle", v)} />
              <Input label="Employer" value={item.employer} onChange={(v) => actions.updateExperience(index, "employer", v)} />
              <Input label="City" value={item.city} onChange={(v) => actions.updateExperience(index, "city", v)} />
              <Input label="Country" value={item.country} onChange={(v) => actions.updateExperience(index, "country", v)} />
              <Input label="Start Date" value={item.startDate} onChange={(v) => actions.updateExperience(index, "startDate", v)} />
              <Input label="End Date" value={item.endDate} onChange={(v) => actions.updateExperience(index, "endDate", v)} disabled={item.currentlyWorking} />
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={item.currentlyWorking} onChange={(e) => actions.updateExperience(index, "currentlyWorking", e.target.checked)} />
              Currently Working
            </label>
            <ExperienceBulletComposer
              jobTitle={item.jobTitle}
              headline={data.header.headline}
              value={item.bullets}
              onChange={(v) => actions.updateExperience(index, "bullets", v)}
            />
          </div>
        ))}
        <button onClick={actions.addExperience} className="builder-action-badge is-add">
          + Add More Experience
        </button>
      </div>
    );
  }

  if (step === "education") {
    return (
      <div className="space-y-4">
        {data.education.map((item, index) => (
          <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Education #{index + 1}</p>
              <button
                type="button"
                onClick={() => actions.removeEducation(index)}
                disabled={data.education.length === 1}
                className="builder-action-badge is-remove disabled:cursor-not-allowed disabled:opacity-40"
              >
                - Remove
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Input label="School Name" value={item.institution || ""} onChange={(v) => actions.updateEducation(index, "institution", v)} />
              <Input label="School Location" value={item.city || ""} onChange={(v) => actions.updateEducation(index, "city", v)} />

              <label className="text-sm font-semibold text-slate-700">
                Degree
                <select
                  value={item.degree || ""}
                  onChange={(event) => actions.updateEducation(index, "degree", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 outline-none focus:border-blue-500"
                >
                  <option value="">Select degree</option>
                  {DEGREE_OPTIONS.map((degree) => (
                    <option key={degree} value={degree}>
                      {degree}
                    </option>
                  ))}
                </select>
              </label>

              <Input
                label="Field of Study"
                value={item.fieldOfStudy || ""}
                onChange={(v) => actions.updateEducation(index, "fieldOfStudy", v)}
              />

              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-slate-700">Graduation Date</label>
                <div className="mt-1 grid gap-3 sm:grid-cols-2">
                  <select
                    value={splitMonthYear(item.endDate).month}
                    onChange={(event) =>
                      actions.updateEducation(
                        index,
                        "endDate",
                        composeMonthYear(event.target.value, splitMonthYear(item.endDate).year)
                      )
                    }
                    disabled={item.currentlyStudying}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-blue-500 disabled:opacity-60"
                  >
                    <option value="">Month</option>
                    {MONTH_OPTIONS.map((month) => (
                      <option key={month} value={month}>
                        {month}
                      </option>
                    ))}
                  </select>
                  <select
                    value={splitMonthYear(item.endDate).year}
                    onChange={(event) =>
                      actions.updateEducation(
                        index,
                        "endDate",
                        composeMonthYear(splitMonthYear(item.endDate).month, event.target.value)
                      )
                    }
                    disabled={item.currentlyStudying}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-blue-500 disabled:opacity-60"
                  >
                    <option value="">Year</option>
                    {Array.from({ length: 70 }, (_, i) => String(1990 + i)).map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={item.currentlyStudying} onChange={(e) => actions.updateEducation(index, "currentlyStudying", e.target.checked)} />
              I&apos;m still enrolled
            </label>

            <EducationDetailComposer
              value={item.details || ""}
              onChange={(v) => actions.updateEducation(index, "details", v)}
            />
          </div>
        ))}
        <button onClick={actions.addEducation} className="builder-action-badge is-add">
          + Add More Education
        </button>
      </div>
    );
  }

  if (step === "skills") {
    return <SkillsComposer value={data.skills.primarySkills} onChange={actions.updateSkills} headline={data.header.headline} />;
  }

  if (step === "summary") {
    return <SummaryComposer value={data.summary.text} onChange={actions.updateSummary} headline={data.header.headline} />;
  }

  if (step === "additional") {
    return <AdditionalSectionsEditor additional={data.additional} onChange={actions.updateAdditional} headline={data.header.headline} />;
  }

  return <FinalizeReviewPanel data={data} actions={actions} />;
}

function FinalizeReviewPanel({ data, actions }) {
  const previewData = actions.previewData || data;
  const qualityReport = actions.qualityReport || { score: 0, checks: [], blockingCount: 0 };
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [finalizeZoom, setFinalizeZoom] = useState(0.9);
  const [activePage, setActivePage] = useState(1);
  const finalizeCanvasRef = useRef(null);

  const reviewItems = [
    { key: "resume_sections", label: "Resume sections", done: isHeaderComplete(data) && isExperienceComplete(data) && isEducationComplete(data) },
    { key: "templates", label: "Templates", done: Boolean(actions.selectedTemplateId) },
    { key: "design", label: "Design & formatting", done: Boolean(actions.designSettings?.accentColor) },
    { key: "professional_quality", label: "Professional quality", done: qualityReport.score >= 80 && qualityReport.blockingCount <= 2 },
    { key: "spelling", label: "Spelling & grammar", done: true },
    { key: "share", label: "Share, save, print", done: true }
  ];

  const jumpLinks = [
    ["Heading", "header"],
    ["Summary", "summary"],
    ["Skills", "skills"],
    ["Experience", "experience"],
    ["Education and Training", "education"],
    ["Additional", "additional"]
  ];
  const pageCount = Math.max(1, actions.estimatedPages || 1);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const pageZoom = canvasWidth ? Math.min(finalizeZoom, Math.max(0.3, (canvasWidth - 8) / A4_WIDTH_PX)) : finalizeZoom;

  useEffect(() => {
    const node = finalizeCanvasRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => setCanvasWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setActivePage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  useEffect(() => {
    const node = finalizeCanvasRef.current;
    if (!node) return;
    node.scrollTo({
      top: Math.max(0, (activePage - 1) * A4_HEIGHT_PX * pageZoom),
      behavior: "smooth"
    });
  }, [activePage, pageZoom]);

  const openFinalizeDrawer = (focus = "resume_sections") => {
    actions.setFinalizeFocus(focus);
    setIsEditDrawerOpen(true);
  };

  const handleEmail = () => {
    const email = data.header?.email || "";
    const subject = encodeURIComponent(`${data.header?.fullName || "Resume"} - Resume`);
    window.location.href = `mailto:${email}?subject=${subject}`;
  };

  return (
    <div className={`premium-finalize premium-finalize-review ${isEditDrawerOpen ? "is-drawer-open" : ""}`}>
      <aside className={`premium-finalize-drawer ${isEditDrawerOpen ? "is-open" : ""}`} aria-hidden={!isEditDrawerOpen}>
        <div className="premium-finalize-drawer-head">
          <div>
            <p className="text-xs font-black uppercase text-slate-500">Edit Resume</p>
            <h3>{actions.finalizeFocus === "templates" ? "Templates" : actions.finalizeFocus === "design" ? "Design & formatting" : "Resume sections"}</h3>
          </div>
          <button
            type="button"
            onClick={() => setIsEditDrawerOpen(false)}
            className="premium-finalize-icon-button"
            aria-label="Close edit drawer"
          >
            <FaXmark />
          </button>
        </div>

        <div className="premium-finalize-drawer-tabs">
          {[
            ["resume_sections", "Sections"],
            ["templates", "Templates"],
            ["design", "Design"]
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => actions.setFinalizeFocus(key)}
              className={actions.finalizeFocus === key ? "is-active" : ""}
            >
              {label}
            </button>
          ))}
        </div>

        {actions.finalizeFocus === "resume_sections" ? (
          <>
            <div className="premium-finalize-edit-list">
              {jumpLinks.map(([label, key]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => actions.goToStep(key)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm font-semibold hover:border-blue-200 hover:bg-blue-50"
                >
                  <span>{label}</span>
                  <span className="text-xs text-blue-600">Edit</span>
                </button>
              ))}
            </div>
          </>
        ) : null}

        {actions.finalizeFocus === "templates" ? (
          <>
            <div className="premium-finalize-template-grid">
              {resumeTemplates.map((template) => {
                const active = template.id === actions.selectedTemplateId;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => actions.selectTemplate(template.id)}
                    className={`overflow-hidden rounded-lg border p-1 ${
                      active ? "border-blue-500 ring-2 ring-blue-500/20" : "border-slate-200 hover:border-blue-200"
                    }`}
                  >
                    <div className="h-24">
                      <TemplateThumbnail template={template} className="h-full w-full" />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {actions.finalizeFocus === "design" ? (
          <>
            <div className="premium-finalize-design-controls">
              <label className="block text-sm font-semibold">Font Style</label>
              <select
                value={actions.designSettings?.fontStyle || "default"}
                onChange={(event) =>
                  actions.setDesignSettings((prev) => ({ ...prev, fontStyle: event.target.value }))
                }
                className="w-full rounded border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {FONT_STYLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="text-slate-900">
                    {option.label}
                  </option>
                ))}
              </select>

              <RangeControl
                label="Font Size"
                min={9}
                max={14}
                step={1}
                value={actions.designSettings?.fontSize || 11}
                suffix="pt"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, fontSize: value }))}
              />

              <RangeControl
                label="Heading Size"
                min={26}
                max={44}
                step={1}
                value={actions.designSettings?.headingSize || 34}
                suffix="px"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, headingSize: value }))}
              />

              <RangeControl
                label="Section Spacing"
                min={10}
                max={30}
                step={1}
                value={actions.designSettings?.sectionSpacing || 18}
                suffix="px"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, sectionSpacing: value }))}
              />

              <RangeControl
                label="Paragraph Spacing"
                min={2}
                max={16}
                step={1}
                value={actions.designSettings?.paragraphSpacing || 8}
                suffix="px"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, paragraphSpacing: value }))}
              />

              <RangeControl
                label="Line Spacing"
                min={1.1}
                max={2}
                step={0.05}
                value={actions.designSettings?.lineSpacing || 1.45}
                suffix="x"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, lineSpacing: value }))}
              />

              <RangeControl
                label="Side Margins"
                min={10}
                max={40}
                step={1}
                value={actions.designSettings?.sideMargin || 24}
                suffix="px"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, sideMargin: value }))}
              />

              <RangeControl
                label="Paragraph Indent"
                min={0}
                max={40}
                step={1}
                value={actions.designSettings?.paragraphIndent || 0}
                suffix="px"
                onChange={(value) => actions.setDesignSettings((prev) => ({ ...prev, paragraphIndent: value }))}
              />

              <label className="block text-sm font-semibold">Accent color</label>
              <input
                type="color"
                value={actions.designSettings?.accentColor || "#2563eb"}
                onChange={(event) =>
                  actions.setDesignSettings((prev) => ({ ...prev, accentColor: event.target.value }))
                }
                className="h-12 w-full cursor-pointer rounded border border-slate-200 bg-white p-1"
              />
              <p className="text-xs text-slate-500">Changes are applied live to center resume and PDF export.</p>
            </div>
          </>
        ) : null}
      </aside>

      <section className="premium-finalize-preview">
        <header className="premium-finalize-preview-toolbar">
          <div className="premium-finalize-title-row">
            <button
              type="button"
              onClick={() => actions.goToStep("additional")}
              className="premium-finalize-back-button"
              aria-label="Back to previous section"
            >
              <FaChevronLeft />
            </button>
            <div>
              <p className="text-xs font-black uppercase text-slate-500">Final Review</p>
              <h3>{previewData.header?.fullName || "Resume Preview"}</h3>
            </div>
          </div>
          <div className="premium-finalize-toolbar-actions">
            <button type="button" onClick={actions.openPreview} className="premium-secondary-button">
              <FaEye />
              <span>Preview</span>
            </button>
            <button type="button" onClick={() => openFinalizeDrawer("resume_sections")} className="premium-secondary-button">
              <FaPenToSquare />
              <span>Edit Resume</span>
            </button>
            <div className="premium-finalize-zoom">
              <button type="button" onClick={() => setFinalizeZoom((value) => Math.max(0.65, Number((value - 0.05).toFixed(2))))} aria-label="Zoom out">
                <FaMagnifyingGlassMinus />
              </button>
              <span>{Math.round(pageZoom * 100)}%</span>
              <button type="button" onClick={() => setFinalizeZoom((value) => Math.min(1.2, Number((value + 0.05).toFixed(2))))} aria-label="Zoom in">
                <FaMagnifyingGlassPlus />
              </button>
            </div>
          </div>
        </header>

        <div className="premium-finalize-pagebar">
          <button type="button" onClick={() => setActivePage((page) => Math.max(1, page - 1))} disabled={activePage <= 1}>
            <FaChevronLeft />
          </button>
          <span>Page {activePage} / {pageCount}</span>
          <button type="button" onClick={() => setActivePage((page) => Math.min(pageCount, page + 1))} disabled={activePage >= pageCount}>
            <FaChevronRight />
          </button>
          <strong>{pageCount > 1 ? "Multi-page ready" : "Single page preview"}</strong>
        </div>

        <div ref={finalizeCanvasRef} className="premium-finalize-preview-canvas">
          <div
            className="premium-finalize-page-shell"
            style={{
              width: `${A4_WIDTH_PX * pageZoom}px`,
              height: `${A4_HEIGHT_PX * pageCount * pageZoom}px`
            }}
          >
            <div
              className="premium-finalize-page-scale"
              style={{
                width: `${A4_WIDTH_PX}px`,
                minHeight: `${A4_HEIGHT_PX}px`,
                transform: `scale(${pageZoom})`
              }}
            >
              <DesignableResumePreview
                selectedTemplate={actions.selectedTemplate}
                resumeData={previewData}
                designSettings={actions.designSettings}
                mode="preview"
              />
            </div>
          </div>
        </div>
      </section>

      <aside className="premium-finalize-side premium-finalize-score">
        <div className="premium-finalize-export-actions">
          <button type="button" onClick={actions.downloadPdf} disabled={actions.downloading}>
            <FaDownload />
            <span>{actions.downloading ? "Preparing" : "Download"}</span>
          </button>
          <button type="button" onClick={() => actions.downloadPdf({ print: true })}>
            <FaPrint />
            <span>Print</span>
          </button>
          <button type="button" onClick={handleEmail}>
            <FaEnvelope />
            <span>Email</span>
          </button>
        </div>

        <button type="button" onClick={actions.downloadPdf} disabled={actions.downloading} className="premium-finalize-download">
          <FaDownload />
          <span>{actions.downloading ? "Preparing PDF" : "Download PDF"}</span>
        </button>

        <div className="premium-finalize-score-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Resume Score</p>
          <p className="mt-1 text-4xl font-extrabold text-slate-950">{qualityReport.score}/100</p>
          <p className="mt-1 text-xs text-slate-600">
            {qualityReport.blockingCount ? `${qualityReport.blockingCount} item(s) need attention.` : "Resume is in strong shape for export."}
          </p>
        </div>

        <div className="premium-finalize-checks">
          <h3>Export Readiness</h3>
          <div className="mt-3 space-y-2">
            {reviewItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (["resume_sections", "templates", "design"].includes(item.key)) {
                    openFinalizeDrawer(item.key);
                  }
                }}
                className={actions.finalizeFocus === item.key ? "is-active" : ""}
              >
                <span>{item.label}</span>
                <span className={item.done ? "text-emerald-600" : "text-amber-600"}>{item.done ? "OK" : "Pending"}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="premium-finalize-missing">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Missing Items</p>
          <div className="mt-2 space-y-2">
            {(qualityReport.checks || []).map((check) => (
              <div key={check.key}>
                <p>{check.label}</p>
                <span className={check.status === "ok" ? "is-ok" : "is-fix"}>{check.status === "ok" ? "OK" : "Fix"}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function RangeControl({ label, min, max, step, value, suffix, onChange }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-sm font-semibold">
        <span>{label}</span>
        <span>{value}{suffix}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-emerald-300"
      />
    </label>
  );
}

function ExperienceBulletComposer({ jobTitle, headline, value, onChange }) {
  const [query, setQuery] = useState("");
  const [remotePhrases, setRemotePhrases] = useState(null);
  const normalizedQuery = String(query || headline || jobTitle || "").trim().toLowerCase();

  useEffect(() => {
    let active = true;
    fetchResumeSuggestions({ type: "experience", q: normalizedQuery })
      .then((data) => {
        if (active && Array.isArray(data?.experience)) setRemotePhrases(data.experience);
      })
      .catch(() => {
        if (active) setRemotePhrases(null);
      });
    return () => {
      active = false;
    };
  }, [normalizedQuery]);

  const suggestions = useMemo(() => {
    if (remotePhrases?.length) return remotePhrases;

    if (!normalizedQuery) {
      return EXPERIENCE_PHRASE_LIBRARY.slice(0, 8);
    }

    const filtered = EXPERIENCE_PHRASE_LIBRARY.filter((item) => {
      const tags = item.tags.join(" ").toLowerCase();
      return tags.includes(normalizedQuery) || item.text.toLowerCase().includes(normalizedQuery);
    });

    return (filtered.length ? filtered : EXPERIENCE_PHRASE_LIBRARY).slice(0, 12);
  }, [normalizedQuery, remotePhrases]);

  function addPhrase(phrase) {
    const lines = splitBullets(value);
    if (lines.includes(phrase)) return;
    onChange([...lines, phrase].join("\n"));
  }

  return (
    <div className="builder-flat-composer mt-5 border-t border-slate-200 pt-4">
      <p className="text-sm font-semibold text-slate-700">Experience Highlights</p>
      <p className="mt-0.5 text-xs text-slate-500">Select ready phrases or write your own.</p>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="builder-inline-panel rounded-lg border border-slate-200 bg-white p-3">
          <label className="block text-xs font-semibold text-slate-600">Search by Job Title / Keyword</label>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={jobTitle ? `Try: ${jobTitle}` : "e.g. Front End Developer"}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500"
          />

          <div className="mt-3 max-h-64 space-y-2 overflow-auto pr-1">
            {suggestions.map((item, index) => (
              <div key={`${item.text}-${index}`} className="builder-suggestion-row flex items-start gap-2 rounded-lg border border-slate-200 p-2">
                <button
                  type="button"
                  onClick={() => addPhrase(item.text)}
                  className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-emerald-300 bg-emerald-100 text-lg font-bold text-emerald-700 hover:bg-emerald-200"
                  title="Add phrase"
                >
                  +
                </button>
                <p className="text-sm text-slate-700">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <label className="builder-inline-panel block rounded-lg border border-slate-200 bg-white p-3">
          <span className="mb-1 block text-sm font-semibold text-slate-700">Description Bullets</span>
          <RichTextEditor
            value={value}
            onChange={(nextValue) => onChange(nextValue)}
            placeholder="Add ready-to-use phrases or write your own. One bullet per line."
            mode="bullets"
            minHeight={220}
          />
          <span className="mt-1 block text-xs text-slate-500">One bullet per line</span>
        </label>
      </div>
    </div>
  );
}

function EducationDetailComposer({ value, onChange }) {
  const [open, setOpen] = useState(true);
  const selected = useMemo(() => splitBullets(value), [value]);

  function addPhrase(phrase) {
    const lines = splitBullets(value);
    if (lines.includes(phrase)) return;
    onChange([...lines, phrase].join("\n"));
  }

  function removePhrase(phrase) {
    const lines = splitBullets(value).filter((line) => line !== phrase);
    onChange(lines.join("\n"));
  }

  return (
    <div className="builder-flat-composer mt-5 border-t border-slate-200 pt-4">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`builder-accordion-trigger ${open ? "is-open" : ""}`}
      >
        <span>Add education details</span>
        <span className="text-base font-bold text-slate-500">{open ? "⌃" : "⌄"}</span>
      </button>

      {open ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="builder-inline-panel rounded-lg border border-slate-200 bg-white p-3">
            <div className="max-h-64 space-y-2 overflow-auto pr-1">
              {EDUCATION_DETAIL_LIBRARY.map((item, index) => {
                const isAdded = selected.includes(item);
                return (
                  <div key={`${item}-${index}`} className="flex items-start gap-2 rounded-lg border border-slate-200 p-2">
                    <button
                      type="button"
                      onClick={() => (isAdded ? removePhrase(item) : addPhrase(item))}
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-lg font-bold ${
                        isAdded ? "border border-rose-300 bg-rose-100 text-rose-700 hover:bg-rose-200" : "border border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                      }`}
                      title={isAdded ? "Remove phrase" : "Add phrase"}
                    >
                      {isAdded ? "-" : "+"}
                    </button>
                    <p className={`text-sm ${isAdded ? "text-slate-500" : "text-slate-700"}`}>{item}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <label className="builder-inline-panel block rounded-lg border border-slate-200 bg-white p-3">
            <span className="mb-1 block text-sm font-semibold text-slate-700">Education Notes</span>
            <RichTextEditor
              value={value}
              onChange={(nextValue) => onChange(nextValue)}
              placeholder="Add achievements, honors, thesis, clubs, projects."
              mode="bullets"
              minHeight={260}
            />
            <span className="mt-2 block text-xs text-slate-600">
              Pro tip: details like honors, clubs, and research projects show growth.
            </span>
          </label>
        </div>
      ) : null}
    </div>
  );
}

function SkillsComposer({ value, onChange, headline }) {
  const [query, setQuery] = useState("");
  const [remoteSkills, setRemoteSkills] = useState(null);
  const selectedSkills = useMemo(() => splitByCommaOrLine(value), [value]);
  const [draft, setDraft] = useState(() => selectedSkills.join("\n"));

  // Rebuild the editor only when skills change from outside it (+ / - buttons, demo data, reset).
  useEffect(() => {
    setDraft((current) =>
      splitByCommaOrLine(current).join(", ") === selectedSkills.join(", ") ? current : selectedSkills.join("\n")
    );
  }, [selectedSkills]);
  const normalizedQuery = String(query || headline || "").trim().toLowerCase();

  useEffect(() => {
    let active = true;
    fetchResumeSuggestions({ type: "skills", q: normalizedQuery })
      .then((data) => {
        if (active && Array.isArray(data?.skills)) setRemoteSkills(data.skills);
      })
      .catch(() => {
        if (active) setRemoteSkills(null);
      });
    return () => {
      active = false;
    };
  }, [normalizedQuery]);

  const suggestions = useMemo(() => {
    if (remoteSkills?.length) return remoteSkills;

    if (!normalizedQuery) return SKILL_LIBRARY;
    const filtered = SKILL_LIBRARY.filter((item) => item.toLowerCase().includes(normalizedQuery));
    return filtered.length ? filtered : SKILL_LIBRARY;
  }, [normalizedQuery, remoteSkills]);

  function addSkill(skill) {
    if (selectedSkills.includes(skill)) return;
    onChange([...selectedSkills, skill].join(", "));
  }

  function removeSkill(skill) {
    onChange(selectedSkills.filter((item) => item !== skill).join(", "));
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-semibold text-slate-700">We recommend including 6-8 skills</p>
      <p className="mt-0.5 text-xs text-slate-500">Select skills with + and remove with -.</p>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <label className="block text-xs font-semibold text-slate-600">Search by keyword</label>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. frontend, communication, testing"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500"
          />

          <div className="mt-3 max-h-64 space-y-2 overflow-auto pr-1">
            {suggestions.map((skill) => {
              const selected = selectedSkills.includes(skill);
              return (
                <div key={skill} className="flex items-center gap-3 rounded-full border border-slate-200 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => (selected ? removeSkill(skill) : addSkill(skill))}
                    className={`grid h-7 w-7 place-items-center rounded-full border text-lg font-bold ${
                      selected
                        ? "border-rose-300 bg-rose-100 text-rose-700 hover:bg-rose-200"
                        : "border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                    }`}
                    title={selected ? "Remove skill" : "Add skill"}
                  >
                    {selected ? "-" : "+"}
                  </button>
                  <p className={`text-sm ${selected ? "text-slate-400 line-through" : "text-slate-700"}`}>{skill}</p>
                </div>
              );
            })}
          </div>
        </div>

        <label className="block rounded-lg border border-slate-200 bg-white p-3">
          <span className="mb-1 block text-sm font-semibold text-slate-700">Selected Skills</span>
          <RichTextEditor
            value={draft}
            onChange={(nextValue) => {
              setDraft(nextValue);
              onChange(splitByCommaOrLine(nextValue).join(", "));
            }}
            placeholder="Selected skills appear here. One per line."
            mode="bullets"
            minHeight={220}
          />
          <span className="mt-1 block text-xs text-slate-500">You can also type custom skills manually.</span>
        </label>
      </div>
    </div>
  );
}

function SummaryComposer({ value, onChange, headline }) {
  const [remoteSummaries, setRemoteSummaries] = useState(null);
  const summaryOptions = remoteSummaries?.length ? remoteSummaries : SUMMARY_LIBRARY;

  useEffect(() => {
    let active = true;
    fetchResumeSuggestions({ type: "summary", q: headline || "" })
      .then((data) => {
        if (active && Array.isArray(data?.summaries)) setRemoteSummaries(data.summaries);
      })
      .catch(() => {
        if (active) setRemoteSummaries(null);
      });
    return () => {
      active = false;
    };
  }, [headline]);

  function addSummary(text) {
    const current = String(value || "").trim();
    if (!current) {
      onChange(text);
      return;
    }
    if (current.includes(text)) return;
    onChange(current.includes("<") ? `${current}<p>${escapeHtml(text)}</p>` : `${current}\n\n${text}`);
  }

  return (
    <div className="builder-section-card rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-semibold text-slate-700">Craft your summary</p>
      <p className="mt-0.5 text-xs text-slate-500">Start with a prewritten option or write your own. Edit as needed.</p>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="builder-inline-panel max-h-[440px] space-y-2 overflow-auto rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-semibold text-slate-600">Prewritten options</p>
          {summaryOptions.map((item) => (
            <div key={item.title} className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3">
              <span className="inline-flex rounded border border-indigo-400 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                Personalized for you
              </span>
              <p className="mt-2 text-sm font-bold text-slate-800">{item.title}</p>
              <p className="mt-1 text-sm text-slate-700">{item.text}</p>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => addSummary(item.text)}
                  className="builder-action-badge is-add is-compact"
                >
                  + Add
                </button>
              </div>
            </div>
          ))}
        </div>

        <label className="builder-inline-panel block rounded-lg border border-slate-200 bg-white p-3">
          <div className="mb-2">
            <span className="text-sm font-semibold text-slate-700">Summary Editor</span>
          </div>
          <RichTextEditor
            value={value}
            onChange={(nextValue) => onChange(nextValue)}
            placeholder="Enter summary text here"
            mode="paragraph"
            minHeight={320}
            showEnhance
          />
          <span className="mt-1 block text-xs text-slate-500">You can fully edit or overwrite the text manually.</span>
        </label>
      </div>
    </div>
  );
}

function AdditionalSuggestionPanel({ sectionTitle, headline, onAdd }) {
  const [suggestions, setSuggestions] = useState([]);

  const sectionType = useMemo(() => {
    const t = String(sectionTitle || "").trim().toLowerCase();
    if (t.includes("achievement")) return "achievements";
    if (t.includes("project")) return "projects";
    if (t.includes("cert")) return "certifications";
    return null;
  }, [sectionTitle]);

  useEffect(() => {
    if (!sectionType) { setSuggestions([]); return; }
    let active = true;
    fetchResumeSuggestions({ type: sectionType, q: headline || "" })
      .then((data) => {
        if (!active) return;
        const items = data?.[sectionType];
        if (Array.isArray(items)) setSuggestions(items);
      })
      .catch(() => { if (active) setSuggestions([]); });
    return () => { active = false; };
  }, [sectionType, headline]);

  if (!sectionType || !suggestions.length) return null;

  return (
    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
      <p className="mb-2 text-sm font-semibold text-slate-700">Suggested items</p>
      <p className="mb-3 text-xs text-slate-500">Click + to add a suggestion to this section.</p>
      <div className="max-h-52 space-y-2 overflow-auto pr-1">
        {suggestions.map((item, i) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-2">
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-emerald-300 bg-emerald-100 text-lg font-bold text-emerald-700 hover:bg-emerald-200"
              title="Add to section"
            >
              +
            </button>
            <p className="text-sm text-slate-700">{item}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectPrewritePanel({ headline, onAdd, onRemove, onClose }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addedIndices, setAddedIndices] = useState(new Set());

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchResumeSuggestions({ type: "projects", q: headline || "" })
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.projects)) setSuggestions(data.projects);
        setLoading(false);
      })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [headline]);

  function handleAdd(item, i) {
    onAdd(item);
    setAddedIndices((prev) => new Set([...prev, i]));
  }

  function handleRemove(item, i) {
    onRemove(item);
    setAddedIndices((prev) => { const next = new Set(prev); next.delete(i); return next; });
  }

  return (
    <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">
          Prewrite suggestions <span className="font-normal text-slate-400">— click + to add multiple</span>
        </p>
        <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-slate-600">✕ Close</button>
      </div>
      {loading ? (
        <p className="py-1 text-xs text-slate-400">Loading suggestions…</p>
      ) : suggestions.length ? (
        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {suggestions.map((item, i) => {
            const added = addedIndices.has(i);
            return (
              <div key={i} className={`flex items-start gap-2 rounded-lg border p-2 transition-colors ${added ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                {added ? (
                  <button
                    type="button"
                    onClick={() => handleRemove(item, i)}
                    className="mt-0.5 shrink-0 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAdd(item, i)}
                    className="mt-0.5 shrink-0 rounded-md bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    +
                  </button>
                )}
                <p className={`text-xs leading-relaxed ${added ? "text-emerald-800" : "text-slate-700"}`}>{item}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="py-1 text-xs text-slate-400">No suggestions available.</p>
      )}
    </div>
  );
}

const CERT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isCertSection(section) {
  const title = String(section?.title || "").toLowerCase();
  return title.includes("cert") || title.includes("licens");
}

function parseCertItem(str) {
  const parts = String(str || "").split(" | ").map((p) => p.trim());
  const [name = "", issuer = "", dateStr = "", credentialId = "", credentialUrl = ""] = parts;
  const [issueMonth = "", issueYear = ""] = dateStr.split(" ");
  return { name, issuer, issueMonth, issueYear, credentialId, credentialUrl };
}

function serializeCertItem(cert) {
  const name = String(cert.name || "").trim();
  if (!name) return "";
  const issuer = String(cert.issuer || "").trim();
  const date = [cert.issueMonth, cert.issueYear].filter(Boolean).join(" ");
  const credId = String(cert.credentialId || "").trim();
  const credUrl = String(cert.credentialUrl || "").trim();
  const parts = [name];
  if (issuer) parts.push(issuer);
  if (date) parts.push(date);
  if (credId) parts.push(credId);
  if (credUrl) parts.push(credUrl);
  return parts.join(" | ");
}

const EMPTY_CERT = { name: "", issuer: "", issueMonth: "", issueYear: "", credentialId: "", credentialUrl: "" };

const PROJECT_TYPE_OPTIONS = [
  "Full Stack", "Frontend", "Backend", "Mobile App", "Desktop App",
  "AI / ML", "Data Science", "DevOps / Cloud", "API / Microservice", "Other"
];

function isProjectSection(section) {
  const title = String(section?.title || "").toLowerCase();
  return title.includes("project");
}

function parseProjectItem(str) {
  // format: "Name | Type | Year | Description | URL | TechStack"
  const parts = String(str || "").split(" | ").map((p) => p.trim());
  const [name = "", type = "", year = "", description = "", url = "", techStack = ""] = parts;
  return { name, type, year, description, url, techStack };
}

function serializeProjectItem(project) {
  const name = String(project.name || "").trim();
  if (!name) return "";
  const type = String(project.type || "").trim();
  const year = String(project.year || "").trim();
  const rawDesc = String(project.description || "").trim();
  // Strip HTML tags to plain text so PDF templates receive clean text
  const description = rawDesc.includes("<") ? extractPlainText(rawDesc) : rawDesc;
  const url = String(project.url || "").trim();
  const techStack = String(project.techStack || "").trim();
  // Keep 4 core fields in fixed positions for PDF template compatibility
  const parts = [name, type, year, description];
  if (url || techStack) {
    parts.push(url);
    parts.push(techStack);
  }
  return parts.join(" | ");
}

const EMPTY_PROJECT = { name: "", type: "", year: "", description: "", url: "", techStack: "" };

function AdditionalSectionsEditor({ additional, onChange, headline }) {
  const sections = getAdditionalSections(additional);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPresetKeys, setSelectedPresetKeys] = useState([]);
  const [customSectionName, setCustomSectionName] = useState("");
  const [editingSection, setEditingSection] = useState(null);
  const [editingCerts, setEditingCerts] = useState(null);
  const [editingProjects, setEditingProjects] = useState(null);
  const [prewriteOpenIndex, setPrewriteOpenIndex] = useState(null);

  function updateSections(nextSections) {
    onChange("sections", nextSections);
  }

  function togglePreset(key) {
    setSelectedPresetKeys((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  }

  function handleAddSections() {
    const existingTitles = new Set(sections.map((section) => String(section.title || "").trim().toLowerCase()));
    const nextSections = [...sections];

    selectedPresetKeys.forEach((key) => {
      const preset = ADDITIONAL_PRESET_SECTIONS.find((item) => item.key === key);
      if (!preset) return;
      const normalizedTitle = preset.title.toLowerCase();
      if (existingTitles.has(normalizedTitle)) return;
      existingTitles.add(normalizedTitle);
      nextSections.push({
        id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: preset.title,
        items: [...preset.defaultItems]
      });
    });

    const customTitle = String(customSectionName || "").trim();
    if (customTitle && !existingTitles.has(customTitle.toLowerCase())) {
      nextSections.push({
        id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: customTitle,
        items: [""]
      });
    }

    updateSections(nextSections);
    setSelectedPresetKeys([]);
    setCustomSectionName("");
    setIsAddModalOpen(false);
  }

  function handleDeleteSection(sectionId) {
    updateSections(sections.filter((section) => section.id !== sectionId));
  }

  function openEditSection(section, withNewLine = false) {
    const items = Array.isArray(section.items) ? [...section.items] : [];
    if (withNewLine) items.push("");
    setEditingSection({
      id: section.id,
      title: section.title || "",
      items: items.length ? items : [""]
    });
  }

  function handleSaveEditSection() {
    if (!editingSection) return;
    const cleaned = {
      ...editingSection,
      title: String(editingSection.title || "").trim() || "Additional Section",
      items: editingSection.items.map((item) => String(item || "").trim()).filter(Boolean)
    };
    updateSections(sections.map((section) => (section.id === cleaned.id ? cleaned : section)));
    setEditingSection(null);
  }

  function openEditCertSection(section, withNew = false) {
    const items = Array.isArray(section.items) ? section.items : [];
    const certItems = items.map(parseCertItem).filter((c) => c.name);
    if (withNew || !certItems.length) certItems.push({ ...EMPTY_CERT });
    setEditingCerts({
      id: section.id,
      title: section.title || "",
      certs: certItems
    });
  }

  function handleSaveCerts() {
    if (!editingCerts) return;
    const cleaned = {
      id: editingCerts.id,
      title: String(editingCerts.title || "").trim() || "Certifications & Licenses",
      items: editingCerts.certs.map(serializeCertItem).filter(Boolean)
    };
    updateSections(sections.map((s) => (s.id === cleaned.id ? cleaned : s)));
    setEditingCerts(null);
  }

  function updateCertField(index, field, value) {
    setEditingCerts((prev) => {
      const next = [...prev.certs];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, certs: next };
    });
  }

  function openEditProjectSection(section, withNew = false) {
    const items = Array.isArray(section.items) ? section.items : [];
    const projectItems = items.map(parseProjectItem).filter((p) => p.name);
    if (withNew || !projectItems.length) projectItems.push({ ...EMPTY_PROJECT });
    setEditingProjects({
      id: section.id,
      title: section.title || "",
      projects: projectItems
    });
  }

  function handleSaveProjects() {
    if (!editingProjects) return;
    const cleaned = {
      id: editingProjects.id,
      title: String(editingProjects.title || "").trim() || "Projects",
      items: editingProjects.projects.map(serializeProjectItem).filter(Boolean)
    };
    updateSections(sections.map((s) => (s.id === cleaned.id ? cleaned : s)));
    setEditingProjects(null);
    setPrewriteOpenIndex(null);
  }

  function updateProjectField(index, field, value) {
    setEditingProjects((prev) => {
      const next = [...prev.projects];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, projects: next };
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-lg font-bold text-slate-900">Add details that show you are well-rounded</p>
          <p className="text-sm text-slate-600">Add sections, edit content, and include them in resume preview.</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="builder-action-badge is-add"
        >
          + Add section
        </button>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        {sections.length ? (
          sections.map((section) => (
            <article key={section.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="p-4">
                <h4 className="text-xl font-bold text-slate-900">{section.title || "Additional Section"}</h4>
                {isCertSection(section) ? (
                  Array.isArray(section.items) && section.items.some((item) => String(item || "").trim()) ? (
                    <div className="mt-3 space-y-2">
                      {section.items.filter((item) => String(item || "").trim()).map((item, index) => {
                        const cert = parseCertItem(item);
                        return (
                          <div key={`${section.id}-${index}`} className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white">
                              <FaCircleCheck size={16} className="text-blue-500" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900">{cert.name}</p>
                              {cert.issuer && <p className="text-xs text-slate-600">{cert.issuer}</p>}
                              {(cert.issueMonth || cert.issueYear) && (
                                <p className="text-xs text-slate-500">Issued {[cert.issueMonth, cert.issueYear].filter(Boolean).join(" ")}</p>
                              )}
                              {cert.credentialId && (
                                <p className="mt-0.5 truncate text-xs text-slate-400">ID: {cert.credentialId}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No certifications added yet.</p>
                  )
                ) : isProjectSection(section) ? (
                  Array.isArray(section.items) && section.items.some((item) => String(item || "").trim()) ? (
                    <div className="mt-3 space-y-2">
                      {section.items.filter((item) => String(item || "").trim()).map((item, index) => {
                        const proj = parseProjectItem(item);
                        return (
                          <div key={`${section.id}-${index}`} className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">{proj.name}</p>
                              {proj.url && (
                                <span className="shrink-0 truncate text-xs text-blue-600">{proj.url}</span>
                              )}
                            </div>
                            {(proj.type || proj.year) && (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {[proj.type, proj.year].filter(Boolean).join(" • ")}
                              </p>
                            )}
                            {proj.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-600">{proj.description}</p>
                            )}
                            {proj.techStack && (
                              <p className="mt-1 text-xs text-slate-400">Tech: {proj.techStack}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No projects added yet.</p>
                  )
                ) : (
                  Array.isArray(section.items) && section.items.some((item) => String(item || "").trim()) ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                      {section.items.filter((item) => String(item || "").trim()).map((item, index) => (
                        <li key={`${section.id}-${index}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No details added yet.</p>
                  )
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2">
                <p className="text-sm text-emerald-700">Looks good</p>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  {isCertSection(section) ? (
                    <>
                      <button type="button" onClick={() => openEditCertSection(section, true)} className="builder-action-badge is-add is-compact">
                        Add
                      </button>
                      <button type="button" onClick={() => openEditCertSection(section)} className="builder-action-badge is-edit is-compact">
                        Edit
                      </button>
                    </>
                  ) : isProjectSection(section) ? (
                    <>
                      <button type="button" onClick={() => openEditProjectSection(section, true)} className="builder-action-badge is-add is-compact">
                        Add
                      </button>
                      <button type="button" onClick={() => openEditProjectSection(section)} className="builder-action-badge is-edit is-compact">
                        Edit
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => openEditSection(section, true)} className="builder-action-badge is-add is-compact">
                        Add
                      </button>
                      <button type="button" onClick={() => openEditSection(section)} className="builder-action-badge is-edit is-compact">
                        Edit
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => handleDeleteSection(section.id)} className="builder-action-badge is-remove is-compact">
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            No additional sections yet. Click "+ Add section" to start.
          </div>
        )}
      </div>

      {isAddModalOpen ? createPortal(
        <div className="builder-modal">
          <div className="builder-modal-panel max-w-4xl" role="dialog" aria-modal="true">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-900">Add sections</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
              >
                X
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {ADDITIONAL_PRESET_SECTIONS.map((preset) => {
                const checked = selectedPresetKeys.includes(preset.key);
                return (
                  <button
                    type="button"
                    key={preset.key}
                    onClick={() => togglePreset(preset.key)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                      checked ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-300 text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded border border-slate-400 text-sm">
                      {checked ? "x" : ""}
                    </span>
                    <span>{preset.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4">
              <label className="block text-sm font-semibold text-slate-700">New custom section</label>
              <input
                value={customSectionName}
                onChange={(event) => setCustomSectionName(event.target.value)}
                placeholder="e.g. Publications, Projects, Achievements"
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500"
              />
            </div>

            <div className="builder-modal-footer">
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-sm font-bold text-blue-600 hover:text-blue-700">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddSections}
                className="rounded-full bg-blue-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {editingSection ? createPortal(
        <div className="builder-modal">
          <div className="builder-modal-panel max-w-4xl" role="dialog" aria-modal="true">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-900">{editingSection.title || "Edit Section"}</h3>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
              >
                X
              </button>
            </div>
            <p className="mb-4 text-sm text-slate-500">Edit title and details for this section.</p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="mb-2 block text-sm font-bold text-slate-900">
                Section Title
              </label>
              <input
                value={editingSection.title}
                onChange={(event) => setEditingSection((prev) => ({ ...prev, title: event.target.value }))}
                className="mb-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
              />

              <div className="space-y-2">
                {editingSection.items.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      value={item}
                      onChange={(event) =>
                        setEditingSection((prev) => {
                          const next = [...prev.items];
                          next[index] = event.target.value;
                          return { ...prev, items: next };
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingSection((prev) => ({
                          ...prev,
                          items: prev.items.filter((_, i) => i !== index)
                        }))
                      }
                      className="builder-action-badge is-remove"
                      title="Delete row"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setEditingSection((prev) => ({ ...prev, items: [...prev.items, ""] }))}
                className="builder-action-badge is-add mt-4"
              >
                + Add another
              </button>

              <AdditionalSuggestionPanel
                sectionTitle={editingSection.title}
                headline={headline}
                onAdd={(item) =>
                  setEditingSection((prev) => ({ ...prev, items: [...prev.items, item] }))
                }
              />
            </div>

            <div className="builder-modal-footer">
              <button type="button" onClick={() => setEditingSection(null)} className="text-sm font-bold text-blue-600 hover:text-blue-700">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditSection}
                className="rounded-full bg-blue-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {editingCerts ? createPortal(
        <div className="builder-modal">
          <div className="builder-modal-panel max-w-xl" role="dialog" aria-modal="true">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-2xl font-extrabold text-slate-900">{editingCerts.title || "Certifications & Licenses"}</h3>
              <button
                type="button"
                onClick={() => setEditingCerts(null)}
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 text-slate-500 hover:bg-slate-50"
                aria-label="Close"
              >
                <FaXmark />
              </button>
            </div>
            <p className="mb-5 text-sm text-slate-500">Add your certifications and licenses. The issuing organization and date will appear on your resume.</p>

            <div className="space-y-4">
              {editingCerts.certs.map((cert, index) => (
                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Certification {index + 1}</p>
                    {editingCerts.certs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEditingCerts((prev) => ({ ...prev, certs: prev.certs.filter((_, i) => i !== index) }))}
                        className="text-xs font-semibold text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
                      <input
                        value={cert.name}
                        onChange={(e) => updateCertField(index, "name", e.target.value)}
                        placeholder="e.g. AWS Certified Developer – Associate"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Issuing Organization</label>
                      <input
                        value={cert.issuer}
                        onChange={(e) => updateCertField(index, "issuer", e.target.value)}
                        placeholder="e.g. Amazon Web Services, Udemy, Coursera"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Issue Month</label>
                        <select
                          value={cert.issueMonth}
                          onChange={(e) => updateCertField(index, "issueMonth", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                        >
                          <option value="">Month</option>
                          {CERT_MONTHS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Issue Year</label>
                        <input
                          value={cert.issueYear}
                          onChange={(e) => updateCertField(index, "issueYear", e.target.value)}
                          placeholder="e.g. 2025"
                          maxLength={4}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Credential ID <span className="font-normal text-slate-400">(optional)</span></label>
                      <input
                        value={cert.credentialId}
                        onChange={(e) => updateCertField(index, "credentialId", e.target.value)}
                        placeholder="e.g. UC-805e5dfb-4688-4e9c-bf6c-4b55e7dca93a"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Credential URL <span className="font-normal text-slate-400">(optional)</span></label>
                      <input
                        value={cert.credentialUrl}
                        onChange={(e) => updateCertField(index, "credentialUrl", e.target.value)}
                        placeholder="e.g. ude.my/UC-805e5dfb-..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setEditingCerts((prev) => ({ ...prev, certs: [...prev.certs, { ...EMPTY_CERT }] }))}
              className="builder-action-badge is-add mt-4"
            >
              + Add another certification
            </button>

            <AdditionalSuggestionPanel
              sectionTitle={editingCerts.title}
              headline={headline}
              onAdd={(item) =>
                setEditingCerts((prev) => ({
                  ...prev,
                  certs: [...prev.certs, { ...EMPTY_CERT, name: item }]
                }))
              }
            />

            <div className="builder-modal-footer">
              <button type="button" onClick={() => setEditingCerts(null)} className="text-sm font-bold text-blue-600 hover:text-blue-700">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCerts}
                className="rounded-full bg-blue-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {editingProjects ? createPortal(
        <div className="builder-modal">
          <div className="builder-modal-panel max-w-2xl" role="dialog" aria-modal="true">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-2xl font-extrabold text-slate-900">{editingProjects.title || "Projects"}</h3>
              <button
                type="button"
                onClick={() => { setEditingProjects(null); setPrewriteOpenIndex(null); }}
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 text-slate-500 hover:bg-slate-50"
                aria-label="Close"
              >
                <FaXmark />
              </button>
            </div>
            <p className="mb-5 text-sm text-slate-500">Add your projects with key details. All fields except the name are optional.</p>

            <div className="space-y-5">
              {editingProjects.projects.map((project, index) => (
                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Project {index + 1}</p>
                    {editingProjects.projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEditingProjects((prev) => ({ ...prev, projects: prev.projects.filter((_, i) => i !== index) }))}
                        className="text-xs font-semibold text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Project Name *</label>
                      <input
                        value={project.name}
                        onChange={(e) => updateProjectField(index, "name", e.target.value)}
                        placeholder="e.g. AI Resume Builder, E-Commerce Platform"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Project URL / Link <span className="font-normal text-slate-400">(optional)</span></label>
                      <input
                        value={project.url}
                        onChange={(e) => updateProjectField(index, "url", e.target.value)}
                        placeholder="e.g. github.com/username/project or live-demo.com"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Project Type</label>
                        <select
                          value={project.type}
                          onChange={(e) => updateProjectField(index, "type", e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                        >
                          <option value="">Select type…</option>
                          {PROJECT_TYPE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Year</label>
                        <input
                          value={project.year}
                          onChange={(e) => updateProjectField(index, "year", e.target.value)}
                          placeholder="e.g. 2025"
                          maxLength={4}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">Description</label>
                        <button
                          type="button"
                          onClick={() => setPrewriteOpenIndex(prewriteOpenIndex === index ? null : index)}
                          className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors ${
                            prewriteOpenIndex === index
                              ? "border-blue-400 bg-blue-50 text-blue-700"
                              : "border-slate-300 text-slate-500 hover:border-blue-300 hover:text-blue-600"
                          }`}
                        >
                          ✦ Prewrite
                        </button>
                      </div>
                      <RichTextEditor
                        value={project.description}
                        onChange={(val) => updateProjectField(index, "description", val)}
                        placeholder="What did you build? What problem did it solve? What was your role and impact?"
                        mode="bullets"
                        minHeight={110}
                      />
                      {prewriteOpenIndex === index && (
                        <ProjectPrewritePanel
                          headline={headline}
                          onAdd={(text) => {
                            const curr = String(editingProjects.projects[index].description || "").trim();
                            const li = `<li>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</li>`;
                            const next = curr.includes("<ul")
                              ? curr.replace(/<\/ul>(?![\s\S]*<\/ul>)/, `${li}</ul>`)
                              : curr ? `${curr}<ul>${li}</ul>` : `<ul>${li}</ul>`;
                            updateProjectField(index, "description", next);
                          }}
                          onRemove={(text) => {
                            const curr = String(editingProjects.projects[index].description || "");
                            const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                            const next = curr.replace(`<li>${esc}</li>`, "").replace(/<ul>\s*<\/ul>/g, "").trim();
                            updateProjectField(index, "description", next);
                          }}
                          onClose={() => setPrewriteOpenIndex(null)}
                        />
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Technologies Used <span className="font-normal text-slate-400">(optional)</span></label>
                      <input
                        value={project.techStack}
                        onChange={(e) => updateProjectField(index, "techStack", e.target.value)}
                        placeholder="e.g. React, Node.js, MongoDB, AWS, Docker"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                      />
                      {project.techStack && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {project.techStack.split(",").map((t) => t.trim()).filter(Boolean).map((tech, ti) => (
                            <span key={ti} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setEditingProjects((prev) => ({ ...prev, projects: [...prev.projects, { ...EMPTY_PROJECT }] }))}
              className="builder-action-badge is-add mt-4"
            >
              + Add another project
            </button>

            <AdditionalSuggestionPanel
              sectionTitle={editingProjects.title}
              headline={headline}
              onAdd={(item) =>
                setEditingProjects((prev) => ({
                  ...prev,
                  projects: [...prev.projects, { ...EMPTY_PROJECT, name: item }]
                }))
              }
            />

            <div className="builder-modal-footer">
              <button type="button" onClick={() => { setEditingProjects(null); setPrewriteOpenIndex(null); }} className="text-sm font-bold text-blue-600 hover:text-blue-700">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProjects}
                className="rounded-full bg-blue-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}
    </div>
  );
}

function RichTextEditor({ value, onChange, placeholder = "", mode = "paragraph", minHeight = 220, showEnhance = false }) {
  const quillRef = useRef(null);
  const editorValue = normalizeRichValue(value, mode);
  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          ["bold", "italic", "underline", "strike"],
          [{ header: [false, 2, 3, 4] }],
          [{ list: "bullet" }, { list: "ordered" }],
          [{ indent: "-1" }, { indent: "+1" }],
          ["blockquote", "link"],
          [{ align: [] }],
          ["clean"],
          ["undo", "redo"]
        ],
        handlers: {
          list(value) {
            const range = this.quill.getSelection(true);
            if (range) this.quill.setSelection(range);
            this.quill.format("list", value || false);
          },
          undo() {
            this.quill.history.undo();
          },
          redo() {
            this.quill.history.redo();
          }
        }
      },
      history: {
        delay: 500,
        maxStack: 100,
        userOnly: true
      }
    }),
    []
  );

  const formats = useMemo(
    () => ["header", "bold", "italic", "underline", "strike", "list", "bullet", "indent", "blockquote", "link", "align"],
    []
  );

  function handleChange(content, _delta, _source, editor) {
    const html = editor.getHTML();
    onChange(isEmptyRichHtml(html) ? "" : html);
  }

  function handleBlur() {
    const editor = quillRef.current?.getEditor();
    if (!editor) return;
    const html = editor.root.innerHTML;
    onChange(isEmptyRichHtml(html) ? "" : normalizeRichValue(html, mode));
  }

  return (
    <div className="builder-quill-editor" style={{ "--builder-editor-min-height": `${minHeight}px` }}>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={editorValue}
        onChange={handleChange}
        onBlur={handleBlur}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
      />
      {showEnhance ? (
        <button
          type="button"
          disabled
          className="mt-2 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500"
          title="Enhance with AI (coming soon)"
        >
          Enhance with AI
        </button>
      ) : null}
    </div>
  );
}

function normalizeRichValue(value, mode) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.includes("<")) return raw;

  const lines = raw.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  if (!lines.length) return "";

  if (mode === "bullets") {
    return `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;
  }

  return `<p>${lines.map((line) => escapeHtml(line)).join("<br/>")}</p>`;
}

function isEmptyRichHtml(value) {
  const raw = String(value || "").trim();
  if (!raw || raw === "<p><br></p>") return true;
  return !extractPlainText(raw).replace(/\u00a0/g, " ").trim();
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function Input({ label, value, onChange, disabled = false }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
      />
    </label>
  );
}

