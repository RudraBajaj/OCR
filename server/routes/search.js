const express = require('express');
const Document = require('../models/Document');
const Page = require('../models/Page');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * Search documents and pages
 */
router.get('/', async (req, res) => {
  try {
    const {
      q, // search query
      page = 1,
      limit = 10,
      fileType,
      tag,
      minConfidence,
      dateFrom,
      dateTo,
      sortBy = 'relevance',
      documentId // search within specific document
    } = req.query;

    if (!q && !documentId) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const results = {
      documents: [],
      pages: [],
      total: 0
    };

    // Build document query
    const docQuery = { uploader: req.user._id };
    if (fileType) docQuery.fileType = fileType;
    if (tag) docQuery.tags = tag;
    if (dateFrom || dateTo) {
      docQuery.createdAt = {};
      if (dateFrom) docQuery.createdAt.$gte = new Date(dateFrom);
      if (dateTo) docQuery.createdAt.$lte = new Date(dateTo);
    }

    // Search in pages
    if (q) {
      // Get matching documents first
      const matchingDocs = documentId
        ? [documentId]
        : (await Document.find(docQuery).select('_id')).map(d => d._id);

      // Build page query with text search
      const pageQuery = {
        $text: { $search: q },
        documentId: documentId || { $in: matchingDocs }
      };

      if (minConfidence) {
        pageQuery.confidence = { $gte: parseFloat(minConfidence) };
      }

      // Search pages
      const pages = await Page.find(pageQuery, {
        score: { $meta: 'textScore' }
      })
        .sort(sortBy === 'relevance' ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
        .populate('documentId', 'title fileType tags createdAt')
        .limit(parseInt(limit))
        .skip(skip);

      // Get unique documents
      const docIds = [...new Set(pages.map(p => p.documentId._id.toString()))];
      const documents = await Document.find({
        _id: { $in: docIds },
        ...docQuery
      });

      // Count total
      const totalPages = await Page.countDocuments(pageQuery);

      results.pages = pages.map(page => ({
        id: page._id,
        pageNumber: page.pageNumber,
        text: page.text,
        confidence: page.confidence,
        document: {
          id: page.documentId._id,
          title: page.documentId.title,
          fileType: page.documentId.fileType,
          tags: page.documentId.tags
        },
        score: page.score
      }));

      results.documents = documents.map(doc => ({
        id: doc._id,
        title: doc.title,
        fileType: doc.fileType,
        tags: doc.tags,
        status: doc.status,
        createdAt: doc.createdAt
      }));

      results.total = totalPages;
    } else if (documentId) {
      // Get all pages for document
      const pages = await Page.find({
        documentId
      })
        .sort({ pageNumber: 1 })
        .limit(parseInt(limit))
        .skip(skip);

      const total = await Page.countDocuments({ documentId });

      results.pages = pages.map(page => ({
        id: page._id,
        pageNumber: page.pageNumber,
        text: page.text,
        confidence: page.confidence
      }));

      results.total = total;
    }

    res.json({
      query: q,
      results,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: results.total,
        pages: Math.ceil(results.total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Search error:', error);
    res.status(500).json({ message: 'Search failed', error: error.message });
  }
});

/**
 * Get pages needing review (low confidence)
 */
router.get('/review', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      minConfidence = 70
    } = req.query;

    // Get user's documents
    const userDocs = await Document.find({ uploader: req.user._id }).select('_id');
    const docIds = userDocs.map(d => d._id);

    const pages = await Page.find({
      documentId: { $in: docIds },
      $or: [
        { needsReview: true },
        { confidence: { $lt: parseFloat(minConfidence) } }
      ]
    })
      .sort({ confidence: 1, createdAt: -1 })
      .populate('documentId', 'title fileType')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Page.countDocuments({
      documentId: { $in: docIds },
      $or: [
        { needsReview: true },
        { confidence: { $lt: parseFloat(minConfidence) } }
      ]
    });

    res.json({
      pages: pages.map(p => ({
        id: p._id,
        pageNumber: p.pageNumber,
        text: p.text,
        confidence: p.confidence,
        document: {
          id: p.documentId._id,
          title: p.documentId.title,
          fileType: p.documentId.fileType
        }
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Get review pages error:', error);
    res.status(500).json({ message: 'Failed to fetch review pages' });
  }
});

/**
 * Advanced search with filters
 */
router.post('/advanced', async (req, res) => {
  try {
    const {
      query,
      filters = {},
      page = 1,
      limit = 10
    } = req.body;

    // Build query
    const searchQuery = {
      uploader: req.user._id
    };

    if (query) {
      searchQuery.$text = { $search: query };
    }

    // Apply filters
    if (filters.fileType) searchQuery.fileType = filters.fileType;
    if (filters.tags && filters.tags.length > 0) {
      searchQuery.tags = { $in: filters.tags };
    }
    if (filters.dateRange) {
      searchQuery.createdAt = {};
      if (filters.dateRange.from) {
        searchQuery.createdAt.$gte = new Date(filters.dateRange.from);
      }
      if (filters.dateRange.to) {
        searchQuery.createdAt.$lte = new Date(filters.dateRange.to);
      }
    }

    const documents = await Document.find(searchQuery, query ? {
      score: { $meta: 'textScore' }
    } : {})
      .sort(query ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Document.countDocuments(searchQuery);

    res.json({
      documents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Advanced search error:', error);
    res.status(500).json({ message: 'Advanced search failed' });
  }
});

module.exports = router;

