import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Optimize for Vercel deployment
  output: 'standalone',
  
  // Enable static optimization where possible
  trailingSlash: false,
  
  // Configure image optimization
  images: {
    domains: ['localhost'],
    unoptimized: false,
  },
  
  // Enable experimental features for better performance
  experimental: {
    // Optimize bundle size
    optimizePackageImports: ['lucide-react'],
  },
  
  // Environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
};

export default nextConfig;
