# PDF Conversion Fix for Windows

## The Problem

Search isn't working because **documents aren't being processed**. PDF conversion is failing because `poppler-utils` is not installed on Windows.

## Quick Fix Options

### Option 1: Install Poppler for Windows (Recommended) ⭐

1. **Download Poppler for Windows:**
   - Go to: https://github.com/oschwartz10612/poppler-windows/releases/
   - Download the latest release (e.g., `Release-23.11.0-0.zip`)

2. **Extract and Add to PATH:**
   - Extract to `C:\poppler` (or any location)
   - Add `C:\poppler\Library\bin` to your Windows PATH
   - Restart your terminal/server

3. **Verify Installation:**
   ```bash
   pdftoppm -v
   ```

4. **Restart Server and Process Documents:**
   ```bash
   # Restart server
   npm run dev
   
   # Process pending documents
   cd server
   node process-pending-docs.js
   ```

### Option 2: Use Image Files Instead

If you can't install poppler:
- Convert PDFs to images (PNG/JPG) first
- Upload the images instead
- OCR will work directly on images

### Option 3: Install pdfjs-dist Package (Alternative)

I've updated the code to try using `pdfjs-dist` as a fallback, but it requires `canvas` package which has native dependencies.

```bash
cd server
npm install pdfjs-dist canvas
```

Then restart and process documents again.

## Why This Happened

- PDFs need to be converted to images before OCR
- Windows doesn't have `poppler-utils` installed by default
- The conversion step fails, so OCR never runs, so no pages are created, so search has nothing to search

## After Fixing

1. **Process your existing documents:**
   ```bash
   cd server
   node process-pending-docs.js
   ```

2. **Verify pages were created:**
   ```bash
   # Should show pages > 0
   node -e "const mongoose = require('mongoose'); require('dotenv').config(); mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/document-search-ocr').then(async () => { const Page = require('./server/models/Page'); const count = await Page.countDocuments(); console.log('Total pages:', count); process.exit(0); });"
   ```

3. **Try searching** - should now work!

## Quickest Solution

**Install Poppler for Windows** (Option 1) - it's the most reliable solution and takes just 5 minutes.

