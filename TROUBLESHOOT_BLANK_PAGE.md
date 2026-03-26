# Troubleshoot Blank Page

## Quick Checklist

✅ All files exist:
- UploadPage.tsx ✅
- uploadService.ts ✅
- .env file ✅

## Most Common Causes

### 1. JavaScript Error (Most Likely)
**Check**: Press F12 → Console tab
**Look for**: Red error messages
**Fix**: Share the error with me

### 2. Frontend Not Running
**Check**: Is `npm run dev` running?
**Fix**: Start it in terminal

### 3. Build Error
**Check**: Run `npm run build`
**Fix**: Fix any TypeScript/compilation errors

### 4. Missing Dependencies
**Check**: Run `npm install`
**Fix**: Install missing packages

## Immediate Steps

1. **Open Browser Console** (F12)
2. **Copy any red errors**
3. **Share with me** so I can fix them

## Test if App Loads

Try accessing:
- `http://localhost:5176/login` - Should show login page
- `http://localhost:5176/dashboard` - Should redirect to login if not authenticated

If login page works but dashboard doesn't, it's a routing/auth issue.
If nothing works, it's a build/compilation issue.

