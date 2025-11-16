const mongoose = require('mongoose');

const pageSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true,
    index: true
  },
  pageNumber: {
    type: Number,
    required: true
  },
  text: {
    type: String,
    required: [true, 'Text is required'],
    default: '',
    validate: {
      validator: function(v) {
        // Allow empty string but require the field to exist
        return v !== null && v !== undefined;
      },
      message: 'Text field must exist (can be empty string)'
    },
    index: 'text'
  },
  rawText: {
    type: String
  },
  confidence: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    index: true
  },
  wordConfidences: [{
    word: String,
    confidence: Number,
    bbox: {
      x0: Number,
      y0: Number,
      x1: Number,
      y1: Number
    }
  }],
  ocrLanguage: {
    type: String,
    default: 'eng'
  },
  imagePath: {
    type: String
  },
  thumbnailPath: {
    type: String
  },
  dimensions: {
    width: Number,
    height: Number
  },
  processingTime: {
    type: Number // in milliseconds
  },
  ocrParams: {
    language: String,
    psm: Number, // Page segmentation mode
    oem: Number  // OCR Engine mode
  },
  needsReview: {
    type: Boolean,
    default: false,
    index: true
  },
  manuallyCorrected: {
    type: Boolean,
    default: false
  },
  correctedText: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for document and page
pageSchema.index({ documentId: 1, pageNumber: 1 }, { unique: true });

// Text index for full-text search (language field is optional, not used for indexing)
pageSchema.index({ text: 'text', rawText: 'text' }, {
  default_language: 'english'
  // No language_override - MongoDB defaults to looking for "language" field,
  // but since we don't use it for text indexing, no conflict
});

// Index for low confidence pages
pageSchema.index({ documentId: 1, needsReview: 1, confidence: 1 });

module.exports = mongoose.model('Page', pageSchema);

