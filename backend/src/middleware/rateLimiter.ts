import rateLimit from 'express-rate-limit';

export const ingestionRateLimiter = rateLimit({
  windowMs: 1000,
  limit: 12000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many signals. Rate limit exceeded.' }
});
