import mongoose from "mongoose";

const errorSchema = new mongoose.Schema(
  {
    error: String,
    context: String,
    summary: String,
    root_cause: String,
    possible_fixes: [String],
    severity: String,
    confidence: Number,
  },
  { timestamps: true }
);

// indexes
errorSchema.index({ error: 1 });
errorSchema.index({ error: "text" });

export const ErrorModel = mongoose.model("Error", errorSchema);