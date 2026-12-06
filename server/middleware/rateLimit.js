const { rateLimit } = require("express-rate-limit");

const limit = Number(process.env.AI_RATE_LIMIT_PER_HOUR) || 10;

const aiSearchLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Too many AI searches from your network. Try again later, or use the filters.",
  },
});

module.exports = { aiSearchLimiter };
