# Environment Variables Guide

## Issues Fixed

### 1. **Vercel Environment Variable Error**
**Problem**: `NEXT_PUBLIC_API_URL` referenced a secret `@next_public_api_url` that didn't exist.
**Solution**: Updated main `vercel.json` to directly set the environment variable value.

### 2. **Duplicate Configuration Files**
**Problem**: Both root `vercel.json` and `frontend/vercel.json` existed with conflicting settings.
**Solution**: Removed `frontend/vercel.json` and consolidated everything in the root configuration.

### 3. **Missing Environment Variables**
**Problem**: Frontend needed `NEXT_PUBLIC_API_URL` for API calls.
**Solution**: Added proper environment variable configuration.

## Required Environment Variables

### Frontend (Vercel Deployment)
The frontend requires these environment variables, which are now configured in `vercel.json`:

```json
{
  "env": {
    "NEXT_PUBLIC_API_URL": "https://fanpitsanket.onrender.com"
  }
}
```

### Backend (Render.com Deployment)
The backend requires these environment variables (configured on Render.com dashboard):

#### Required Variables:
- `MONGODB_URI` - MongoDB connection string
- `JWT_ACCESS_SECRET` - Secret key for JWT tokens
- `JWT_REFRESH_SECRET` - Secret key for refresh tokens
- `RAZORPAY_KEY_ID` - Razorpay API key ID
- `RAZORPAY_KEY_SECRET` - Razorpay API secret key
- `FRONTEND_URL` - Your Vercel app URL for CORS

#### Optional Variables:
- `PORT` - Server port (defaults to 4009)
- `NODE_ENV` - Environment (production/development)
- `RAZORPAY_WEBHOOK_SECRET` - For webhook verification
- `SMTP_*` - Email configuration (if using email features)

## Deployment Steps

### 1. Backend Deployment (Render.com)
Your backend is already deployed at: https://fanpitsanket.onrender.com

Make sure these environment variables are set in Render.com dashboard:
```bash
MONGODB_URI=mongodb+srv://abdsrs45_db_user:6TODG85dI56ibcBb@cluster0.ot6edla.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
JWT_ACCESS_SECRET=fanpit-super-secure-jwt-access-key-production-2024-v2
JWT_REFRESH_SECRET=fanpit-super-secure-jwt-refresh-key-production-2024-v2
RAZORPAY_KEY_ID=rzp_test_RH81bLiNwtr0nG
RAZORPAY_KEY_SECRET=sP3HSUxEcwLSGWneRQ6fTpjR
FRONTEND_URL=https://fan-pit-sanket.vercel.app
PORT=4009
NODE_ENV=production
```

### 2. Frontend Deployment (Vercel)
1. Connect your GitHub repository to Vercel
2. Set the root directory to `frontend` (already configured in vercel.json)
3. The environment variables are already configured in `vercel.json`
4. Deploy!

## Files Updated

1. **`vercel.json`** - Fixed environment variable configuration
2. **`frontend/vercel.json`** - Removed duplicate configuration
3. **`backend/.env.production`** - Updated FRONTEND_URL
4. **`frontend/.env.local.example`** - Created example environment file

## API Endpoints

Your backend API is available at: `https://fanpitsanket.onrender.com`

The frontend will automatically proxy `/api/*` requests to the backend through Vercel's rewrite rules.

## Testing the Fix

1. Commit and push your changes
2. Redeploy on Vercel
3. The `NEXT_PUBLIC_API_URL` error should be resolved
4. Frontend should successfully connect to the backend API

## Local Development

For local development, create a `.env.local` file in the frontend directory:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4009
```

This will use your local backend when developing locally.