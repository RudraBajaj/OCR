// Script to drop and recreate indexes to fix language override error
const mongoose = require('mongoose');
require('dotenv').config();

const Document = require('./models/Document');
const Page = require('./models/Page');

async function fixIndexes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr');
    console.log('Connected to MongoDB');

    // Drop existing text indexes
    try {
      await Document.collection.dropIndex('title_text_tags_text');
      console.log('Dropped old Document text index');
    } catch (e) {
      console.log('No existing Document text index to drop');
    }

    try {
      await Page.collection.dropIndex('text_text_rawText_text');
      console.log('Dropped old Page text index');
    } catch (e) {
      console.log('No existing Page text index to drop');
    }

    // Drop all existing text indexes first
    try {
      const pageIndexes = await Page.collection.indexes();
      for (const index of pageIndexes) {
        if (index.key && index.key._fts) {
          try {
            await Page.collection.dropIndex(index.name);
            console.log(`Dropped Page index: ${index.name}`);
          } catch (e) {
            // Index might not exist or already dropped
            console.log(`Could not drop Page index ${index.name}: ${e.message}`);
          }
        }
      }
    } catch (e) {
      console.log('No Page text indexes to drop');
    }
    
    // Also try dropping by name in case some were missed
    const knownPageIndexNames = ['text_text', 'text_text_rawText_text'];
    for (const indexName of knownPageIndexNames) {
      try {
        await Page.collection.dropIndex(indexName);
        console.log(`Dropped Page index: ${indexName}`);
      } catch (e) {
        // Index might not exist
      }
    }
    
    // List all remaining indexes to debug
    console.log('\nRemaining Page indexes:');
    const remainingIndexes = await Page.collection.indexes();
    for (const idx of remainingIndexes) {
      if (idx.key && idx.key._fts) {
        console.log(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
      }
    }
    
    // Force drop any remaining text indexes
    for (const idx of remainingIndexes) {
      if (idx.key && idx.key._fts && idx.name !== '_id_') {
        try {
          await Page.collection.dropIndex(idx.name);
          console.log(`Force dropped: ${idx.name}`);
        } catch (e) {
          console.log(`Could not force drop ${idx.name}: ${e.message}`);
        }
      }
    }

    // Recreate indexes with correct options (no language override since field renamed)
    await Document.collection.createIndex(
      { title: 'text', tags: 'text' },
      { 
        default_language: 'english',
        name: 'title_text_tags_text' 
        // No language_override - MongoDB will look for "language" field by default,
        // but we renamed it to "ocrLanguage", so no conflict
      }
    );
    console.log('Created new Document text index');

    await Page.collection.createIndex(
      { text: 'text', rawText: 'text' },
      { 
        default_language: 'english',
        name: 'text_text_rawText_text' 
        // No language_override - MongoDB will look for "language" field by default,
        // but since we don't use it for text indexing, no conflict
      }
    );
    console.log('Created new Page text index');

    console.log('\n✅ Indexes fixed successfully!');
    console.log('You can now try uploading documents again.');
    
    process.exit(0);
  } catch (error) {
    console.error('Error fixing indexes:', error);
    process.exit(1);
  }
}

fixIndexes();

