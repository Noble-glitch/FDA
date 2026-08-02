# 🎓 FirstLine Digital Academy EdTech Platform

**Live at:** https://elementedge.com.ng

A full-stack EdTech platform for FirstLine Digital Academy — delivering live online courses in Data Analytics, AI Automation, Web Development & Design, Graphic Design, and Content Strategy.

---

## 🏗️ Architecture

```
elementedge/
├── frontend/          → Next.js 14 (App Router) + Tailwind CSS
└── backend/           → Node.js + Express + MongoDB
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- npm or yarn

---

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your real credentials
```

**Edit `.env`:**
```env
MONGODB_URI=mongodb://localhost:27017/elementedge
JWT_SECRET=your_super_secret_key_here
PAYSTACK_SECRET_KEY=sk_live_xxxxxxxxxxxx
PAYSTACK_PUBLIC_KEY=pk_live_xxxxxxxxxxxx
SMTP_USER=hello@elementconcept.com
SMTP_PASS=your_gmail_app_password
FRONTEND_URL=https://elementedge.com.ng
```

**Seed database (courses + admin account):**
```bash
npm run seed
```

---

## 🌐 Hosting & Deployment

### Quick Deploy Options

#### Option 1: Vercel + Railway (Easiest)
```bash
# Frontend
cd frontend
npm install -g vercel
vercel --prod

# Backend
cd ../backend
npm install -g @railway/cli
railway login
railway init
railway up
```

#### Option 2: DigitalOcean App Platform
1. Connect GitHub repo
2. Auto-deploys on push
3. Built-in SSL & CDN

#### Option 3: VPS (Ubuntu/Debian)
```bash
# Install dependencies
sudo apt update
sudo apt install nginx nodejs npm mongodb

# Configure PM2
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Configure Nginx (see nginx.conf)
sudo cp nginx.conf /etc/nginx/sites-available/elementedge
sudo ln -s /etc/nginx/sites-available/elementedge /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# SSL Certificate
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### Environment Variables Required

**Backend:**
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - 256-bit secret for JWT
- `PAYSTACK_SECRET_KEY` - Paystack secret key
- `FRONTEND_URL` - Your domain URL
- `EMAIL_USER` & `EMAIL_PASS` - SMTP credentials

**Frontend:**
- `NEXT_PUBLIC_API_URL` - Backend API URL
- `NEXT_PUBLIC_PAYSTACK_KEY` - Paystack public key
- `NEXT_PUBLIC_SITE_URL` - Your domain URL

### Domain Configuration

1. **Point domain to server IP**
2. **Configure DNS records:**
   ```
   A     @    your-server-ip
   CNAME www  @
   ```
3. **SSL with Let's Encrypt:**
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

### File Permissions

```bash
# Create upload directories
sudo mkdir -p /var/www/elementedge/backend/uploads/certificates
sudo mkdir -p /var/www/elementedge/backend/uploads/avatars

# Set proper permissions
sudo chown -R www-data:www-data /var/www/elementedge
sudo chmod -R 755 /var/www/elementedge
```

---

## 📱 Features

- ✅ **Student Management** - Registration, authentication, profiles
- ✅ **Course Management** - CRUD operations, enrollment tracking
- ✅ **Payment Integration** - Paystack payment processing
- ✅ **Live Sessions** - Zoom/Google Meet integration ready
- ✅ **Recording Management** - Video upload & streaming
- ✅ **Certificate Generation** - Automated PDF certificates
- ✅ **Admin Dashboard** - Full platform management
- ✅ **Email Notifications** - SMTP integration
- ✅ **File Uploads** - Avatar & certificate uploads
- ✅ **Progress Tracking** - Session attendance & completion
- ✅ **Mobile Responsive** - Works on all devices

---

## 🛠️ Tech Stack

**Frontend:**
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- Zustand (state management)
- Axios (API calls)
- React Hot Toast (notifications)
- Framer Motion (animations)

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Multer (file uploads)
- Paystack API
- Nodemailer (emails)
- bcryptjs (password hashing)

**DevOps:**
- PM2 (process management)
- Nginx (reverse proxy)
- Docker (containerization)
- Let's Encrypt (SSL)

---

## 📊 Database Schema

```javascript
Users: { name, email, password, role, enrolledCourses[], ... }
Courses: { title, description, price, instructor, curriculum[], ... }
Sessions: { course, title, scheduledAt, zoomLink, ... }
Recordings: { session, title, filePath, duration, ... }
Payments: { student, courses[], amount, status, reference, ... }
Progress: { student, course, sessionsAttended, percentComplete, ... }
Certificates: { student, course, certificateId, issuedAt, ... }
```

---

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/update-profile`

