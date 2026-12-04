import mongoose from "mongoose";

/* A user's search with the jobs it showed. MongoDB deletes it once `expiresAt` passes. */
const searchHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  key: { type: String, required: true }, // repeating a search replaces its entry
  role: { type: String, default: "" },
  location: { type: String, default: "" },
  timeFilter: { type: String, default: "" },
  platforms: { type: [String], default: [] },
  jobs: { type: [mongoose.Schema.Types.Mixed], default: [] },
  jobCount: { type: Number, default: 0 },
  hiddenCount: { type: Number, default: 0 },
  fetchedAt: { type: Date, required: true }, // when the job sites were actually asked
  searchedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});

searchHistorySchema.index({ userId: 1, key: 1 }, { unique: true });
searchHistorySchema.index({ userId: 1, searchedAt: -1 });

export default mongoose.model("SearchHistory", searchHistorySchema);
