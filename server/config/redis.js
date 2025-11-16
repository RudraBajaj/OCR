const Redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;
let redisEnabled = false;

const initializeRedis = async () => {
  // Check if Redis is enabled (optional)
  if (process.env.REDIS_ENABLED === 'false') {
    logger.info('Redis disabled by configuration');
    return;
  }

  try {
    redisClient = Redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      socket: {
        reconnectStrategy: false, // Don't auto-reconnect
        connectTimeout: 3000, // 3 second timeout
      },
      // Suppress connection errors
      disableOfflineQueue: true,
    });

    // Suppress error events - we'll handle connection failures ourselves
    redisClient.on('error', (err) => {
      // Silently handle - don't log every connection attempt
      redisEnabled = false;
    });

    redisClient.on('connect', () => {
      logger.info('Redis Client Connected');
      redisEnabled = true;
    });

    redisClient.on('ready', () => {
      logger.info('Redis Client Ready');
      redisEnabled = true;
    });

    // Try to connect with timeout, but don't throw if it fails
    try {
      await Promise.race([
        redisClient.connect(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Redis connection timeout')), 3000)
        ),
      ]);
      
      redisEnabled = true;
      logger.info('Redis initialized successfully');
    } catch (connectError) {
      // Connection failed - this is expected if Redis is not running
      logger.info('Redis not available, continuing without Redis (this is OK)');
      redisClient = null;
      redisEnabled = false;
    }
  } catch (error) {
    // If client creation itself fails
    logger.info('Redis not available, continuing without Redis:', error.message);
    redisClient = null;
    redisEnabled = false;
    // Continue without Redis - some features will be limited
  }
};

const getRedisClient = () => {
  return redisEnabled ? redisClient : null;
};

const isRedisEnabled = () => {
  return redisEnabled && redisClient !== null;
};

module.exports = { initializeRedis, getRedisClient, isRedisEnabled };

