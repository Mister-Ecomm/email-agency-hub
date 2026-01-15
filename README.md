# Email Agency Hub - Deployment Guide

## Quick Deploy to Vercel (Recommended)

### Option A: GitHub + Vercel (Easiest)

1. **Create GitHub repo:**
   - Go to github.com → New repository
   - Name it `email-agency-hub`
   - Upload all these files

2. **Deploy on Vercel:**
   - Go to vercel.com (sign up free with GitHub)
   - Click "New Project"
   - Import your GitHub repo
   - Click "Deploy"
   - Done! You'll get a URL like `your-app.vercel.app`

### Option B: Vercel CLI

```bash
npm install -g vercel
cd email-agency-hub
npm install
vercel
```

## Local Development

```bash
npm install
npm run dev
```

Opens at http://localhost:5173

## Notes

- Data is stored in each user's browser (localStorage)
- Each staff member will have their own separate clients/data
- API key is stored locally in each browser

## Custom Domain (Optional)

In Vercel dashboard → Your project → Settings → Domains → Add your domain

---

Built for ecommerce email marketing agencies.
