import { analyzeWithAI } from "./error.service.js";
import { ErrorModel } from "./error.model.js";

// POST /analyze-error
export async function analyzeError(request, reply) {
  try {
    const { error, context } = request.body;

    if (!error) {
      return reply.status(400).send({
        success: false,
        message: "Error is required",
      });
    }

    const normalizedError = error.trim().toLowerCase();

    // cache check
    const existing = await ErrorModel.findOne({ error: normalizedError });

    if (existing) {
      return reply.send({
        success: true,
        source: "cache",
        data: existing,
      });
    }

    const aiResponse = await analyzeWithAI(error, context);

    const cleanData = {
      summary: aiResponse.summary || "No summary",
      root_cause: aiResponse.root_cause || "Unknown",
      possible_fixes: Array.isArray(aiResponse.possible_fixes)
        ? aiResponse.possible_fixes
        : [],
      severity: ["low", "medium", "high"].includes(
        (aiResponse.severity || "").toLowerCase()
      )
        ? aiResponse.severity.toLowerCase()
        : "low",
      confidence:
        typeof aiResponse.confidence === "number"
          ? aiResponse.confidence
          : 50,
    };

    const saved = await ErrorModel.create({
      error: normalizedError,
      context,
      ...cleanData,
    });

    return reply.send({
      success: true,
      source: "ai",
      data: saved,
    });

  } catch (err) {
    request.log.error(err);

    return reply.status(500).send({
      success: false,
      message: "Internal Server Error",
    });
  }
}

// GET /errors
export async function getErrors(request, reply) {
  try {
    const { severity, search, page = 1, limit = 10 } = request.query;

    const query = {};

    if (severity) query.severity = severity;
    if (search)
      query.error = { $regex: search.toLowerCase(), $options: "i" };

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      ErrorModel.find(query).skip(skip).limit(Number(limit)),
      ErrorModel.countDocuments(query),
    ]);

    return { success: true, total, data };

  } catch (err) {
    return reply.status(500).send({ success: false });
  }
}

// GET /errors/stats
export async function getErrorStats(request, reply) {
  try {
    const total = await ErrorModel.countDocuments();

    const severityStats = await ErrorModel.aggregate([
      { $group: { _id: "$severity", count: { $sum: 1 } } },
    ]);

    const bySeverity = { low: 0, medium: 0, high: 0 };
    severityStats.forEach((s) => (bySeverity[s._id] = s.count));

    const mostCommon = await ErrorModel.aggregate([
      { $group: { _id: "$error", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    return {
      success: true,
      data: {
        total,
        by_severity: bySeverity,
        most_common: mostCommon,
      },
    };

  } catch (err) {
    return reply.status(500).send({ success: false });
  }
}