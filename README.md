# BookBridge – Digital Public Library & Book Exchange System

> **Every Book Deserves Another Reader.**

BookBridge is a community library and peer-to-peer physical book exchange platform built with **React, TypeScript, Tailwind CSS, Express, and Supabase (PostgreSQL + Auth + Row Level Security)** using the Google Stitch design system.

---

## Architecture & Directory Structure

```text
├── public/assets/stitch/   # Extracted Google Stitch visual assets
├── supabase/
│   └── schema.sql          # PostgreSQL tables, FKs, triggers, RLS policies, & transactional RPCs
├── src/
│   ├── components/         # Navbar, Footer, BookCover, CopyButton, DbStatusBanner, ProtectedRoute
│   ├── context/            # AuthContext (Supabase Auth), NotificationContext, ToastContext
│   ├── hooks/              # useCopyToClipboard hook
│   ├── layouts/            # MainLayout & WorkspaceLayout (Stitch sidebar + mobile drawer)
│   ├── lib/
│   │   └── supabase.ts     # Supabase client initialization & runtime config check
│   ├── pages/              # Landing, Auth (Login/SignUp/Forgot/Reset), Dashboard, Catalogue,
│   │                       # BookDetail, Donate, Exchange, Borrowings, Notifications, AdminDashboard
│   ├── services/
│   │   └── api.ts          # Typed Supabase queries, mutations, and RPC callers
│   └── types/              # Shared TypeScript domain interfaces
└── server.ts               # Express + Vite server (serves SPA + /api/health Supabase check on port 3000)
```

---

## Supabase Setup

### 1. Create a Supabase Project
1. Create a project at [https://supabase.com](https://supabase.com).
2. Open **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
PORT=3000
```

> **Security Note:** Never put a Supabase `service_role` key in `.env` or frontend code. BookBridge uses the public `anon` key alongside strict PostgreSQL Row Level Security (RLS) policies and `SECURITY DEFINER` transactional RPCs.

### 3. Run the Database Schema (`supabase/schema.sql`)
1. Open the **SQL Editor** inside your Supabase dashboard.
2. Paste the entire contents of `supabase/schema.sql` and click **Run**.

This creates all 10 relational tables with primary keys, foreign keys, indexes, triggers, RLS policies, and RPCs:
- **`profiles`** (`id` PK → `auth.users(id)`, `role`: `student` | `community` | `staff` | `admin`, `is_active`, `institution`, `phone`)
- **`public_profiles`** (`id` PK → `profiles(id)`, auto-synced display fields without exposing private emails/phones)
- **`books`** (`id` PK, `donated_by` FK → `public_profiles(id)`, `added_by` FK → `public_profiles(id)`, inventory counts `total_copies`, `available_copies`)
- **`donations`** (`id` PK, `donor_id` FK → `public_profiles(id)`, `reviewed_by` FK → `public_profiles(id)`, `approved_book_id` FK → `books(id)`)
- **`borrow_requests`** (`id` PK, `book_id` FK → `books(id)`, `borrower_id` FK → `public_profiles(id)`, `approved_by` FK → `public_profiles(id)`)
- **`return_requests`** (`id` PK, `borrow_request_id` FK → `borrow_requests(id)`, `book_id` FK → `books(id)`, `borrower_id` FK → `public_profiles(id)`, `confirmed_by` FK → `public_profiles(id)`)
- **`exchange_listings`** (`id` PK, `owner_id` FK → `public_profiles(id)`)
- **`exchange_requests`** (`id` PK, `listing_id` FK → `exchange_listings(id)`, `requester_id` FK → `public_profiles(id)`, `owner_id` FK → `public_profiles(id)`)
- **`notifications`** (`id` PK, `recipient_id` FK → `profiles(id)`)
- **`activity_logs`** (`id` PK, `actor_id` FK → `public_profiles(id)`)

### 4. Configure Auth Redirect URLs (For Password Reset & Sign-Up)
In **Supabase Dashboard → Authentication → URL Configuration**:
- Set **Site URL** to your app URL (e.g., `http://localhost:3000`).
- Add `<your-app-url>/reset-password` and `<your-app-url>/auth` to **Redirect URLs**.

---

## Authentication, Roles & First-Run Setup

BookBridge uses **Supabase Auth** (email & password sign-up, login, logout, and password reset via email recovery links) with role-based routing:
- **Student (`student`)** & **Community Member (`community`)**: Redirected to `/dashboard` to browse, borrow, return, donate, and exchange books.
- **Library Staff (`staff`)**: Redirected to `/admin` to review donations, approve/reject borrow requests, confirm book returns, and manage inventory.
- **Admin (`admin`)**: Redirected to `/admin` with full access including member role management, account suspension/reactivation, and book deletion.

### Claiming the Initial Admin Account & Starter Catalogue
1. On a fresh database with no existing `admin` user, navigate to `/signup`.
2. Select **System Administrator (First-Run Setup)** and create your account. (Once an admin exists, future `admin`/`staff` promotions are managed securely in **Admin Portal → Manage Users** or SQL.)
3. Inside the **Admin Portal**, click **Populate Starter Books** to insert starter titles into the `books` table.

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env

# 3. Start development server (Express + Vite on port 3000)
npm run dev

# 4. Production build & run
npm run build
npm start
```
