// Simple script to drop and recreate indexes
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Page = require('./models/Page');

async function fixIndexes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB');

    // Get all indexes
    const docIndexes = await Document.collection.indexes();
    const pageIndexes = await Page.collection.indexes();
    
    console.log('\nDropping all text indexes...');
    
    // Drop Document text indexes
    for (const idx of docIndexes) {
      if (idx.key && idx.key._fts && idx.name !== '_id_') {
        try {
          await Document.collection.dropIndex(idx.name);
          console.log(`✓ Dropped Document index: ${idx.name}`);
        } catch (e) {
          console.log(`  Could not drop ${idx.name}: ${e.message}`);
        }
      }
    }
    
    // Drop Page text indexes
    for (const idx of pageIndexes) {
      if (idx.key && idx.key._fts && idx.name !== '_id_') {
        try {
          await Page.collection.dropIndex(idx.name);
          console.log(`✓ Dropped Page index: ${idx.name}`);
        } catch (e) {
          console.log(`  Could not drop ${idx.name}: ${e.message}`);
        }
      }
    }
    
    // Wait a moment for indexes to be fully dropped
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('\nCreating new indexes...');
    
    // Create Document text index
    try {
      await Document.collection.createIndex(
        { title: 'text', tags: 'text' },
        { default_language: 'english', name: 'title_text_tags_text' }
      );
      console.log('✓ Created Document text index');
    } catch (e) {
      console.error('✗ Failed to create Document index:', e.message);
    }
    
    // Create Page text index
    try {
      await Page.collection.createIndex(
        { text: 'text', rawText: 'text' },
        { default_language: 'english', name: 'text_text_rawText_text' }
      );
      console.log('✓ Created Page text index');
    } catch (e) {
      console.error('✗ Failed to create Page index:', e.message);
    }

    console.log('\n✅ Done!');
    console.log('Note: The language field was renamed to ocrLanguage to avoid MongoDB conflicts.');
    console.log('You can now try uploading documents again.');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

fixIndexes();

