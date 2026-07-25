import rateLimit from 'express-rate-limit';

export const publicLeadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 public lead submissions per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many lead submissions from this IP. Please try again after 15 minutes.',
      code: 'TOO_MANY_REQUESTS'
    }
  }
});
