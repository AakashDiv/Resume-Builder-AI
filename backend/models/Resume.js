import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, maxlength: 120, default: "Untitled resume" },
    templateId: { type: String, trim: true, maxlength: 80, default: "" },
    // The builder's own shape (header, experience, education, ...), stored as-is.
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    designSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Plain-text version used by ATS score, tailoring, cover letters and job matching.
    plainText: { type: String, maxlength: 50000, default: "" },
    isPrimary: { type: Boolean, default: false }
  },
  { timestamps: true, minimize: false }
);

const Resume = mongoose.model("Resume", resumeSchema);

export default Resume;
