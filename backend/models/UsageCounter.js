import mongoose from "mongoose";

/* How often one user ran one limited feature in one day or month. Old rows delete themselves. */
const usageCounterSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  feature: { type: String, required: true },
  period: { type: String, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});

usageCounterSchema.index({ userId: 1, feature: 1, period: 1 }, { unique: true });

export default mongoose.model("UsageCounter", usageCounterSchema);
