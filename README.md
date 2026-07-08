# 🛍️ ShopKart — Full-Stack E-Commerce Platform

A production-quality, Flipkart/Amazon-inspired e-commerce web application built with **Node.js, Express, MongoDB** (backend) and **vanilla HTML/CSS/JavaScript** (frontend), featuring real-time stock updates via **Socket.io**.

---

## 📁 Project Structure

```
shopkart/
├── backend/                  # Node.js + Express + MongoDB API
│   ├── models/               # Mongoose schemas (User, Product, Order, Cart, Coupon, Category)
│   ├── routes/                # REST API routes
│   ├── middleware/           # JWT auth middleware
│   ├── server.js              # Entry point (Express + Socket.io)
│   ├── seed.js                 # Database seeder (sample data)
│   ├── package.json
│   └── .env.example
│
└── frontend/                  # Vanilla HTML/CSS/JS (no build step needed)
    ├── css/style.css
    ├── js/                     # api.js, layout.js, home.js, listing.js,
    │                            product-detail.js, cart.js, checkout.js,
    │                            auth.js, profile.js, orders.js, admin.js
    ├── index.html              # Home page
    ├── listing.html            # Product listing + filters
    ├── product.html            # Product detail page
    ├── cart.html
    ├── checkout.html
    ├── login.html / register.html
    ├── profile.html / wishlist.html / orders.html
    ├── admin.html               # Admin dashboard
    └── 404.html
```

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js** v18+
- **MongoDB** running locally (`mongodb://localhost:27017`) or a MongoDB Atlas connection string

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set your MONGO_URI, JWT_SECRET, etc.

# Seed the database with sample products, categories, coupons, and users
npm run seed

# Start the server (with auto-reload)
npm run dev
# or for production
npm start
```

The API will run on **http://localhost:5000**.

### 3. Frontend Setup

The frontend is plain HTML/CSS/JS — no build step required. Just serve the `frontend/` folder with any static server:

```bash
cd frontend
# Option A: Python
python3 -m http.server 3000

# Option B: Node http-server
npx http-server -p 3000

# Option C: VS Code "Live Server" extension
```

Open **http://localhost:3000** in your browser.

> **Important:** Update `CLIENT_URL` in `backend/.env` to match your frontend's URL (default assumes `http://localhost:3000`).

---

## 🔑 Demo Credentials (after running `npm run seed`)

| Role  | Email                | Password    |
|-------|-----------------------|-------------|
| Admin | admin@shopkart.com   | Admin@123   |
| User  | user@shopkart.com    | User@123    |

Demo coupon codes: `WELCOME10`, `FLAT200`, `SAVE50`

---

## ✨ Features Implemented

**Storefront**
- Sticky navbar, category bar, auto-sliding hero carousel, deals countdown timer
- Product listing with sidebar filters (category, price, rating, brand), sorting, pagination
- Product detail page: image gallery w/ zoom, variants, quantity selector, pincode checker, specs table, reviews with helpful votes
- Cart with real-time price summary, coupon codes, guest cart (merges on login)
- 3-step checkout: Address → Payment (UPI/Card/NetBanking/COD) → Confirmation
- Order history with cancellation and status timeline
- Wishlist, profile management, saved addresses, password change
- JWT auth (register/login/logout), simulated OTP flow, password strength meter
- Recently viewed products (localStorage), search autocomplete, toast notifications, skeleton loaders, dark mode, back-to-top button

**Admin Panel** (`/admin.html`)
- Dashboard with revenue/order/user stats + Chart.js graphs (revenue trend, brand breakdown)
- Product CRUD, Order status management, User ban/unban, Category & Coupon management

**Real-time**
- Socket.io broadcasts live stock updates to all connected clients

---

## 🛠️ Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | HTML5, CSS3 (custom, no framework), Vanilla JS |
| Backend    | Node.js, Express.js |
| Database   | MongoDB + Mongoose |
| Auth       | JWT (httpOnly cookie + Bearer token) |
| Real-time  | Socket.io |
| Charts     | Chart.js (admin dashboard) |

---

## 📝 Notes

- Payment integration is **UI only** (no real charges) — simulates UPI/Card/NetBanking/COD flows.
- Image URLs use Unsplash placeholders; swap in your own via the Admin → Products panel.
- To connect a different frontend origin, update CORS `CLIENT_URL` in `backend/.env`.
- For image uploads via Cloudinary/Multer, add your credentials to `.env` — routes are stubbed for easy extension.

---

Built as a portfolio project. Happy shipping! 🚀
