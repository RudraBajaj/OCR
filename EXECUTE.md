# 🎯 EXECUTE THE PROJECT - Quick Guide

## ⚡ Fastest Way to Run (5 Steps)

### Step 1: Create Environment Files
```bash
npm run setup
```

This creates `server/.env` and `client/.env` with default values.

### Step 2: Install Dependencies
```bash
npm run install-all
```

### Step 3: Start MongoDB
**Windows:**
```bash
mongod
```

**macOS/Linux:**
```bash
# Usually already running as service
# Or: mongod
```

### Step 4: Run the Project
```bash
npm run dev
```

### Step 5: Open Browser
Go to: **http://localhost:3000**

## 🎉 That's It!

You should now see the login page. Register and start uploading documents!

---

## 📋 Detailed Steps

### 1. First Time Setup

```bash
# Create environment files
npm run setup

# Install all dependencies (takes 2-5 minutes)
npm run install-all
```

### 2. Start MongoDB

**Option A: If MongoDB is installed as service**
- It should start automatically
- Skip to step 3

**Option B: Start manually**
```bash
# Open new terminal
mongod
```

**Verify MongoDB is running:**
- You should see: "waiting for connections on port 27017"
- Or: "MongoDB starting" messages

### 3. Run Application

```bash
# In project root directory
npm run dev
```

**You should see:**
```
Server running on port 5000
MongoDB Connected: localhost
Compiled successfully!
```

### 4. Access Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api
- **Health Check:** http://localhost:5000/health

### 5. Create Account

1. Click "Register"
2. Enter:
   - Username: `testuser`
   - Email: `test@example.com`
   - Password: `password123`
3. Click "Register"
4. You'll be logged in automatically

### 6. Upload Document

1. Click "Upload"
2. Drag & drop a PDF or image
3. Enter title and tags
4. Click "Upload & Process"
5. Watch progress!

---

## 🔍 Verify Everything is Working

### Check Backend:
Open: http://localhost:5000/health
Should show: `{"status":"ok","timestamp":"..."}`

### Check Frontend:
Open: http://localhost:3000
Should show: Login/Register page

### Check MongoDB:
- Backend logs should show: "MongoDB Connected"

---

## ❌ Common Issues & Fixes

### Issue: "MongoDB connection failed"
**Fix:**
```bash
# Start MongoDB
mongod

# If port 27017 is in use, MongoDB is already running (good!)
```

### Issue: "Port 5000 already in use"
**Fix:**
1. Find what's using port 5000
2. Close it
3. Or change `PORT=5001` in `server/.env`
4. Update `REACT_APP_API_URL` in `client/.env` to match

### Issue: "Cannot find module"
**Fix:**
```bash
cd server
npm install

cd ../client
npm install
```

### Issue: "npm run dev" shows errors
**Fix:**
```bash
# Run separately to see which has the error:

# Terminal 1:
cd server
npm run dev

# Terminal 2:
cd client
npm start
```

### Issue: "Registration failed"
**Fix:**
- Check MongoDB is running
- Check `server/.env` has `JWT_SECRET` set
- Check server terminal for error messages

---

## 📊 What Should Be Running?

You need **3 things running**:

1. ✅ **MongoDB** - Database server
2. ✅ **Backend** - Node.js server (port 5000)
3. ✅ **Frontend** - React app (port 3000)

**Check:**
- MongoDB: `mongod` command running
- Backend: Terminal shows "Server running on port 5000"
- Frontend: Browser shows login page

---

## 🚀 Quick Commands

```bash
# Setup (first time only)
npm run setup
npm run install-all

# Run everything
npm run dev

# Run separately
npm run server  # Backend only
npm run client  # Frontend only

# Stop
Ctrl+C
```

---

## 🎯 Expected Output

### When Running `npm run dev`:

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
Local: http://localhost:3000
```

---

## ✅ Success Checklist

- [ ] `npm run setup` completed
- [ ] `npm run install-all` completed
- [ ] MongoDB is running (`mongod`)
- [ ] `npm run dev` started successfully
- [ ] Browser shows login page at http://localhost:3000
- [ ] Can register new account
- [ ] Can upload document

---

## 🆘 Still Having Issues?

1. **Check all files exist:**
   - `server/.env` ✓
   - `client/.env` ✓
   - `server/node_modules/` ✓
   - `client/node_modules/` ✓

2. **Check MongoDB:**
   ```bash
   mongod --version
   ```

3. **Check Node.js:**
   ```bash
   node --version
   ```

4. **Check ports:**
   - Port 5000 (backend)
   - Port 3000 (frontend)
   - Port 27017 (MongoDB)

5. **Read error messages:**
   - Server terminal shows backend errors
   - Browser console (F12) shows frontend errors

---

**You got this! 🚀**

