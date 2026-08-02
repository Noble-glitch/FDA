# FirstLine Digital Academy Hosting Guide

## 🚀 Quick Deployment Options

### Option 1: Vercel + Railway (Recommended)
**Cost**: ~$20-50/month
**Ease**: ⭐⭐⭐⭐⭐

1. **Frontend (Vercel)**:
   ```bash
   cd frontend
   vercel --prod
   ```

2. **Backend (Railway)**:
   ```bash
   cd backend
   railway login
   railway init
   railway up
   ```

### Option 2: DigitalOcean App Platform
**Cost**: ~$25-60/month
**Ease**: ⭐⭐⭐⭐

1. Create app from GitHub
2. Configure environment variables
3. Deploy automatically

### Option 3: AWS/VPS (Advanced)
**Cost**: ~$10-30/month
**Ease**: ⭐⭐

1. VPS (Ubuntu 22.04)
2. Nginx + PM2
3. SSL with Let's Encrypt

## 📋 Pre-Deployment Checklist

### 1. Domain & DNS
- [ ] Point domain to hosting provider
- [ ] Configure SSL certificate
- [ ] Update DNS records

### 2. Database
- [ ] MongoDB Atlas cluster
- [ ] Database user created
- [ ] IP whitelist configured
- [ ] Connection string ready

### 3. Payments
- [ ] Paystack account
- [ ] API keys (live mode)
- [ ] Webhook URL configured

### 4. Email
- [ ] SMTP service (SendGrid/Gmail)
- [ ] Email credentials
- [ ] SPF/DKIM records

### 5. File Storage
- [ ] Cloudinary account (optional)
- [ ] Upload directories configured

## 🔧 Environment Variables

Copy `.env.example` to production and fill:

```bash
# Database
MONGODB_URI=mongodb+srv://...

# Security
JWT_SECRET=your-256-bit-secret

# Payments
PAYSTACK_SECRET_KEY=sk_live_...
PAYSTACK_PUBLIC_KEY=pk_live_...

# URLs
FRONTEND_URL=https://yourdomain.com
NEXT_PUBLIC_SITE_URL=https://yourdomain.com

# Email
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASS=your-email-password
```

## 📦 Build Commands

```bash
# Frontend
cd frontend
npm run build
npm run start

# Backend
cd backend
npm run start
```

## 🔍 Testing Checklist

- [ ] Homepage loads
- [ ] User registration works
- [ ] Payment processing works
- [ ] Dashboard accessible
- [ ] Email notifications work
- [ ] File uploads work
- [ ] Mobile responsive

## 🚨 Common Issues

1. **CORS errors**: Check FRONTEND_URL in backend
2. **Payment failures**: Verify Paystack keys
3. **Email not sending**: Check SMTP credentials
4. **File uploads**: Verify upload directories exist
5. **Database connection**: Check MongoDB whitelist

## 📞 Support

Need help? Check:
- Vercel/Railway docs
- MongoDB Atlas docs
- Paystack documentation
- Your hosting provider's support