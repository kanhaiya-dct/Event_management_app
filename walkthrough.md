# 🎫 Eventra - Event Management App

Eventra is a premium, offline-first mobile application built with React Native and Expo. It features a dual-role system (User/Admin) and uses a modern SQLite + Drizzle ORM architecture.

---

## ✨ Key Features

### 👤 User Experience
- **Smart Discovery**: Search and filter events by categories (Hackathon, Workshop, Meetup).
- **Seamless Registration**: Quick application for events with live status tracking.
- **Premium Event Pass**: Approved users get a high-end digital pass with a unique QR code.
- **Local Notifications**: Instant alerts when an admin approves your registration.

### 🔐 Admin Management
- **Statistics Dashboard**: Real-time overview of events and total registrations.
- **Event CRUD**: Create, edit, and delete events with rich descriptions and images.
- **Application Management**: Review attendee list, approve or reject applications with one click.
- **Automated QR Generation**: Approval automatically generates a secure entry pass for the user.

---

## 🛠 Tech Stack
- **Framework**: React Native (Expo)
- **Navigation**: Expo Router (File-based)
- **Database**: Expo SQLite + Drizzle ORM
- **UI/UX**: Vanilla CSS (StyleSheet) + Inter Fonts
- **Icons**: Lucide React Native
- **Assets**: Custom AI-generated PNGs (100% Expo Doctor compliant)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Expo Go app on your phone or an emulator

### Installation
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the app:
   ```bash
   npx expo start
   ```

### Default Accounts (Sample)
You can register new accounts easily. 
- **Admin**: Select "Admin" during registration to access the Dashboard.
- **User**: Select "User" during registration to explore and apply for events.

---

## 🎨 UI Aesthetics
- **Typography**: Inter (400, 600, 700, 800)
- **Colors**: Vibrant Indigo, Violet, and Emerald accents.
- **Design System**: Card-based, soft shadows, glassmorphism elements in the Event Pass.

---

## 📁 Project Structure
- `/app`: Routing logic
- `/components`: Reusable UI elements (Button, Input, Card)
- `/features`: Auth, Events, and Registration logic
- `/db`: Drizzle schema and connection
- `/hooks`: Database migrations and Auth context
- `/utils`: Seeding and helper scripts
