# Google Drive Clone Frontend

A React + Next.js frontend for the Google Drive Clone application.

## Features

- ✅ Next.js 15 with App Router
- ✅ TypeScript
- ✅ Tailwind CSS
- ✅ Authentication (Login/Signup)
- ✅ JWT token management
- ✅ Protected routes
- ✅ Responsive design

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open [http://localhost:3001](http://localhost:3001) in your browser.

## Backend Integration

This frontend connects to your Node.js/Express backend running on `http://localhost:3000`.

Make sure your backend is running before starting the frontend.

## Authentication Flow

1. Users can sign up or log in
2. JWT tokens are stored in cookies
3. Protected routes redirect to login if not authenticated
4. Dashboard shows user information and logout option

## Project Structure

```
src/
├── app/
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── dashboard/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── contexts/
│   └── AuthContext.tsx
└── lib/
    └── api.ts
```

## Environment Variables

Create a `.env.local` file:

```
NEXT_PUBLIC_API_URL=http://localhost:3000
```