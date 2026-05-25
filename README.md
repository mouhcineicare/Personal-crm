# Personal Workspace

A personal workspace app for managing 3 brands: Bombssquad, IcareWellbeing, and MM Motorsport.

Built with Next.js 14, Tailwind CSS, and Supabase.

---

## Features

- **Dashboard** — greeting, brand stats, today's high-priority tasks
- **Roadmap** — milestone tracker with status and priority
- **Contacts** — searchable contact list per brand
- **Notes** — per-brand freeform notes with auto-save

---

## Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd Personal-crm
npm install
```

### 2. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project.

### 3. Run the database migration

In your Supabase project:
- Go to **SQL Editor** → **New Query**
- Paste the contents of `supabase/migrations/001_initial.sql`
- Click **Run**

### 4. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in your values from the Supabase project settings (Settings → API):

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Create your user account

In Supabase → **Authentication** → **Users** → **Add user** — create your account with email + password.

### 6. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in.

---

## Deploy to Vercel

1. Push this repo to GitHub
2. Import the project in [vercel.com](https://vercel.com)
3. Set these environment variables in Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

---

## Tech Stack

- [Next.js 14](https://nextjs.org/) — App Router
- [Tailwind CSS](https://tailwindcss.com/)
- [Supabase](https://supabase.com/) — auth + database
- [Syne](https://fonts.google.com/specimen/Syne) — font
