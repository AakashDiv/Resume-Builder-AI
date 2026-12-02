import { getInitials } from "./previewUtils.js";

/* The user's photo, or their initials. Never a stock picture of someone else. */
export default function ResumePhoto({ src, name, style }) {
  const photo = String(src || "").trim();
  if (photo) return <img src={photo} alt="" style={style} />;

  return (
    <div
      style={{
        ...style,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e5e7eb",
        color: "#6b7280",
        fontSize: "34px",
        fontWeight: 700,
        boxSizing: "border-box"
      }}
    >
      {getInitials(name, "CV")}
    </div>
  );
}
