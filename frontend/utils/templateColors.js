/* The colours each template starts with. */
export function getTemplateColorDefaults(template) {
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

/* Settings with nothing to paint in a given design; their pickers are not shown. */
const NO_AREA = {
  headerBgColor: [1, 2, 3, 4, 5, 6, 8, 9, 10],
  sidebarBgColor: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  inverseTextColor: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  mutedTextColor: [1, 2, 5]
};
const ALSO_UNUSED = {
  "modern-professional-2": ["inverseTextColor"],
  "modern-professional-5": ["sidebarBgColor"],
  "creative-2": ["mutedTextColor"]
};

export function isColorSettingUsed(templateId, key) {
  const number = Number(String(templateId).match(/^ats-friendly-resume-(\d+)$/)?.[1]);
  if (number) return !NO_AREA[key]?.includes(number);
  return !ALSO_UNUSED[templateId]?.includes(key);
}
