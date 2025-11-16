const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../index');
const User = require('../models/User');
const Document = require('../models/Document');
const Page = require('../models/Page');

describe('Search API', () => {
  let authToken;
  let userId;
  let documentId;

  beforeAll(async () => {
    // Create test user
    const user = new User({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    });
    await user.save();
    userId = user._id;

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });
    
    authToken = loginRes.body.token;

    // Create test document
    const doc = new Document({
      title: 'Test Document',
      originalFilename: 'test.pdf',
      fileType: 'pdf',
      mimeType: 'application/pdf',
      fileHash: 'test-hash',
      fileSize: 1024,
      filePath: './test.pdf',
      uploader: userId,
      totalPages: 1,
      processedPages: 1,
      status: 'completed'
    });
    await doc.save();
    documentId = doc._id;

    // Create test page
    const page = new Page({
      documentId: doc._id,
      pageNumber: 1,
      text: 'This is a test document with searchable text content.',
      rawText: 'This is a test document with searchable text content.',
      confidence: 90,
      language: 'eng'
    });
    await page.save();
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Document.deleteMany({});
    await Page.deleteMany({});
    await mongoose.connection.close();
  });

  describe('GET /api/search', () => {
    it('should require query parameter', async () => {
      const res = await request(app)
        .get('/api/search')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(400);
    });

    it('should return search results', async () => {
      const res = await request(app)
        .get('/api/search')
        .query({ q: 'test' })
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.results).toBeDefined();
    });
  });
});

