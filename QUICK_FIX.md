# Quick Fix for MongoDB Language Error

## The Problem

MongoDB is interpreting the `language` field as a text index language override parameter, causing the error: `language override unsupported: eng`

## The Solution

I've made two changes:
1. **Renamed `language` to `ocrLanguage`** in Document model (to avoid conflict)
2. **Updated text indexes** to disable language override

## Quick Fix Steps

### Step 1: Drop Existing Indexes

```bash
# Connect to MongoDB
mongosh document-search-ocr

# Drop problematic indexes
db.documents.dropIndex("title_text_tags_text")
db.pages.dropIndex("text_text")
db.pages.dropIndex("text_text_rawText_text")

# Exit
exit
```

### Step 2: Restart Server

The server will automatically recreate indexes with correct options:

```bash
# Stop server (Ctrl+C)
# Restart
npm run dev
```

### Step 3: Try Upload Again

Upload the test PDF: `test-files/test-document.pdf`

## Alternative: Recreate Database

If above doesn't work:

```bash
# In MongoDB shell
use document-search-ocr
db.dropDatabase()
```

Then restart server - it will recreate everything fresh.

## What Was Changed

1. **Document model**: `language` → `ocrLanguage`
2. **Text indexes**: Added `language_override: null` to disable language override
3. **All references**: Updated to use `ocrLanguage`

## Test PDF

Your test PDF is ready at: `test-files/test-document.pdf`

Try uploading it after fixing the indexes!

