/**
 * Logger utility using console with structured formatting.
 * Replace with Winston/Pino in production for log levels and transports.
 */

const isDev = process.env.NODE_ENV !== 'production';

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

const timestamp = () => new Date().toISOString();

const logger = {
  info: (message, meta = '') => {
    console.log(
      `${colors.gray}[${timestamp()}]${colors.reset} ${colors.green}INFO${colors.reset}  ${message}`,
      meta ? meta : ''
    );
  },

  warn: (message, meta = '') => {
    console.warn(
      `${colors.gray}[${timestamp()}]${colors.reset} ${colors.yellow}WARN${colors.reset}  ${message}`,
      meta ? meta : ''
    );
  },

  error: (message, meta = '') => {
    console.error(
      `${colors.gray}[${timestamp()}]${colors.reset} ${colors.red}ERROR${colors.reset} ${message}`,
      meta ? meta : ''
    );
  },

  debug: (message, meta = '') => {
    if (isDev) {
      console.log(
        `${colors.gray}[${timestamp()}]${colors.reset} ${colors.cyan}DEBUG${colors.reset} ${message}`,
        meta ? meta : ''
      );
    }
  },

  request: (method, url, status, duration) => {
    const color = status >= 500 ? colors.red : status >= 400 ? colors.yellow : colors.green;
    console.log(
      `${colors.gray}[${timestamp()}]${colors.reset} ${colors.magenta}HTTP${colors.reset}  ${method} ${url} ${color}${status}${colors.reset} ${colors.gray}${duration}ms${colors.reset}`
    );
  },
};

module.exports = logger;
