# 🎓 Intellecta — Student Management System

A modern, full-stack student management system built with **React** and **Firebase**. Features multi-role authentication (Student, Teacher, Admin), role-based protected routing, real-time data with Firestore, and a premium dark-mode UI.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Firebase](https://img.shields.io/badge/Firebase-11-FFCA28?logo=firebase)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

- **Multi-Role Authentication** — Student, Teacher, and Admin roles with Firebase Auth
- **Protected Routing** — Role-based route guards prevent unauthorized access
- **Real-time Data** — Firestore integration with real-time subscriptions
- **Cloud Functions** — Server-side logic for role management and system stats
- **Premium UI** — Dark mode, glassmorphism, smooth animations (Framer Motion)
- **Responsive Design** — Collapsible sidebar, mobile-optimized layouts
- **Security Rules** — Comprehensive Firestore & Storage security rules

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6, Framer Motion |
| Backend | Firebase Auth, Firestore, Cloud Storage |
| Functions | Firebase Cloud Functions (Node.js 18) |
| Build | Vite 5 |
| Styling | Vanilla CSS with custom design system |
| Icons | React Icons (Heroicons) |

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- A [Firebase project](https://console.firebase.google.com/)

### 1. Clone & Install

```bash
git clone <repository-url>
cd Intellecta_Student_Management
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Enable **Authentication** → Email/Password sign-in method
4. Create a **Firestore Database**
5. Enable **Cloud Storage**
6. Register a **Web App** and copy the config

### 3. Environment Variables

Copy the example env file and fill in your Firebase credentials:

```bash
cp .env.example .env
```

Edit `.env` with your Firebase config values.

### 4. Run Development Server

```bash
npm run dev
```

The app will open at `http://localhost:5173`.

### 5. Deploy Cloud Functions (optional)

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

## 📁 Project Structure

```
src/
├── components/
│   ├── common/          # LoadingSpinner, RoleBadge
│   ├── guards/          # ProtectedRoute, RoleGuard
│   └── layout/          # Sidebar, Navbar, DashboardLayout
├── config/
│   └── firebase.js      # Firebase initialization
├── contexts/
│   └── AuthContext.jsx   # Auth state management
├── hooks/
│   ├── useAuth.js       # Auth hook
│   └── useFirestore.js  # Firestore CRUD hooks
├── pages/
│   ├── auth/            # Login, Register, ForgotPassword
│   ├── dashboard/       # Student, Teacher, Admin dashboards
│   ├── NotFound.jsx     # 404 page
│   └── Unauthorized.jsx # Access denied page
├── services/
│   ├── authService.js   # Firebase Auth operations
│   └── userService.js   # Firestore user CRUD
├── styles/
│   ├── index.css        # Design system & tokens
│   ├── components.css   # Reusable component styles
│   ├── auth.css         # Auth page styles
│   └── dashboard.css    # Dashboard & layout styles
├── utils/
│   ├── constants.js     # Roles, routes, nav items
│   └── helpers.js       # Utility functions
├── App.jsx              # Root with routing
└── main.jsx             # Entry point
```

## 🔐 Roles & Permissions

| Feature | Student | Teacher | Admin |
|---------|:-------:|:-------:|:-----:|
| View own dashboard | ✅ | ✅ | ✅ |
| View courses | ✅ | ✅ | ✅ |
| Manage courses | ❌ | ✅ | ✅ |
| View student data | ❌ | ✅ | ✅ |
| Manage grades | ❌ | ✅ | ✅ |
| Take attendance | ❌ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| System settings | ❌ | ❌ | ✅ |

## 📜 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |

## 📄 License

This project is licensed under the MIT License.
