# Test PDF Guide

## Quick Test PDF Generation

### Option 1: Generate Test PDF (Recommended)

Run this command to generate a test PDF:

```bash
cd server
npm install pdfkit
node generate-test-pdf.js
```

This will create `test-files/test-document.pdf` in your project root.

### Option 2: Download Test PDF

You can download a simple test PDF from:
- [Sample PDF from Adobe](https://www.adobe.com/support/products/enterprise/knowledgecenter/media/c4611_sample_explain.pdf)
- [W3C PDF Sample](https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf)
- Or create one using any PDF editor

### Option 3: Use Any PDF File

You can use **any PDF file** you have on your computer:
- Invoice PDF
- Document PDF
- Scanned PDF
- Any text-based PDF

## Testing Steps

1. **Generate or get a test PDF**
   ```bash
   cd server
   node generate-test-pdf.js
   ```

2. **Start the server** (if not running)
   ```bash
   npm run dev
   ```

3. **Upload the PDF**
   - Go to http://localhost:3000
   - Login/Register
   - Click "Upload"
   - Select the test PDF
   - Click "Upload & Process"

4. **Watch for errors**
   - Check server terminal for error messages
   - Check browser console (F12) for errors
   - Look for specific error messages

## Common Upload Errors

### Error: "Upload failed"
**Check:**
- Server terminal for detailed error
- MongoDB is running
- File permissions

### Error: "No file uploaded"
**Check:**
- File was actually selected
- File size is under 50MB
- File type is PDF or image

### Error: "OCR initialization failed"
**Check:**
- Internet connection (language data downloads on first use)
- Wait 30-60 seconds for first upload
- Check server logs

### Error: "language override unsupported"
**This should be fixed now** - restart server after the fix

## Debugging Upload Issues

### Check Server Logs

Look at the server terminal output when you upload:

```
Upload error: [specific error message]
```

### Check Browser Console

1. Press F12
2. Go to Console tab
3. Look for red error messages
4. Go to Network tab
5. Find `/api/documents/upload` request
6. Check the Response tab

### Test API Directly

```bash
# Test upload endpoint
curl -X POST http://localhost:5000/api/documents/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-files/test-document.pdf" \
  -F "title=Test Document" \
  -F "language=eng"
```

## Expected Behavior

When upload works:
1. ✅ File uploads successfully
2. ✅ Progress bar shows "File uploaded. Starting OCR processing..."
3. ✅ Server logs show: "Creating OCR worker for language: eng"
4. ✅ Server logs show: "✓ Created OCR worker for language: eng"
5. ✅ OCR processing starts
6. ✅ Progress updates in real-time
7. ✅ Redirects to document page when complete

## Getting Help

If upload still fails, provide:
1. **Exact error message** from server terminal
2. **Browser console errors** (F12)
3. **File type and size** you're trying to upload
4. **Server logs** when upload happens

This will help identify the exact issue!

