const { registerAs } = require('@nestjs/config');
const { AmLogLevel } = require('@prisma/client'); // <-- the offending top-of-file import

module.exports = registerAs('logger', () => ({
  level: process.env.LOG_LEVEL || AmLogLevel.INFO,
}));
