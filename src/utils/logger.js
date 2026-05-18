import { Platform } from 'react-native';

const APP_NAME = 'EngineerConnect';
const SESSION_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const REDACT_KEYS = new Set([
  'password',
  'token',
  'access_token',
  'refresh_token',
  'authorization',
  'apiKey',
  'apikey',
  'secret',
]);

const isPlainObject = (value) => Boolean(value) && Object.prototype.toString.call(value) === '[object Object]';

export const maskEmail = (email) => {
  if (!email || typeof email !== 'string' || !email.includes('@')) return email || '';

  const [name, domain] = email.split('@');
  if (!name) return `***@${domain}`;

  return `${name[0]}***@${domain}`;
};

const sanitizeValue = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[MaxDepth]';

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      code: value.code,
      stack: value.stack,
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }

  if (isPlainObject(value)) {
    return Object.entries(value).reduce((acc, [key, entryValue]) => {
      if (REDACT_KEYS.has(key)) {
        acc[key] = '[REDACTED]';
        return acc;
      }

      acc[key] = sanitizeValue(entryValue, depth + 1);
      return acc;
    }, {});
  }

  return value;
};

const write = (level, scope, event, meta = {}) => {
  const payload = {
    ts: new Date().toISOString(),
    app: APP_NAME,
    sessionId: SESSION_ID,
    platform: Platform.OS,
    level,
    scope,
    event,
    ...sanitizeValue(meta),
  };

  const method = console[level] || console.log;
  method(`${APP_NAME} [${scope}] ${event}`, payload);
  return payload;
};

export const createLogger = (scope, defaults = {}) => ({
  trace: (event, meta) => write('log', scope, event, { ...defaults, ...meta }),
  debug: (event, meta) => write('debug', scope, event, { ...defaults, ...meta }),
  info: (event, meta) => write('info', scope, event, { ...defaults, ...meta }),
  warn: (event, meta) => write('warn', scope, event, { ...defaults, ...meta }),
  error: (event, meta) => write('error', scope, event, { ...defaults, ...meta }),
});

export const installGlobalErrorHandlers = () => {
  if (global.__ENGINEER_CONNECT_LOGGER_INSTALLED__) {
    return;
  }

  global.__ENGINEER_CONNECT_LOGGER_INSTALLED__ = true;
  const logger = createLogger('Global');

  if (global.ErrorUtils?.getGlobalHandler && global.ErrorUtils?.setGlobalHandler) {
    const previousHandler = global.ErrorUtils.getGlobalHandler();
    global.ErrorUtils.setGlobalHandler((error, isFatal) => {
      logger.error('uncaught_exception', { error, isFatal });
      if (previousHandler) {
        previousHandler(error, isFatal);
      }
    });
  }

  if (typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('unhandledrejection', (event) => {
      logger.error('unhandled_rejection', {
        reason: event?.reason instanceof Error ? event.reason : new Error(String(event?.reason || 'Unknown rejection')),
      });
    });
  }
};