### Courses
- `GET /api/courses` - List all courses
- `GET /api/courses/:slug` - Get course details
- `POST /api/courses` - Create course (admin)
- `PUT /api/courses/:id` - Update course (admin)

### Students
- `GET /api/students/dashboard` - Student dashboard data
- `GET /api/students/attendance/:courseId` - Course attendance

### Payments
- `POST /api/payments/initialize` - Initialize payment
- `GET /api/payments/verify/:reference` - Verify payment
- `POST /api/payments/webhook` - Paystack webhook

### Admin
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/students` - Student management
- `GET /api/admin/courses` - Course management

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📄 License

This project is proprietary software for Element Edge Academy.

---

## 📞 Support

**Email:** hello@elementconcept.com
**Website:** https://elementedge.com.ng

For technical issues, please check the [Hosting Guide](HOSTING_GUIDE.md) first.

This creates:
- ✅ All 5 courses in the database
- ✅ Admin account: `admin@elementedge.com.ng` / `Admin@ElementEdge2024`
- ✅ Demo student: `demo@student.com` / `Demo@1234`

**Start backend:**
```bash
npm run dev       # Development (nodemon)
npm start         # Production
```

Backend runs on `http://localhost:5000`

---

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local
```

**Edit `.env.local`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_PAYSTACK_KEY=pk_live_xxxxxxxxxxxx
NEXT_PUBLIC_SITE_URL=https://elementedge.com.ng
```

**Start frontend:**
```bash
npm run dev     # Development (localhost:3000)
npm run build   # Production build
npm start       # Production server
```

---

## 📋 Feature Checklist

### Public Website
- [x] Professional landing page with hero section
- [x] 5 course cards with highlights and pricing
- [x] Dynamic pricing display (₦50k × number of courses)
- [x] Multi-course selection with cart UI
- [x] Paystack payment modal with checkout form
- [x] FAQ section
- [x] How it works section
- [x] Responsive mobile design

### Authentication & Access
- [x] Student account auto-created after Paystack payment
- [x] JWT-based authentication
- [x] Role-based access control (admin/student)
- [x] Students only access enrolled courses
- [x] Paystack webhook verification (HMAC SHA-512)

### Student Dashboard
- [x] Welcome message with progress overview
- [x] Course progress bars (sessions attended / total)
- [x] Upcoming live sessions with Google Meet links
- [x] Announcements panel
- [x] Stat cards (enrolled, completed, attended, certificates)

### Live Sessions
- [x] Session cards with date, time, duration
- [x] Google Meet join link (shown 15 minutes before start)
- [x] Past/upcoming filter tabs
- [x] Recording availability indicator

### Recordings
- [x] Secure authenticated streaming endpoint
- [x] No download controls (`controlsList="nodownload"`)
- [x] No right-click context menu on video
- [x] Backend serves inline (no `Content-Disposition: attachment`)
- [x] Stream via Range requests (proper video seeking)
- [x] Enrollment check before serving video
- [x] Grouped by course with week/session labels

### Attendance
- [x] Per-session attendance record (present/absent/late)
- [x] Progress bar per course with 80% threshold
- [x] Certificate eligibility indicator
- [x] Admin marks attendance in bulk per session

### Certificates
- [x] Auto-generated PDF certificate on completion (≥80% attendance)
- [x] QR code linking to `elementedge.com.ng/verify/{certId}`
- [x] Downloadable PDF from student dashboard
- [x] Public certificate verification page (`/verify`)
- [x] Gold-on-dark luxury certificate design
- [x] Unique certificate ID (EE-XXXXXXXX format)

### Admin Dashboard
- [x] Stats: students, revenue, courses, sessions
- [x] Recent payments and new students
- [x] Quick action shortcuts

### Admin — Students
- [x] Search students by name/email
- [x] View individual student progress and attendance
- [x] Manual enrol/unenrol from courses
- [x] Activate/deactivate accounts
- [x] Payment history per student

