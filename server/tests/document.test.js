const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../index');
const User = require('../models/User');
const Document = require('../models/Document');

describe('Document API', () => {
  let authToken;
  let userId;

  beforeAll(async () => {
    // Create test user and get token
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
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Document.deleteMany({});
    await mongoose.connection.close();
  });

  describe('GET /api/documents', () => {
    it('should return empty list for new user', async () => {
      const res = await request(app)
        .get('/api/documents')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.documents).toEqual([]);
    });
  });

  describe('POST /api/documents/upload', () => {
    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/documents/upload');

      expect(res.statusCode).toBe(401);
    });

    // Note: File upload test would require actual file or mock
  });
});

