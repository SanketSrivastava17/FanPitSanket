🌐 Spaces by Fanpit – Fullstack Booking Platform










📖 Overview

Spaces by Fanpit is a fullstack booking platform that enables users to discover, reserve, and pay for event/co-working spaces.
The project demonstrates a complete booking lifecycle with focus on scalable architecture, secure backend, and modern UI/UX.

🚀 Tech Stack
🔹 Frontend

Next.js 15 (App Router, SSR, SSG, ISR)

TypeScript

Tailwind CSS

React Hook Form + Zod

Deployment: Vercel

🔹 Backend

NestJS (Node.js 18, TypeScript)

MongoDB Atlas with Mongoose ODM

REST API with role-based access

🔹 Payments

Razorpay Integration with webhook handling for success, failure, and refunds

✨ Features

✔️ Authentication & Authorization – JWT access/refresh tokens, password reset
✔️ Role Management – Consumer, Brand Owner, Staff with RBAC
✔️ Space Management – CRUD spaces, upload images, advanced pricing models
✔️ Reservations – Real-time availability, dynamic pricing, confirmation email
✔️ Payments – Secure Razorpay checkout with webhook consistency
✔️ Staff Dashboard – Check-in/out, no-show tracking, occupancy monitoring
✔️ Responsive UI – Optimized for mobile & desktop

📂 Project Structure
├── frontend/     # Next.js application (UI + client logic)
├── backend/      # NestJS API (business logic + MongoDB integration)
├── public/       # Static assets
└── README.md     # Documentation

⚙️ Setup & Installation
# Clone repository
git clone https://github.com/SanketSrivastava17/FanPitSanket.git
cd FanPitSanket

# Install dependencies
npm install

🔹 Environment Variables

Create a .env file in both frontend & backend with:

MONGODB_URI → MongoDB Atlas connection string

RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET

JWT_SECRET and JWT_REFRESH_SECRET

Vercel environment configs

🔹 Run Locally
# Start frontend (Next.js)
cd frontend
npm run dev

# Start backend (NestJS)
cd backend
npm run start:dev

🧪 Testing

Use Postman/Insomnia collection (provided) to test API endpoints

Validate Razorpay checkout using test keys

Verify role-based access and booking flows

📦 Deployment

Frontend → Vercel (Next.js optimized with SSR/SSG/ISR)

Backend → NestJS + MongoDB Atlas

🔮 Future Enhancements

📅 Google/Outlook calendar sync

📊 Analytics dashboard for brands

🛡️ Advanced error tracking & monitoring

📧 Contact

For queries or collaboration: tech@fanpit.live
