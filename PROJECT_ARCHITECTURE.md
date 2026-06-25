# Farmfura Project Architecture

This document describes the structure of the Farmfura project, which is divided into two main modules: **Website** and **Mobile App**.

## 1. Unified Database
- Both modules connect to the same **MongoDB Database**.
- This ensures that users, products, and orders are synchronized across both the Website and the Android App.

## 2. WEBSITE Module
- **Location**: `/WEBSITE`
- **Frontend**: `/WEBSITE/frontend` (React, Vite, Tailwind CSS)
- **Backend**: `/WEBSITE/backend` (Node.js/Express) - Runs on port **3001** by default.

## 3. MOBILE_APP Module
- **Location**: `/MOBILE_APP`
- **Native App**: `/MOBILE_APP/android` (Kotlin, Jetpack Compose)
- **Backend**: `/MOBILE_APP/backend` (Node.js/Express) - Runs on port **3002** by default.
- **Reason for Separate Backend**: This allows the mobile app to have mobile-specific API optimizations or logic while still sharing the core data with the website.

## 4. Development Workflow
- **Start Website Backend**: `npm run dev:web-backend`
- **Start Website Frontend**: `npm run dev:web-frontend`
- **Start Mobile Backend**: `npm run dev:mobile-backend`
- **Start Mobile App**: Open `/MOBILE_APP/android` in Android Studio and run.

## 5. Deployment
- The Website and Mobile Backend can be deployed to separate servers or the same server with different ports/routes.
- Both must be configured with the same `MONGO_URI` in their respective `.env` files.
