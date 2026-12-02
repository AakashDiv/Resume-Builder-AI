import mongoose from "mongoose";

/* One saved JSearch answer per unique search. MongoDB deletes it once `expiresAt` passes. */
const jobSearchCacheSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  jobs: { type: [mongoose.Schema.Types.Mixed], default: [] },
  fetchedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});

export default mongoose.model("JobSearchCache", jobSearchCacheSchema);
