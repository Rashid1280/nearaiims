const express = require("express");
const AppError = require("../utils/AppError");
const { extractFilters } = require("../services/extractFilters");
const { validateFilters } = require("../services/validateFilters");
const { searchProperties } = require("../services/propertySearch");
const { aiSearchLimiter } = require("../middleware/rateLimit");
const { tryUseAiCall } = require("../services/dailyCap");
const { logAiSearch } = require("../services/aiLog");

const router = express.Router();
const MAX_SENTENCE_LENGTH = 300;

router.post("/ai", aiSearchLimiter, async (req, res, next) => {
  try {
    if (process.env.DEBUG_IP === "true") {
      console.log(
        "DEBUG_IP",
        JSON.stringify({
          ip: req.ip,
          ips: req.ips,
          xForwardedFor: req.headers["x-forwarded-for"],
        }),
      );
    }
    const sentence =
      typeof req.body?.sentence === "string" ? req.body.sentence.trim() : "";
    if (sentence === "" || sentence.length > MAX_SENTENCE_LENGTH) {
      return next(
        new AppError(
          `Type a search sentence of up to ${MAX_SENTENCE_LENGTH} characters`,
          400,
        ),
      );
    }

    let filters = {};
    let notApplied = [];
    let usedAI = true;
    let tokens = null;
    let failReason = null;
    const startedAt = Date.now();

    try {
      if (!tryUseAiCall()) {
        throw new Error("Daily AI limit reached");
      }
      const extracted = await extractFilters(sentence);
      tokens = extracted.tokens;
      const checked = validateFilters(extracted.raw);
      filters = checked.filters;
      notApplied = checked.notApplied;
    } catch (aiError) {
      usedAI = false;
      failReason = aiError.message.slice(0, 100);
    }
    const latencyMs = Date.now() - startedAt;

    const results = await searchProperties(filters);

    logAiSearch({
      sentence,
      usedAI,
      failReason,
      filters,
      notApplied,
      latencyMs,
      tokens,
      resultCount: results.length,
    });
    res
      .status(200)
      .json({ filtersApplied: filters, notApplied, results, usedAI });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