### Admin — Sessions
- [x] Schedule sessions with Google Meet link
- [x] Set week number, session number, duration
- [x] Mark bulk attendance per session
- [x] Delete sessions

### Admin — Recordings
- [x] Upload MP4/WebM with progress bar
- [x] Link recording to specific session
- [x] Security explanation panel

### Admin — Courses
- [x] Full CRUD for all 5 courses
- [x] Edit title, description, price, highlights, icon, color
- [x] Auto-slug generation from title

### Admin — Announcements
- [x] Create global or course-specific announcements
- [x] Pin important announcements
- [x] Edit and delete

### Admin — Payments
- [x] All successful payments table
- [x] Revenue totals and transaction count
- [x] Search by name/email/reference

---

## 💳 Paystack Integration

### Payment Flow
1. Student selects courses on homepage
2. Fills checkout form (name, email, phone)
3. `POST /api/payments/initialize` → returns Paystack `authorization_url`
4. Student redirected to Paystack hosted checkout
5. After payment: Paystack redirects to `/payment/verify?reference=...`
6. `GET /api/payments/verify/:reference` → verifies with Paystack API
7. Student account created/updated, courses activated
8. Welcome email sent with login credentials
9. Webhook at `POST /api/payments/webhook` as backup confirmation

### Paystack Webhook
1. In your Paystack dashboard, set webhook URL to:
   ```
   https://elementedge.com.ng/api/payments/webhook
   ```
2. Copy the webhook secret to your `.env` as `PAYSTACK_WEBHOOK_SECRET`

---

## 🎥 Secure Video Streaming

Videos are never exposed publicly:
- Files stored in `backend/uploads/recordings/` (not served statically)
- Endpoint: `GET /api/recordings/stream/:id`
- Requires valid JWT Bearer token
- Checks student enrollment before streaming
- Serves with `Content-Disposition: inline` (never `attachment`)
- Supports Range requests for seeking
- No file URLs ever exposed to client

**Frontend enforcement:**
- `controlsList="nodownload"` on `<video>` element
- `disablePictureInPicture` attribute
- `onContextMenu={e => e.preventDefault()}`
- CSS: `video::-webkit-media-controls-download-button { display: none }`

---

## 📜 Certificate System

Certificates are generated as PDF files using PDFKit:
- Landscape A4 format
- Dark luxury design with gold typography
- Student name, course title, issue date
- Unique Certificate ID (e.g. `EE-A1B2C3D4`)
- QR code linking to: `https://elementedge.com.ng/verify/EE-A1B2C3D4`
- Verification page at `/verify` (public, no login required)
- Download via authenticated endpoint only

---

## 🌐 Deployment

### Backend (Railway / Render)
```bash
# Railway
railway init
railway add mongodb
railway up

# OR Render
# Set build command: npm install
# Set start command: npm start
# Add all env variables in dashboard
```

### Frontend (Vercel)
```bash
cd frontend
vercel
# Set env variables in Vercel dashboard
```

### Domain Setup
- Point `elementedge.com.ng` to Vercel frontend
- Point `api.elementedge.com.ng` to Railway/Render backend
- Update `NEXT_PUBLIC_API_URL=https://api.elementedge.com.ng/api`
- Update `FRONTEND_URL=https://elementedge.com.ng`

---

## 📧 Email Setup (Gmail)

1. Go to Google Account → Security → 2-Step Verification → App Passwords
2. Generate password for "Mail" + "Other (Custom)"
3. Copy the 16-char password to `.env` as `SMTP_PASS`

---

## 🔐 Default Credentials (Change in Production!)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@elementedge.com.ng | Admin@ElementEdge2024 |
| Demo Student | demo@student.com | Demo@1234 |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React 18, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB |
| Auth | JWT + bcryptjs |
| Payments | Paystack API + Webhooks |
| Video | Multer upload + Node.js streaming |
| Certificates | PDFKit + QRCode |
| Email | Nodemailer + Gmail SMTP |
| State | Zustand |
| Fonts | Space Grotesk + DM Sans (Google Fonts) |

---

## 📞 Support

- Email: hello@elementconcept.com
- Website: https://elementedge.com.ng
