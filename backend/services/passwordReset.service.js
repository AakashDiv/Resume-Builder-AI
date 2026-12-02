import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { sendEmail } from "./emailService.js";

const SALT_ROUNDS = 12;
const VALID_MINUTES = 30;

const hash = (token) => createHash("sha256").update(token).digest("hex");

/* Always resolves the same way, so nobody can find out which emails have accounts. */
export async function requestPasswordReset(email) {
  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) return;

  const token = randomBytes(32).toString("hex");
  // Only the hash is stored: a copy of the database cannot be used to reset passwords.
  user.passwordResetHash = hash(token);
  user.passwordResetExpires = new Date(Date.now() + VALID_MINUTES * 60 * 1000);
  await user.save();

  // Built from configuration, never from request headers.
  const link = `${env.clientBaseUrl.replace(/\/$/, "")}/reset-password?token=${token}`;

  if (!env.emailEnabled) {
    if (env.nodeEnv === "development") console.log(`[password-reset] Email is off. Reset link for local testing: ${link}`);
    else console.warn("[password-reset] Email is not configured, so no reset link could be sent.");
    return;
  }

  sendEmail({
    to: user.email,
    subject: "Reset your password",
    text: `Open this link within ${VALID_MINUTES} minutes to choose a new password:\n${link}\n\nIf you did not ask for this, ignore this email.`,
    html: `<p>Open this link within ${VALID_MINUTES} minutes to choose a new password:</p><p><a href="${link}">Reset password</a></p><p>If you did not ask for this, ignore this email.</p>`
  }).catch((error) => console.warn("[password-reset] Email failed:", error.message));
}

export async function resetPassword(token, password) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // One atomic step, so a link works only once.
  const user = await User.findOneAndUpdate(
    { passwordResetHash: hash(String(token)), passwordResetExpires: { $gt: new Date() } },
    { $set: { password: passwordHash, passwordChangedAt: new Date() }, $unset: { passwordResetHash: 1, passwordResetExpires: 1 } }
  );
  if (!user) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
}
