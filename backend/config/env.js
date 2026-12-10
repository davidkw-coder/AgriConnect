const dotenv = require('dotenv');
const path = require('node:path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function validateEnvironment() {
  if (!process.env.PORT) process.env.PORT = '5000';
  if (!process.env.NODE_ENV) process.env.NODE_ENV = 'development';
  if (!process.env.DB_HOST) process.env.DB_HOST = 'localhost';
  if (!process.env.DB_PORT) process.env.DB_PORT = '3306';

  const required = ['DB_USER', 'DB_NAME', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
      'Copy backend/.env.example to backend/.env and set the values for your local database and a strong JWT_SECRET.',
    );
  }
  if (Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes of random secret data');
  }
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  const dbPort = Number(process.env.DB_PORT);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }
  return {
    port,
    dbPort,
    nodeEnv: process.env.NODE_ENV,
    frontendOrigins: (process.env.FRONTEND_ORIGINS || '')
      .split(',').map((origin) => origin.trim()).filter(Boolean),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  };
}

module.exports = { validateEnvironment };
