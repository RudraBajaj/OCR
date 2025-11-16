# Fix MongoDB Language Override Error

## The Problem

MongoDB is interpreting the `language` field as a text index language override, causing: `language override unsupported: eng`

## The Solution

I've made two key fixes:
1. **Renamed `language` to `ocrLanguage`** in the Document model (avoids MongoDB conflict)
2. **Updated all code references** to use `ocrLanguage`

## Fix Options

### Option 1: Drop Database (Fastest & Most Reliable) ⭐ RECOMMENDED

This is the cleanest solution:

```bash
cd server
node fix-indexes-final.js
```

This will:
- Drop the entire database
- Recreate it with correct indexes
- Fix the language conflict

**Note:** You'll need to register a new user account after this.

### Option 2: Manual MongoDB Fix

If you want to keep existing data:

```bash
# Connect to MongoDB
mongosh document-search-ocr

# Drop all text indexes
db.documents.dropIndex("title_text_tags_text")
db.pages.dropIndex("text_text")
db.pages.dropIndex("text_text_rawText_text")

# Exit MongoDB
exit

# Restart your server
npm run dev
```

The server will recreate indexes automatically when it starts.

### Option 3: Keep Existing Data (Advanced)

If you have important data you want to keep:

1. **Export your data:**
   ```bash
   mongodump --db=document-search-ocr --out=./backup
   ```

2. **Drop and recreate database:**
   ```bash
   cd server
   node fix-indexes-final.js
   ```

3. **Restore your data:**
   ```bash
   mongorestore --db=document-search-ocr ./backup/document-search-ocr
   ```

4. **Update existing documents:**
   ```bash
   mongosh document-search-ocr
   db.documents.updateMany({}, {$rename: {"language": "ocrLanguage"}})
   exit
   ```

## What Changed

1. **Document Model** (`server/models/Document.js`):
   - `language` → `ocrLanguage`

2. **All Code References**:
   - `document.language` → `document.ocrLanguage`
   - Updated in: `routes/documents.js`, `services/jobProcessor.js`, `client/src/pages/DocumentDetail.js`

3. **Text Indexes**:
   - Set `default_language: 'english'`
   - No `language_override` (MongoDB will look for "language" field, but we renamed it, so no conflict)

## Test the Fix

After fixing:

1. **Restart server:**
   ```bash
   npm run dev
   ```

2. **Register a new user** (if you dropped the database)

3. **Upload test PDF:**
   - Go to: http://localhost:3000
   - Upload: `test-files/test-document.pdf`
   - Should work without the language error!

## Why This Happened

MongoDB text indexes support a `language_override` option that looks for a field named "language" in each document to determine the language for text indexing. When you have a field called `language` with value "eng", MongoDB tries to use it, but "eng" is not a valid MongoDB text index language code (it expects codes like "english", "spanish", or ISO codes like "en", "es").

By renaming the field to `ocrLanguage`, MongoDB won't find a "language" field, so it won't try to use it for text indexing.

## Need Help?

If you still see errors:
1. Check MongoDB logs
2. Verify indexes were dropped: `mongosh document-search-ocr` → `db.documents.getIndexes()`
3. Restart MongoDB service
4. Try Option 1 (drop database)

