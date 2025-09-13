# Spaces by Fanpit - Fullstack Developer Assignment

A platform for listing and booking event spaces, co-working areas, and casual third spaces.

## Project Structure

```
fanPitApp/
├── frontend/          # Next.js 15 application
├── backend/           # NestJS API server
├── README.md          # This file
└── docs/              # Documentation
```

## Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Forms**: React-Hook-Form + Zod
- **Deployment**: Vercel

### Backend
- **Framework**: NestJS
- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Database**: MongoDB Atlas + Mongoose ODM
- **Architecture**: REST API

### Payment
- **Gateway**: Razorpay (Test Mode)

## Getting Started

### Prerequisites
- Node.js 18+ (you have v20.17.0 ✅)
- Git (you have v2.44.0 ✅)
- MongoDB Atlas account
- Razorpay test account

### Setup Instructions

1. **Clone & Install**
   ```bash
   # Frontend setup
   cd frontend
   npm install
   
   # Backend setup
   cd ../backend
   npm install
   ```

2. **Environment Variables**
   - Copy `.env.example` to `.env` in both frontend and backend
   - Configure MongoDB Atlas connection string
   - Add Razorpay test keys

3. **Development**
   ```bash
   # Start backend (from backend folder)
   npm run start:dev
   
   # Start frontend (from frontend folder)
   npm run dev
   ```

## Development Progress

- [x] Project structure setup
- [ ] Next.js frontend initialization
- [ ] NestJS backend initialization
- [ ] Authentication system
- [ ] User roles & authorization
- [ ] Space management
- [ ] Reservation workflow
- [ ] Razorpay integration
- [ ] Check-in dashboard
- [ ] Deployment & documentation

## What I'd Do Next

(This section will be updated as development progresses)

## Known Limitations

(This section will be updated as development progresses)

## Architectural Decisions

(This section will be updated as development progresses)
