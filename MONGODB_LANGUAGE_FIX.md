# MongoDB Language Override Error Fix

## The Problem

The error `language override unsupported: eng` is a **MongoDB error**, not a Tesseract error. It occurs because MongoDB text indexes have language-specific options, and the `language` field in your document schema might be conflicting with MongoDB's text index language settings.

## The Fix

I've updated the models to explicitly specify `default_language: 'none'` for text indexes, which tells MongoDB not to use language-specific text indexing.

## Steps to Fix

### Option 1: Automatic Fix (Recommended)

Run the fix script:

```bash
cd server
node fix-indexes.js
```

This will:
- Drop existing text indexes
- Recreate them with correct options
- Fix the language override error

### Option 2: Manual Fix

1. **Connect to MongoDB:**
   ```bash
   mongosh document-search-ocr
   ```

2. **Drop existing text indexes:**
   ```javascript
   db.documents.dropIndex("title_text_tags_text")
   db.pages.dropIndex("text_text_rawText_text")
   ```

3. **Restart your server** - Mongoose will recreate indexes with new options

### Option 3: Recreate Database

If the above doesn't work:

```bash
# In MongoDB shell
use document-search-ocr
db.dropDatabase()
```

Then restart your server - it will recreate everything with correct indexes.

## What Changed

**Before:**
```javascript
documentSchema.index({ 
  title: 'text',
  tags: 'text'
});
```

**After:**
```javascript
documentSchema.index({ 
  title: 'text',
  tags: 'text'
}, {
  default_language: 'none' // Avoids language conflict
});
```

## Why This Happened

MongoDB text indexes support language-specific options for better text search. When you have a field named `language` in your schema, MongoDB might try to interpret it as a language parameter for text indexing, causing the conflict.

## Verify Fix

After running the fix:

1. **Restart server:**
   ```bash
   npm run dev
   ```

2. **Try uploading the test PDF again**

3. **Check server logs** - should see successful upload

## If Still Having Issues

1. **Check MongoDB version:**
   ```bash
   mongod --version
   ```

2. **Try Option 3** (recreate database)

3. **Check for existing indexes:**
   ```javascript
   // In MongoDB shell
   db.documents.getIndexes()
   db.pages.getIndexes()
   ```

The fix should resolve the "language override unsupported" error!

