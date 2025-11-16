// Final fix: Drop database and let Mongoose recreate everything
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Page = require('./models/Page');

async function fixIndexes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB');

    console.log('⚠️  WARNING: This will drop the entire database!');
    console.log('All documents, pages, and users will be deleted.');
    console.log('This is the most reliable way to fix the index conflict.\n');
    
    // Drop the entire database
    await mongoose.connection.db.dropDatabase();
    console.log('✓ Dropped database');
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('\nCreating fresh indexes...');
    
    // Create indexes by calling model initialization
    // Mongoose will create indexes when models are loaded
    await Document.createCollection();
    await Page.createCollection();
    
    // Manually create the indexes
    await Document.collection.createIndex(
      { title: 'text', tags: 'text' },
      { default_language: 'english', name: 'title_text_tags_text' }
    );
    console.log('✓ Created Document text index');
    
    await Page.collection.createIndex(
      { text: 'text', rawText: 'text' },
      { default_language: 'english', name: 'text_text_rawText_text' }
    );
    console.log('✓ Created Page text index');
    
    // Create other indexes
    await Document.collection.createIndex({ uploader: 1, createdAt: -1 });
    await Document.collection.createIndex({ status: 1, createdAt: -1 });
    await Page.collection.createIndex({ documentId: 1, pageNumber: 1 }, { unique: true });
    await Page.collection.createIndex({ documentId: 1, needsReview: 1, confidence: 1 });
    
    console.log('✓ Created all other indexes');

    console.log('\n✅ Database recreated successfully!');
    console.log('The language field conflict is resolved.');
    console.log('You can now try uploading documents again.');
    console.log('\nNote: You will need to register a new user account.');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

fixIndexes();

