# 🚀 Deployment Guide for FanPitApp

## Prerequisites
- GitHub account
- Vercel account (https://vercel.com)
- Railway account (https://railway.app) OR Render account (https://render.com)

## Step 1: Push Code to GitHub
```bash
git add .
git commit -m "Prepare for deployment"
git push origin main
```

## Step 2: Deploy Backend (Choose ONE option)

### Option A: Railway (Recommended for NestJS)
1. Go to https://railway.app
2. Sign up/Login with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Choose the `backend` folder as root directory
6. Add environment variables (see .env.production template)
7. Deploy will start automatically

### Option B: Render
1. Go to https://render.com
2. Sign up/Login with GitHub
3. Click "New" → "Web Service"
4. Connect your GitHub repository
5. Settings:
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run start:prod`
6. Add environment variables

## Step 3: Deploy Frontend to Vercel
1. Go to https://vercel.com
2. Sign up/Login with GitHub
3. Click "New Project"
4. Import your GitHub repository
5. Settings:
   - Framework Preset: Next.js
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `.next`
6. Environment Variables:
   - `NEXT_PUBLIC_API_URL`: Your backend URL (e.g., https://your-app.railway.app)

## Step 4: Update Environment Variables

### Backend Environment Variables (Railway/Render):
- MONGODB_URI: Your MongoDB Atlas connection string
- JWT_ACCESS_SECRET: Generate a secure secret
- JWT_REFRESH_SECRET: Generate a secure secret
- RAZORPAY_KEY_ID: Your Razorpay key
- RAZORPAY_KEY_SECRET: Your Razorpay secret
- NODE_ENV: production
- PORT: 4009 (or leave empty for Railway/Render default)

### Frontend Environment Variables (Vercel):
- NEXT_PUBLIC_API_URL: Your deployed backend URL

## Step 5: Configure CORS
Update your backend main.ts to include your Vercel domain in CORS origins.

## Step 6: Test Deployment
1. Visit your Vercel URL
2. Test authentication
3. Test space creation
4. Test payment flow

## Troubleshooting
- Check build logs in Railway/Render dashboard
- Check function logs in Vercel dashboard
- Ensure all environment variables are set correctly
- Verify database connection strings

## Security Notes
- Use production Razorpay keys for live payments
- Generate strong JWT secrets
- Use environment-specific database names
- Enable MongoDB Atlas IP whitelist for production