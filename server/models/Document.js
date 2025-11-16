const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  originalFilename: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    required: true,
    enum: ['pdf', 'image']
  },
  mimeType: {
    type: String,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  uploader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  totalPages: {
    type: Number,
    default: 0
  },
  processedPages: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['uploaded', 'processing', 'completed', 'failed'],
    default: 'uploaded',
    index: true
  },
  ocrLanguage: {
    type: String,
    default: 'eng',
    index: true
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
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

// Text index for search (no language override since field is renamed to ocrLanguage)
documentSchema.index({ 
  title: 'text',
  tags: 'text'
}, {
  default_language: 'english'
  // No language_override - MongoDB defaults to looking for "language" field,
  // but we renamed it to "ocrLanguage", so no conflict
});

// Compound indexes
documentSchema.index({ uploader: 1, createdAt: -1 });
documentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Document', documentSchema);

