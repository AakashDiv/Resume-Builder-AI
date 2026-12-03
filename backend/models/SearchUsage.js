import mongoose from "mongoose";

/* Paid searches made by one user on one day. Old rows delete themselves. */
const searchUsageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  count: { type: Number, default: 0 },
  emptyRefunds: { type: Number, default: 0 }, // searches that found nothing and were not counted
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});

searchUsageSchema.index({ userId: 1, day: 1 }, { unique: true });

export default mongoose.model("SearchUsage", searchUsageSchema);
