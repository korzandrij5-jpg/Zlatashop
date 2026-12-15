# ZlataShop — Full-Stack E-Commerce App

A production-quality e-commerce application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM (SQLite)**, and **NextAuth.js v5**.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Product Catalog** | Responsive 3-column grid with custom-styled cards |
| **Live Search** | Debounced autocomplete dropdown with thumbnails |
| **Filter & Sort** | Category pills, price range, 4 sort modes, URL-synced |
| **Authentication** | Email + password + Google OAuth via NextAuth.js v5 |
| **RBAC** | `USER` and `ADMIN` roles, middleware-enforced |
| **Cart** | Auth-only cart with DB persistence, fly animation, right-side drawer |
| **Auth Guard** | Guests see login modal on "Add to Cart" with pending-item resume |
| **Account Page** | Avatar upload with 10-min cooldown, cart management |
| **Admin Dashboard** | AI image-to-product pipeline, visual card editor with live preview |
| **Google OAuth** | Sign up / sign in with Google, avatar auto-imported |

---

## 🚀 Setup after cloning

### 1. Install dependencies
```bash
npm install
```

### 2. Create your `.env` file
```bash
copy .env.example .env
```

Open `.env` and fill in **all** values (see sections below).

### 3. Generate a `NEXTAUTH_SECRET`
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```
Paste the output into `.env` as `NEXTAUTH_SECRET`.

### 4. Set up the database
```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 5. Start the dev server
```bash
npm run dev
```

Open **http://localhost:3000**

---

## 🔑 Test accounts

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@example.com` | `admin123` |
| **User** | `user@example.com` | `user123` |

The login page has quick-fill buttons for both.

---

## 🌐 Google OAuth Setup

### 1. Create a Google Cloud project
1. Go to **https://console.cloud.google.com**
2. Click the project dropdown → **New Project** → name it `ZlataShop` → **Create**

### 2. Configure the OAuth consent screen
1. **APIs & Services → OAuth consent screen**
2. User type: **External** → Create
3. App name: `ZlataShop`, support email: your Gmail
4. Save and continue through all steps

### 3. Create OAuth credentials
1. **APIs & Services → Credentials → + Create Credentials → OAuth 2.0 Client ID**
2. Application type: **Web application**
3. Authorized redirect URIs — add:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
4. Click **Create**

### 4. Add to `.env`
```env
GOOGLE_CLIENT_ID="123456789-abc...apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."
```

> For production, also add: `https://yourdomain.com/api/auth/callback/google`

---

## 🤖 AI Product Creator (Admin only)

Paste your API key into `.env`:

```env
# OpenAI (GPT-4o)
OPENAI_API_KEY="sk-..."

# OR Google Gemini (alternative)
GEMINI_API_KEY="..."
```

Get an OpenAI key at **https://platform.openai.com/api-keys**  
Get a Gemini key at **https://aistudio.google.com/app/apikey**

If neither key is set, the upload still works — it creates a draft product with a placeholder description you can edit in the Visual Card Editor.

---

## 📂 Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (auth)/register/       # Register page
│   ├── account/               # User account + cart management
│   ├── admin/                 # Admin dashboard (ADMIN only)
│   ├── product/[id]/          # Product detail page
│   ├── about/
│   ├── contact/
│   └── api/
│       ├── auth/[...nextauth]/ # NextAuth.js handler
│       ├── auth/register/      # POST — create account
│       ├── cart/               # GET/POST/DELETE cart
│       ├── cart/[productId]/   # PATCH/DELETE single item
│       ├── account/avatar/     # POST — upload avatar (10-min cooldown)
│       ├── products/           # GET — search + filter
│       ├── products/[id]/      # GET — single product
│       └── admin/              # Admin-only routes (RBAC enforced)
├── components/
│   ├── admin/                 # CardEditor, ImageUploadZone
│   ├── cart/                  # CartDrawer
│   ├── layout/                # Header, Footer
│   ├── product/               # ProductCard, FilterBar
│   ├── providers/             # SessionProvider, CartProvider
│   └── ui/                    # SearchBar, AuthModal, GoogleButton, OrDivider
├── lib/
│   ├── auth.ts                # NextAuth config
│   └── prisma.ts              # Prisma client singleton
├── middleware.ts              # Route protection
└── types/index.ts             # Shared TypeScript types

prisma/
├── schema.prisma              # DB schema
└── seed.ts                    # Seed script (9 products + 2 users)
```

---

## 🛠 Useful commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run db:seed      # Re-seed database
npm run db:studio    # Open Prisma Studio (visual DB browser)
npm run db:push      # Sync schema changes to DB (no migration file)
npm run db:migrate   # Create a migration file + apply
```

---

## 🔐 Security notes

- All `/admin` routes and `/api/admin/*` endpoints are protected at **two levels**: Next.js Middleware (edge) + per-handler `auth()` check.
- All `/api/cart` endpoints return `401 { error: "Authentication required" }` for unauthenticated requests.
- Passwords are hashed with **bcrypt** (cost factor 12).
- The avatar upload enforces a **10-minute cooldown** server-side (HTTP 429).
- **Never commit `.env`** — it is in `.gitignore`.

---

## 🔄 Switch to PostgreSQL

1. Change `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/zlatashop"
   ```

2. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"` and change `specs`/`styles` columns from `String` to `Json`.

3. Run:
   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```
