const express = require('express');
const Job = require('../models/Job');
const Document = require('../models/Document');
const { authenticate } = require('../middleware/auth');
const { getJobStatus, cancelJob, getQueueStats } = require('../services/queueService');
const logger = require('../utils/logger');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * Get all jobs for user's documents
 */
router.get('/', async (req, res) => {
  try {
    const {
      status,
      page = 1,
      limit = 10
    } = req.query;

    // Get user's documents
    const userDocs = await Document.find({ uploader: req.user._id }).select('_id');
    const docIds = userDocs.map(d => d._id);

    const query = { documentId: { $in: docIds } };
    if (status) query.status = status;

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .populate('documentId', 'title fileType')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Job.countDocuments(query);

    res.json({
      jobs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Get jobs error:', error);
    res.status(500).json({ message: 'Failed to fetch jobs' });
  }
});

/**
 * Get job by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('documentId', 'title fileType uploader');

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Check if user owns the document
    if (job.documentId.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get queue status if available
    let queueStatus = null;
    try {
      queueStatus = await getJobStatus(job._id.toString());
    } catch (error) {
      // Queue might not be available
    }

    res.json({
      job,
      queueStatus
    });
  } catch (error) {
    logger.error('Get job error:', error);
    res.status(500).json({ message: 'Failed to fetch job' });
  }
});

/**
 * Cancel job
 */
router.post('/:id/cancel', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('documentId', 'uploader');

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Check if user owns the document
    if (job.documentId.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update job status
    job.status = 'cancelled';
    await job.save();

    // Cancel in queue if available
    try {
      await cancelJob(job._id.toString());
    } catch (error) {
      // Queue might not be available
    }

    res.json({ message: 'Job cancelled', job });
  } catch (error) {
    logger.error('Cancel job error:', error);
    res.status(500).json({ message: 'Failed to cancel job' });
  }
});

/**
 * Get queue statistics
 */
router.get('/stats/queue', authenticate, async (req, res) => {
  try {
    const stats = await getQueueStats();
    res.json({ stats });
  } catch (error) {
    logger.error('Get queue stats error:', error);
    res.status(500).json({ message: 'Failed to get queue stats' });
  }
});

module.exports = router;

