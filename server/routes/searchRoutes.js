const express = require("express");
const AppError = require("../utils/AppError");
const { extractFilters } = require("../services/extractFilters");
const { validateFilters } = require("../services/validateFilters");
const { searchProperties } = require("../services/propertySearch");
const { aiSearchLimiter } = require("../middleware/rateLimit");
const { tryUseAiCall } = require("../services/dailyCap");

const router = express.Router();
const MAX_SENTENCE_LENGTH = 300;

router.post("/ai", aiSearchLimiter, async (req, res, next) => {
  try {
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

    try {
      if (!tryUseAiCall()) {
        throw new Error("Daily AI limit reached");
      }
      const { raw } = await extractFilters(sentence);
      const checked = validateFilters(raw);
      filters = checked.filters;
      notApplied = checked.notApplied;
    } catch (aiError) {
      console.warn("AI step failed, using fallback:", aiError.message);
      usedAI = false;
    }

    const results = await searchProperties(filters);
    res
      .status(200)
      .json({ filtersApplied: filters, notApplied, results, usedAI });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
