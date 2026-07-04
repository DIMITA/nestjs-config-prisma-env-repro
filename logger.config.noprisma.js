const { registerAs } = require('@nestjs/config');

// Variant WITHOUT the @prisma/client import.
module.exports = registerAs('logger', () => ({
  level: process.env.LOG_LEVEL,
}));
