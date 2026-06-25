# FARMFURA 🍏

A comprehensive, state-of-the-art ecosystem for fresh vegetable delivery, featuring a Native Android App, a React-based Website, and a robust Node.js Backend.

## 🚀 Overview

FARMFURA is designed to bridge the gap between farms and homes with high hygiene standards and a simple, user-friendly interface.

### Key Components:
1.  **Native Android App:** Built with Kotlin and Jetpack Compose for a premium mobile experience.
2.  **Web Platform:** React-based frontend for desktop/browser users.
3.  **Unified Backend:** Node.js/Express server sharing a MongoDB database across all platforms.
4.  **AI Assistant:** Integrated AI to help users with products and admins with insights.

---

## 📋 Project Structure

```text
FARMFURA_NEW/
├── MOBILE_APP/
│   ├── android/              # Native Android (Kotlin + Jetpack Compose)
│   └── backend/              # Mobile-optimized Node.js API
├── WEBSITE/
│   ├── frontend/             # React + Vite Buyer platform
│   └── backend/              # Node.js API + Admin Dashboard
├── SHARED_DATABASE/          # Shared data models and logic
├── build.gradle.kts          # Root Gradle configuration
└── package.json              # Root script manager
```

---

## 📱 Mobile App (Native Android)

Built for speed and reliability, the mobile app provides a seamless shopping experience.

### Features:
- **Attractive UI:** Faded brand logo backgrounds and high-quality vegetable imagery.
- **Smart Login:** Google Login integration + Phone OTP verification.
- **Multilingual:** Supports English, Kannada, and Hindi.
- **Shop & Cart:** Real-time stock updates, quantity selectors, and persistent cart.
- **Checkout:** Integrated live location capture, delivery slot selection, and multiple payment modes (COD, UPI, Card).
- **Order History:** Visual status tracking and "Buy Again" functionality.

### Setup (Android):
1. Open the root `FARMFURA_NEW` folder in Android Studio.
2. Sync Gradle (using Gradle 8.7+).
3. Update your `LOCAL_BASE_URL` in `Config.kt` to your computer's IP address if testing on a physical phone.
4. Run on your device!

---

## 💻 Web Platform

A feature-rich web experience for both buyers and administrators.

### Buyer Platform:
- Product browsing by category.
- Easy cart management and checkout.
- Multi-language support.

### Admin Dashboard:
- **Pricing Control:** Update daily vegetable prices instantly.
- **Order Pipeline:** Manage orders from 'Pending' to 'Delivered'.
- **Excel Export:** Download complete order history for offline processing.
- **AI Analytics:** Get smart insights on sales and inventory.

---

## 🛠️ Global Setup

### Prerequisites:
- Node.js (v20+)
- Android Studio (Ladybug or newer)
- Java 21

### Quick Start:
```bash
# Install all dependencies (Web + Mobile Backend)
npm run install:all

# Start Web Backend (Port 3001)
npm run dev:web-backend

# Start Mobile Backend (Port 3002)
npm run dev:mobile-backend

# Start Web Frontend
npm run dev:web-frontend
```

---

## 🔒 Environment & Security
Ensure you configure your `.env` files with:
- `MONGO_URI`: Your MongoDB Atlas connection string.
- `JWT_SECRET`: For secure authentication.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: For phone OTP integration.

---

## 📄 License
Private Project - © 2025 FARMFURA Ecosystem.
All rights reserved.
"Fresh, Hygiene & Simple."
```
