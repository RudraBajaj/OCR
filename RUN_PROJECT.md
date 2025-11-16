# 🚀 How to Execute/Run the Project

## Step-by-Step Execution Guide

### ✅ Step 1: Check Prerequisites

Make sure you have installed:
- **Node.js** (v14 or higher) - Check: `node --version`
- **MongoDB** - Check: `mongod --version` (or just try starting it)

### ✅ Step 2: Install All Dependencies

Open terminal in the project root and run:

```bash
npm run install-all
```

**This will install:**
- Root dependencies
- Server (backend) dependencies  
- Client (frontend) dependencies

**Wait for it to complete** (takes 2-5 minutes)

### ✅ Step 3: Start MongoDB

**Windows:**
```bash
# Open a NEW terminal window
mongod
```

**macOS:**
```bash
brew services start mongodb-community
```

**Linux:**
```bash
sudo systemctl start mongod
```

**Keep MongoDB running** - Don't close this terminal!

### ✅ Step 4: Run the Application

**In the project root directory**, run:

```bash
npm run dev
```

**This starts:**
- ✅ Backend server on `http://localhost:5000`
- ✅ Frontend app on `http://localhost:3000`

**You'll see output like:**
```
Server running on port 5000
MongoDB Connected: localhost
Compiled successfully!
```

### ✅ Step 5: Open in Browser

1. **Open your web browser**
2. **Go to:** `http://localhost:3000`
3. **You should see:** Login/Register page

### ✅ Step 6: Create Account

1. Click **"Register"**
2. Fill in:
   - Username: `testuser` (or any name, min 3 chars)
   - Email: `test@example.com`
   - Password: `password123` (min 6 chars)
3. Click **"Register"**

### ✅ Step 7: Upload Your First Document

1. Click **"Upload"** in navigation
2. **Drag & drop** a PDF or image file
3. Enter:
   - Title: `My First Document`
   - Tags: `test, document` (optional)
   - Language: `English` (or your language)
4. Click **"Upload & Process"**
5. **Watch the progress** - OCR processing happens automatically!

### ✅ Step 8: Search Documents

1. Click **"Search"** in navigation
2. Type search terms
3. See results with highlighted matches!

## 🎉 You're Done!

The project is now running and ready to use!

## 📋 What Should Be Running?

You should have:
- ✅ MongoDB running (terminal 1)
- ✅ Backend + Frontend running (terminal 2 with `npm run dev`)
- ✅ Browser open at `http://localhost:3000`

## 🔧 Troubleshooting

### "MongoDB connection failed"
**Solution:**
```bash
# Make sure MongoDB is running
mongod
```

### "Port 5000 already in use"
**Solution:**
1. Close the program using port 5000
2. Or change PORT in `server/.env` to `5001`

### "Cannot find module"
**Solution:**
```bash
cd server
npm install

cd ../client  
npm install
```

### "Registration failed"
**Solution:**
- Check MongoDB is running
- Check server terminal for error messages
- Make sure `JWT_SECRET` is set in `server/.env`

### "npm run dev" not working
**Solution:**
```bash
# Run separately:
# Terminal 1:
cd server
npm run dev

# Terminal 2:
cd client
npm start
```

## 📝 Quick Commands

```bash
# Install dependencies
npm run install-all

# Run everything
npm run dev

# Run server only
cd server && npm run dev

# Run client only
cd client && npm start

# Stop everything
# Press Ctrl+C in terminal
```

## 🎯 Next Steps

1. ✅ Upload more documents
2. ✅ Try different file types (PDF, images)
3. ✅ Test search functionality
4. ✅ Edit OCR text if needed
5. ✅ Re-OCR pages with different languages

## 💡 Pro Tips

- **Keep MongoDB running** while using the app
- **Check terminal output** for any errors
- **Browser console** (F12) shows frontend errors
- **Server logs** show backend activity

Enjoy your Document Search OCR system! 🚀

