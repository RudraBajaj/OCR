const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true
  },
  jobType: {
    type: String,
    enum: ['ocr', 're-ocr', 'preprocessing'],
    default: 'ocr',
    index: true
  },
  status: {
    type: String,
    enum: ['queued', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'queued',
    index: true
  },
  priority: {
    type: Number,
    default: 0,
    index: true
  },
  currentPage: {
    type: Number,
    default: 0
  },
  totalPages: {
    type: Number,
    required: true
  },
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  language: {
    type: String,
    default: 'eng'
  },
  ocrParams: {
    language: String,
    psm: Number,
    oem: Number
  },
  error: {
    message: String,
    stack: String,
    pageNumber: Number
  },
  startedAt: {
    type: Date
  },
  completedAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound indexes
jobSchema.index({ status: 1, priority: -1, createdAt: 1 });
jobSchema.index({ documentId: 1, status: 1 });

module.exports = mongoose.model('Job', jobSchema);

