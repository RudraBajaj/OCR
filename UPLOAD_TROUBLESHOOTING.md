# Document Upload Troubleshooting Guide

## Common Upload Errors and Solutions

### 1. "No file uploaded" Error

**Possible causes:**
- File not selected
- File size too large
- Network timeout

**Solutions:**
- Make sure you selected a file before clicking upload
- Check file size (max 50MB)
- Try a smaller file first
- Check browser console (F12) for errors

### 2. "File too large" Error

**Solution:**
- Maximum file size is 50MB
- Reduce file size or compress the file
- Split large PDFs into smaller files

### 3. "Invalid file type" Error

**Supported formats:**
- PDF: `.pdf`
- Images: `.png`, `.jpg`, `.jpeg`, `.tiff`, `.bmp`

**Solution:**
- Convert file to supported format
- Check file extension matches file type

### 4. "Upload failed" (Generic Error)

**Check these:**

1. **Server logs** - Look at the terminal running `npm run dev`
   - Look for error messages
   - Check MongoDB connection
   - Check file permissions

2. **Browser console** (Press F12)
   - Check Network tab for failed requests
   - Look for error messages

3. **Temp directory permissions**
   ```bash
   # Make sure temp directory exists and is writable
   mkdir temp
   mkdir temp/uploads
   ```

4. **Disk space**
   - Make sure you have enough disk space

### 5. MongoDB Connection Errors

**Symptoms:**
- Upload starts but fails
- Server shows "MongoDB connection" errors

**Solution:**
- Make sure MongoDB is running: `mongod`
- Check `MONGODB_URI` in `server/.env`
- Verify MongoDB is accessible

### 6. PDF Metadata Extraction Errors

**Symptoms:**
- Upload works but shows warning
- PDF processing might be slower

**Solution:**
- This is usually OK - OCR will still work
- Install Poppler for better PDF support:
  - Windows: Download from http://blog.alivate.com.au/poppler-windows/
  - macOS: `brew install poppler`
  - Linux: `sudo apt-get install poppler-utils`

### 7. File Hash Calculation Errors

**Symptoms:**
- "Failed to process file" error
- File uploads but fails immediately

**Solution:**
- Check file is not corrupted
- Try a different file
- Check server logs for specific error

### 8. Authentication Errors

**Symptoms:**
- "Authentication required" error
- Upload fails immediately

**Solution:**
- Make sure you're logged in
- Refresh the page
- Log out and log back in
- Check browser localStorage has token

## Debugging Steps

### Step 1: Check Server Terminal

Look for error messages like:
```
Upload error: [error details]
```

### Step 2: Check Browser Console

1. Press F12
2. Go to Console tab
3. Look for red error messages
4. Go to Network tab
5. Try uploading again
6. Find the `/api/documents/upload` request
7. Click on it and check:
   - Status code (should be 201 for success)
   - Response tab for error message

### Step 3: Verify Environment

```bash
# Check server/.env exists
cat server/.env

# Check temp directory exists
ls temp/uploads
```

### Step 4: Test with Simple File

Try uploading a small image file (like a PNG) first to isolate the issue.

### Step 5: Check Permissions

**Windows:**
- Make sure you have write permissions to the project directory
- Check temp folder is accessible

**macOS/Linux:**
```bash
chmod -R 755 temp
```

## Quick Fixes

### Fix 1: Restart Everything
```bash
# Stop server (Ctrl+C)
# Restart MongoDB
mongod

# Start server again
npm run dev
```

### Fix 2: Clear Temp Directory
```bash
# Delete temp files
rm -rf temp/uploads/*
rm -rf temp/thumbnails/*
```

### Fix 3: Check File Size
```bash
# Check file size (should be < 50MB)
ls -lh your-file.pdf
```

### Fix 4: Test API Directly
```bash
# Test upload with curl
curl -X POST http://localhost:5000/api/documents/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.pdf" \
  -F "title=Test Document"
```

## Expected Behavior

**When upload works:**
1. File is selected
2. Progress bar shows upload progress
3. Status changes to "File uploaded. Starting OCR processing..."
4. Progress updates in real-time
5. Redirects to document detail page when complete

**If upload fails:**
- Error message appears in red
- File is not saved
- No document created in database

## Still Having Issues?

1. **Check server logs** - Most detailed error info
2. **Check browser console** - Network errors
3. **Try a different file** - Rule out file-specific issues
4. **Try a smaller file** - Rule out size issues
5. **Check MongoDB** - Must be running
6. **Restart everything** - Fresh start

## Getting Help

When asking for help, provide:
1. Exact error message
2. Server terminal output
3. Browser console errors
4. File type and size
5. Steps you tried

