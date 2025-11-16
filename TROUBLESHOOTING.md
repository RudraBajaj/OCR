# Troubleshooting Guide

## Registration and Login Issues

### Common Issues and Solutions

#### 1. "Registration failed" or "Login failed" without details

**Check:**
- MongoDB is running and accessible
- `JWT_SECRET` is set in `server/.env`
- Database connection string is correct

**Solution:**
```bash
# Check MongoDB connection
mongod

# Verify .env file has:
JWT_SECRET=your-super-secret-jwt-key-change-in-production
MONGODB_URI=mongodb://localhost:27017/document-search-ocr
```

#### 2. "User already exists" error

**Cause:** Email or username is already registered

**Solution:** Use a different email/username or login with existing credentials

#### 3. "Invalid credentials" error

**Check:**
- Email is correct
- Password is correct
- User exists in database

**Solution:** 
- Reset password (if implemented)
- Check database for existing users
- Try registering again with correct details

#### 4. "Server configuration error"

**Cause:** `JWT_SECRET` is not set

**Solution:**
Add to `server/.env`:
```env
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

#### 5. Validation errors

**Common validation errors:**
- Username must be at least 3 characters
- Username can only contain letters, numbers, and underscores
- Email must be valid format
- Password must be at least 6 characters

**Solution:** Follow the validation rules shown in error messages

#### 6. Database connection errors

**Check:**
- MongoDB is running: `mongod`
- Connection string in `.env` is correct
- MongoDB is accessible from your machine

**Solution:**
```bash
# Start MongoDB
mongod

# Or if using MongoDB as a service
sudo systemctl start mongod  # Linux
brew services start mongodb-community  # macOS
```

#### 7. Network/CORS errors

**Check:**
- Backend server is running on correct port (default: 5000)
- Frontend API URL matches backend URL
- CORS is configured correctly

**Solution:**
Update `client/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Debugging Steps

### 1. Check Server Logs

Look at the server console output for detailed error messages:
```bash
cd server
npm run dev
```

### 2. Check Browser Console

Open browser developer tools (F12) and check:
- Network tab for API request/response
- Console for JavaScript errors

### 3. Test API Directly

Use curl or Postman to test API endpoints:

```bash
# Test registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### 4. Check Database

Connect to MongoDB and verify:
```javascript
// In MongoDB shell
use document-search-ocr
db.users.find()
```

### 5. Verify Environment Variables

Check that all required variables are set:
```bash
# In server directory
cat .env
```

Required variables:
- `JWT_SECRET`
- `MONGODB_URI`
- `PORT`

## Still Having Issues?

1. **Clear browser cache and localStorage**
   ```javascript
   // In browser console
   localStorage.clear()
   ```

2. **Restart both servers**
   ```bash
   # Kill existing processes
   # Then restart
   npm run dev
   ```

3. **Check for duplicate users in database**
   ```javascript
   // In MongoDB shell
   db.users.deleteMany({})  // Only if you want to start fresh
   ```

4. **Verify all dependencies are installed**
   ```bash
   npm run install-all
   ```

5. **Check for port conflicts**
   - Backend: Port 5000
   - Frontend: Port 3000
   - MongoDB: Port 27017

