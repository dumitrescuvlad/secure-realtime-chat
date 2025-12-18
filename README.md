# 💬 Full-Stack Real-Time Chat Application

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square)
![React Native](https://img.shields.io/badge/React_Native-Expo-black?style=flat-square)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-v5-red?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-Express-green?style=flat-square)
![Socket.io](https://img.shields.io/badge/Socket.io-Real--Time-white?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-darkgreen?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)

> A production-oriented **mobile chat application** built with an **offline-first architecture**, real-time WebSocket synchronization, and robust security patterns.

<p align="center">
  <img src="docs/gifs/Intro.gif" width="22%" />
  <img src="docs/gifs/Chat.gif" width="22%" />
  <img src="docs/gifs/Archive-Delete.gif" width="22%" />
  <img src="docs/gifs/Group.gif" width="22%" />
</p>
---

## 📱 Application Overview

This application provides a **WhatsApp-style chat experience**, with a strong focus on data consistency, performance, and security rather than tutorial shortcuts.

### What you can do

- **Secure Auth:** Register/Login with JWT, Refresh Token Rotation, and silent session recovery.
- **Messaging:** Start **direct** and **group** conversations. Send text, images, and voice messages.
- **Real-Time:** Instant message delivery and status updates.
- **Management:** Edit or delete messages (**for me** / **for everyone**) with server-side validation.
- **Organization:** Archive/unarchive conversations and update your profile.
- **Offline-First:** Use the app smoothly even during temporary network interruptions.

---

## 🧠 Architecture & Engineering

### 🔄 Hybrid Synchronization (REST + Socket.io)

This project uses a **single source of truth** approach for client state to avoid data desynchronization.

1. **Initial Load:** Conversations and messages are fetched via REST APIs and cached using **TanStack Query** (persisted to AsyncStorage).
2. **Real-time Updates:** Socket.io events are intercepted and **manually injected into the TanStack Query cache**.
3. **Outcome:** Consistent UI state, seamless pagination, and optimistic updates without needing duplicate state management stores (like Redux).

### ⚡ Scalability (User Inbox Pattern)

To prevent performance bottlenecks (e.g., the "Thundering Herd" problem) when a user with hundreds of chats connects:

- **Optimized Handshake:** Users do **NOT** automatically join all conversation rooms upon login.
- **User Rooms:** Users only join their personal `userId` room.
- **Fan-Out Delivery:** When a message is sent, the server identifies the participants and emits the event to their personal rooms.
- **Result:** Connection overhead is **O(1)** regardless of the number of active conversations a user has.

### ⚡ Performance Features

- **Cursor-based Pagination:** Messages are fetched using `beforeCreatedAt` cursors, ensuring consistent query performance even for large datasets.
- **Optimistic UI:** Messages appear instantly while the server processes them.
- **Client-side De-duplication:** Prevents duplicate messages when REST responses and socket events overlap.

---

## 🔐 Security Model

Security is built into the core, not added as an afterthought.

### Authentication & Sessions

- **Refresh Token Rotation:** Refresh tokens are rotated on every use. If a token is stolen and reused, the server detects the anomaly and revokes the entire session family.
- **Client-Side Mutex:** An interceptor queue (`httpInterceptors.ts`) prevents race conditions when multiple API calls fail (401) simultaneously, ensuring only one refresh request is sent.
- **Secure Storage:** Sensitive tokens are stored in the device's Keychain/Keystore via `expo-secure-store`.

### Media Uploads (Signed Uploads)

- **Zero-Trust Client:** The mobile app does NOT hold Cloudinary write credentials.
- **Signature Flow:** Before uploading, the client requests a cryptographic signature from the backend (`POST /uploads/signature`).
- **Direct Upload:** The client uploads directly to Cloudinary using the signature, reducing server load while maintaining security.

### Rate Limiting

- **HTTP:** `express-rate-limit` protects authentication endpoints from brute-force attacks.
- **WebSocket:** A custom wrapper limits the number of events per second a client can emit, preventing spam and DoS attacks via socket.

---

## 🛠 Tech Stack

### Frontend (Mobile)

- **Framework:** React Native + Expo Router
- **Language:** TypeScript
- **State:** TanStack Query v5 (AsyncStorage persistence)
- **Networking:** Axios (Interceptors), Socket.io Client
- **Media:** Expo AV (Audio), Expo Image Picker

### Backend (API & Real-Time)

- **Runtime:** Node.js
- **Framework:** Express.js (TypeScript)
- **Database:** MongoDB + Mongoose
- **Real-time:** Socket.io Server
- **Security:** Helmet, CORS, Express Validator, Bcrypt

---

## 🚀 Getting Started

### Prerequisites

- Node.js & npm/yarn
- MongoDB instance (local or Atlas)
- Cloudinary Account

### 1. Backend Setup

```bash
cd backend
npm install

# Create a .env file in backend/ root
# MONGO_URI=mongodb://localhost:27017/chatapp
# JWT_SECRET=your_super_secret_key
# PORT=3000
# CLOUDINARY_CLOUD_NAME=...
# CLOUDINARY_API_KEY=...
# CLOUDINARY_API_SECRET=...
# CLOUDINARY_UPLOAD_PRESET=... (Optional if using signed uploads only)

npm run dev
```
