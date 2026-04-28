# Recipe Journal

A personal cookbook journal where you can save recipe links, write notes about what worked (or didn't), and rate each recipe out of 5 stars. The journal automatically tracks when you tried each recipe.

## Features

- **Multi-user** — Create an account with email/password or sign in with Google
- **Save recipe links** — Add any recipe URL from the web
- **Add review flow** — One form: link, title, notes, rating — all in one step
- **Auto-scrape recipe details** — Attempts to pull title, author, cook time, and ingredients from recipe URL
- **Photo uploads** — Attach photos of your cooked dish to each review
- **Drag-and-drop uploads** — Drop photos directly with upload progress bars
- **Photo management** — Delete uploaded photos per review
- **Recipe search** — Search similar recipes, ranked by relevance + ratings + review count
- **Pantry match** — Enter ingredients; Python scorer ranks recipes by coverage (/10), ratings & reviews (optional `rapidfuzz` + scikit-learn in `requirements-pantry.txt`)
- **Half-star ratings** — Reviews use 0.5 steps from 0–5 stars
- **Made again** — Mark a recipe as made again (per review)
- **Lists** — Organize journal entries into named lists from Profile; bulk-add from My Journal
- **Link safety checks** — URL must pass recipe validation and basic inappropriate-content screening
- **Journal** — List view and calendar view of your cooking history
- **Notes & ratings** — Jot down what worked, adjustments, tips; rate 1–5 stars
- **Community favorites** — Homepage shows highest-rated and most-reviewed recipes site-wide
- **You might enjoy** — Personalized “You might enjoy” recommendations in your journal (ML-based)
- **Demo data** — `npm run db:seed` wipes app tables and loads 180 users, 200 recipes (1–15 reviews each), made-again events, lists (password: `password123`, try `cook001@demo.test`)

## Requirements

- **Node.js 18+**
- **Python 3** — `scripts/scrape_recipe.py`, `scripts/match_pantry.py`, and `scripts/recommend_for_you.py`
- **Optional (recommended)** — `pip install -r requirements-pantry.txt` for stronger pantry fuzzy matching + TF–IDF ranking
- **Optional (recommended)** — `pip install scikit-learn rapidfuzz` to improve the personalized recommender

## Setup

```bash
# Install dependencies
npm install

# Create the database (SQLite)
npx prisma db push

# Copy .env and set NEXTAUTH_SECRET (required)
# Optionally add Google OAuth credentials:
#   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
#   NEXT_PUBLIC_GOOGLE_ENABLED=true

# Start the dev server
npm run dev

# Optional: load demo data (wipes existing DB rows for app tables)
npm run db:seed
```

Open [http://localhost:3000](http://localhost:3000).

## Google Sign-In

1. Create a project at [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the Google+ API and create OAuth 2.0 credentials
3. Add to `.env`:
   ```
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret
   NEXT_PUBLIC_GOOGLE_ENABLED=true
   ```

## Tech Stack

- **Next.js 14** — App Router
- **NextAuth.js v5** — Auth (credentials + Google)
- **Prisma + SQLite** — Database
- **Tailwind CSS** — Styling

## Data

Data is stored in `prisma/dev.db`. Back up this file to preserve your journal.
