# Quick Start Guide - How to Run the Project

## Prerequisites Checklist

Before starting, make sure you have:

- [ ] Node.js installed (v14 or higher) - [Download](https://nodejs.org/)
- [ ] MongoDB installed and running - [Download](https://www.mongodb.com/try/download/community)
- [ ] (Optional) Redis installed - Only if you want queue features

## Step 1: Install All Dependencies

Open a terminal in the project root directory and run:

```bash
npm run install-all
```

This will install dependencies for:
- Root project
- Server (backend)
- Client (frontend)

**Alternative:** Install manually:
```bash
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
cd ..
```

## Step 2: Set Up Environment Variables

### Backend Setup

1. Create `server/.env` file:
```bash
cd server
copy .env.example .env
```

2. Edit `server/.env` and set these values:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/document-search-ocr
JWT_SECRET=your-super-secret-jwt-key-change-in-production-12345
JWT_EXPIRE=7d
REDIS_ENABLED=false
REDIS_HOST=localhost
REDIS_PORT=6379
UPLOAD_MAX_SIZE=52428800
TEMP_DIR=./temp
OCR_MAX_WORKERS=2
OCR_CONCURRENT_JOBS=3
LOG_LEVEL=info
CLIENT_URL=http://localhost:3000
```

**Important:** Change `JWT_SECRET` to a random string (you can use any random text).

### Frontend Setup

1. Create `client/.env` file:
```bash
cd client
copy .env.example .env
```

2. Edit `client/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Step 3: Start MongoDB

### Windows:
```bash
# If MongoDB is installed as a service, it should start automatically
# Or start manually:
mongod
```

### macOS:
```bash
brew services start mongodb-community
# Or manually:
mongod
```

### Linux:
```bash
sudo systemctl start mongod
# Or manually:
mongod
```

**Verify MongoDB is running:** You should see MongoDB starting up. If it's already running, you'll see a message that the port is in use (that's OK).

## Step 4: (Optional) Start Redis

**Skip this if you set `REDIS_ENABLED=false` in `.env`**

### Windows:
Download and run Redis from: https://github.com/microsoftarchive/redis/releases

### macOS:
```bash
brew install redis
brew services start redis
```

### Linux:
```bash
sudo apt-get install redis-server
sudo systemctl start redis
```

## Step 5: Run the Application

### Option A: Run Both Server and Client Together (Recommended)

In the project root directory:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend app on `http://localhost:3000`

### Option B: Run Separately (Two Terminal Windows)

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm start
```

## Step 6: Access the Application

1. **Frontend:** Open your browser and go to:
   ```
   http://localhost:3000
   ```

2. **Backend API:** The API is running at:
   ```
   http://localhost:5000/api
   ```

3. **Health Check:** Test the backend:
   ```
   http://localhost:5000/health
   ```

## Step 7: Create Your First Account

1. Click "Register" on the login page
2. Fill in:
   - Username: (minimum 3 characters, letters/numbers/underscores only)
   - Email: (valid email address)
   - Password: (minimum 6 characters)
3. Click "Register"

You'll be automatically logged in and redirected to the dashboard.

## Step 8: Upload Your First Document

1. Click "Upload" in the navigation
2. Drag and drop a PDF or image file
   - Supported formats: PDF, PNG, JPG, JPEG, TIFF, BMP
   - Max size: 50MB
3. Enter:
   - Title: Document title
   - Tags: (optional, comma-separated)
   - OCR Language: Select language (default: English)
4. Click "Upload & Process"
5. Watch the real-time progress
6. Once complete, you'll be redirected to the document view

## Troubleshooting

### "MongoDB connection failed"
- Make sure MongoDB is running: `mongod`
- Check `MONGODB_URI` in `server/.env`
- Verify MongoDB is accessible on port 27017

### "Port 5000 already in use"
- Another process is using port 5000
- Change `PORT` in `server/.env` to a different port (e.g., 5001)
- Update `REACT_APP_API_URL` in `client/.env` accordingly

### "Port 3000 already in use"
- React will ask if you want to use a different port
- Type `Y` and press Enter
- Or kill the process using port 3000

### "Redis connection error"
- If you see Redis errors, set `REDIS_ENABLED=false` in `server/.env`
- The application works fine without Redis

### "Registration failed"
- Check server logs for details
- Make sure MongoDB is running
- Verify `JWT_SECRET` is set in `server/.env`

### "Cannot find module"
- Run `npm install` in the directory with the error
- Delete `node_modules` and `package-lock.json`, then `npm install`

## What's Running?

When everything is running, you should see:

**Backend Terminal:**
```
Server running on port 5000
MongoDB Connected: localhost
Redis not available, continuing without Redis (this is OK)
```

**Frontend Terminal:**
```
Compiled successfully!
webpack compiled successfully
```

**Browser:**
- Login/Register page at `http://localhost:3000`

## Next Steps

1. ✅ Upload documents
2. ✅ Wait for OCR processing
3. ✅ Search documents
4. ✅ View document details
5. ✅ Edit page text if needed
6. ✅ Re-OCR pages with different settings

## Quick Commands Reference

```bash
# Install all dependencies
npm run install-all

# Run both server and client
npm run dev

# Run server only
cd server
npm run dev

# Run client only
cd client
npm start

# Stop servers
# Press Ctrl+C in the terminal windows
```

## Need Help?

- Check server logs in the terminal
- Check browser console (F12) for errors
- Verify all environment variables are set
- Make sure MongoDB is running
- Check that ports 3000 and 5000 are available

Good luck! 🚀

