const Queue = require('bull');
const Redis = require('redis');
const logger = require('../utils/logger');
const { processOCRJob } = require('./jobProcessor');

// Store io instance globally
let globalIo = null;

function setGlobalIo(io) {
  globalIo = io;
  global.io = io; // Also set on global for compatibility
}

let ocrQueue = null;

/**
 * Initialize job queue
 */
async function initializeQueue() {
  // Check if Redis is explicitly disabled
  if (process.env.REDIS_ENABLED === 'false') {
    logger.info('Redis disabled by configuration, queue will process jobs directly');
    ocrQueue = null;
    return;
  }

  // Check if Redis is enabled (after initialization)
  const { isRedisEnabled } = require('../config/redis');
  
  // Wait a bit for Redis to initialize if it's still connecting
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  if (!isRedisEnabled()) {
    logger.warn('Redis not available, queue will process jobs directly (without queuing)');
    ocrQueue = null;
    return;
  }

  try {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) {
          logger.warn('Redis connection failed, queue will process jobs directly');
          ocrQueue = null;
          return null; // Stop retrying
        }
        return Math.min(times * 50, 1000);
      },
      enableReadyCheck: false, // Don't wait for ready
      lazyConnect: true, // Connect on first use
    };

    ocrQueue = new Queue('ocr-processing', {
      redis: redisConfig,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 1000
        },
        removeOnFail: {
          age: 24 * 3600 // Keep failed jobs for 24 hours
        }
      }
    });

    // Handle connection errors
    ocrQueue.on('error', (error) => {
      logger.warn('Queue Redis error:', error.message);
      logger.warn('Continuing without queue - jobs will process directly');
      ocrQueue = null;
    });

    // Process jobs
    ocrQueue.process(parseInt(process.env.OCR_CONCURRENT_JOBS) || 3, async (job) => {
      logger.info(`Processing OCR job ${job.id} for document ${job.data.documentId}`);
      return await processOCRJob(job);
    });

    // Event handlers
    ocrQueue.on('completed', (job, result) => {
      logger.info(`OCR job ${job.id} completed`);
    });

    ocrQueue.on('failed', (job, err) => {
      logger.error(`OCR job ${job.id} failed:`, err);
    });

    ocrQueue.on('stalled', (job) => {
      logger.warn(`OCR job ${job.id} stalled`);
    });

    // Try to connect (but don't fail if it doesn't)
    try {
      await ocrQueue.client.ping();
      logger.info('Job queue initialized with Redis');
    } catch (pingError) {
      logger.warn('Queue Redis ping failed, will process jobs directly:', pingError.message);
      ocrQueue = null;
    }
  } catch (error) {
    logger.error('Queue initialization error:', error.message);
    // Continue without Redis queue - will use in-memory processing
    logger.warn('Continuing without Redis queue - jobs will process directly');
    ocrQueue = null;
  }
}

/**
 * Add OCR job to queue
 */
async function addOCRJob(documentId, options = {}) {
  if (!ocrQueue) {
    logger.warn('Queue not initialized, job will be processed directly');
    // Fallback: process directly if queue not available
    const { processOCRJob } = require('./jobProcessor');
    const job = {
      id: `direct-${Date.now()}`,
      data: { documentId, ...options }
    };
    // Process in background
    processOCRJob(job).catch(err => {
      logger.error('Direct job processing error:', err);
    });
    return { id: job.id, data: job.data };
  }

  const job = await ocrQueue.add({
    documentId,
    ...options
  }, {
    priority: options.priority || 0,
    jobId: `doc-${documentId}`
  });

  logger.info(`Added OCR job ${job.id} for document ${documentId}`);
  return job;
}

/**
 * Get job status
 */
async function getJobStatus(jobId) {
  if (!ocrQueue) {
    return null;
  }

  const job = await ocrQueue.getJob(jobId);
  if (!job) {
    return null;
  }

  const state = await job.getState();
  const progress = job.progress();
  const result = await job.finished().catch(() => null);

  return {
    id: job.id,
    state,
    progress,
    data: job.data,
    result,
    failedReason: job.failedReason
  };
}

/**
 * Cancel job
 */
async function cancelJob(jobId) {
  if (!ocrQueue) {
    return false;
  }

  const job = await ocrQueue.getJob(jobId);
  if (!job) {
    return false;
  }

  await job.remove();
  return true;
}

/**
 * Get queue statistics
 */
async function getQueueStats() {
  if (!ocrQueue) {
    return {
      message: 'Queue not available (Redis not connected)',
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
      delayed: 0
    };
  }

  try {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      ocrQueue.getWaitingCount(),
      ocrQueue.getActiveCount(),
      ocrQueue.getCompletedCount(),
      ocrQueue.getFailedCount(),
      ocrQueue.getDelayedCount()
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      delayed
    };
  } catch (error) {
    logger.warn('Failed to get queue stats:', error.message);
    return null;
  }
}

module.exports = {
  initializeQueue,
  addOCRJob,
  getJobStatus,
  cancelJob,
  getQueueStats,
  getQueue: () => ocrQueue,
  setGlobalIo
};

