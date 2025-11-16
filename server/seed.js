const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Document = require('./models/Document');
const Page = require('./models/Page');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr';

async function seed() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Document.deleteMany({});
    await Page.deleteMany({});
    console.log('Cleared existing data');

    // Create test user
    const user = new User({
      username: 'testuser',
      email: 'test@example.com',
      password: await bcrypt.hash('password123', 10),
      role: 'user'
    });
    await user.save();
    console.log('Created test user:', user.username);

    // Create sample documents
    const documents = [
      {
        title: 'Sample Invoice',
        originalFilename: 'invoice.pdf',
        fileType: 'pdf',
        mimeType: 'application/pdf',
        fileHash: 'sample-hash-1',
        fileSize: 102400,
        filePath: './temp/sample/invoice.pdf',
        uploader: user._id,
        tags: ['invoice', 'financial'],
        totalPages: 3,
        processedPages: 3,
        status: 'completed',
        language: 'eng'
      },
      {
        title: 'Contract Document',
        originalFilename: 'contract.pdf',
        fileType: 'pdf',
        mimeType: 'application/pdf',
        fileHash: 'sample-hash-2',
        fileSize: 204800,
        filePath: './temp/sample/contract.pdf',
        uploader: user._id,
        tags: ['contract', 'legal'],
        totalPages: 5,
        processedPages: 5,
        status: 'completed',
        language: 'eng'
      },
      {
        title: 'Receipt Image',
        originalFilename: 'receipt.jpg',
        fileType: 'image',
        mimeType: 'image/jpeg',
        fileHash: 'sample-hash-3',
        fileSize: 51200,
        filePath: './temp/sample/receipt.jpg',
        uploader: user._id,
        tags: ['receipt', 'expense'],
        totalPages: 1,
        processedPages: 1,
        status: 'completed',
        language: 'eng'
      }
    ];

    const createdDocs = [];
    for (const docData of documents) {
      const doc = new Document(docData);
      await doc.save();
      createdDocs.push(doc);
      console.log('Created document:', doc.title);

      // Create sample pages with OCR text
      const sampleTexts = [
        'This is a sample invoice document. It contains billing information and payment details.',
        'The contract document outlines the terms and conditions of the agreement.',
        'Receipt for purchase made on the specified date with total amount and items listed.'
      ];

      for (let i = 0; i < doc.totalPages; i++) {
        const page = new Page({
          documentId: doc._id,
          pageNumber: i + 1,
          text: sampleTexts[i % sampleTexts.length] + ` Page ${i + 1}.`,
          rawText: sampleTexts[i % sampleTexts.length] + ` Page ${i + 1}.`,
          confidence: 75 + Math.random() * 20, // Random confidence between 75-95
          language: doc.language,
          needsReview: Math.random() < 0.2, // 20% chance of needing review
          processingTime: 1000 + Math.random() * 2000,
          ocrParams: {
            language: doc.language,
            psm: 6,
            oem: 3
          }
        });
        await page.save();
      }
      console.log(`Created ${doc.totalPages} pages for ${doc.title}`);
    }

    console.log('\nSeed data created successfully!');
    console.log('\nTest credentials:');
    console.log('Email: test@example.com');
    console.log('Password: password123');
    console.log('\nTotal documents:', createdDocs.length);
    console.log('Total pages:', createdDocs.reduce((sum, doc) => sum + doc.totalPages, 0));

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();

