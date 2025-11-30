# Domain Deployment Guide - bycaliskan.com

This guide will help you deploy your Jewelry Management System to **bycaliskan.com**

---

## 📋 Prerequisites

Before deploying, ensure you have:
- ✅ Domain registered: **bycaliskan.com**
- ✅ Access to domain registrar (GoDaddy, Namecheap, etc.)
- ✅ Supabase project setup (already done ✅)
- ✅ Built application (`npm run build` - already done ✅)

---

## 🚀 Deployment Options

### Option 1: Vercel (Recommended - Easiest)

**Why Vercel:**
- ✅ Free tier available
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Perfect for React/Vite apps
- ✅ Easy custom domain setup

#### Step 1: Install Vercel CLI

```bash
npm install -g vercel
```

#### Step 2: Login to Vercel

```bash
vercel login
```

#### Step 3: Deploy Your App

```bash
# From your project directory
vercel

# Follow prompts:
# - Set up and deploy? Y
# - Which scope? (Your account)
# - Link to existing project? N
# - What's your project's name? jewelry-management
# - In which directory is your code located? ./
# - Auto-detected Project Settings (Vite)? Y
```

#### Step 4: Add Custom Domain

1. Go to https://vercel.com/dashboard
2. Select your project
3. Go to **Settings → Domains**
4. Add domain: `bycaliskan.com`
5. Add domain: `www.bycaliskan.com` (optional)
6. Vercel will provide DNS records

#### Step 5: Configure DNS

Go to your domain registrar and add these records:

**For Root Domain (bycaliskan.com):**
```
Type: A
Name: @
Value: 76.76.21.21
```

**For WWW (www.bycaliskan.com):**
```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
```

**Wait 24-48 hours** for DNS propagation.

#### Step 6: Add Environment Variables

In Vercel Dashboard → Settings → Environment Variables:

```
VITE_SUPABASE_URL = https://kmwsauzwbzlwlbcvmidy.supabase.co
VITE_SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_ANTHROPIC_API_KEY = sk-ant-api03-SFmNeD2...
```

#### Step 7: Production Deploy

```bash
vercel --prod
```

---

### Option 2: Netlify

**Why Netlify:**
- ✅ Free tier available
- ✅ Automatic HTTPS
- ✅ Continuous deployment
- ✅ Easy rollbacks

#### Step 1: Install Netlify CLI

```bash
npm install -g netlify-cli
```

#### Step 2: Login and Deploy

```bash
netlify login
netlify init

# Follow prompts to connect your site
```

#### Step 3: Configure Build Settings

Create `netlify.toml` in your project root:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

#### Step 4: Add Custom Domain

1. Go to Netlify Dashboard
2. Site Settings → Domain Management
3. Add custom domain: `bycaliskan.com`
4. Follow DNS configuration instructions

#### Step 5: Deploy

```bash
netlify deploy --prod
```

---

### Option 3: GitHub Pages + Custom Domain

#### Step 1: Install gh-pages

```bash
npm install --save-dev gh-pages
```

#### Step 2: Update package.json

Add to scripts:
```json
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d dist"
}
```

Add homepage:
```json
"homepage": "https://bycaliskan.com"
```

#### Step 3: Deploy

```bash
npm run deploy
```

#### Step 4: Configure Custom Domain

1. Create `public/CNAME` file with content:
```
bycaliskan.com
```

2. In GitHub repo: Settings → Pages → Custom domain
3. Add: `bycaliskan.com`

#### Step 5: DNS Configuration

Add these records at your domain registrar:

```
Type: A
Name: @
Values:
  185.199.108.153
  185.199.109.153
  185.199.110.153
  185.199.111.153

Type: CNAME
Name: www
Value: yourusername.github.io
```

---

### Option 4: DigitalOcean App Platform

#### Step 1: Connect Repository

1. Go to DigitalOcean App Platform
2. Create App → Select GitHub repo
3. Choose branch: `main`

#### Step 2: Configure Build

```yaml
Build Command: npm run build
Output Directory: dist
```

#### Step 3: Add Environment Variables

Add all VITE_ variables from .env file

#### Step 4: Add Domain

1. Settings → Domains
2. Add `bycaliskan.com`
3. Configure DNS as instructed

---

## 🔧 Post-Deployment Configuration

### 1. Update Business Settings

After deployment, update your app:

1. Login to your app at `https://bycaliskan.com`
2. Go to **Settings → General**
3. Update **Website** field to: `https://bycaliskan.com`
4. Save settings

### 2. Update Email Configuration

For Resend emails to work from your domain:

1. Go to https://resend.com/domains
2. Click **Add Domain**
3. Enter: `bycaliskan.com`
4. Add these DNS records at your domain registrar:

**Verification Record:**
```
Type: TXT
Name: @ or bycaliskan.com
Value: [Resend provides this]
```

**DKIM Record:**
```
Type: TXT
Name: resend._domainkey
Value: [Resend provides this]
```

**SPF Record:**
```
Type: TXT
Name: @
Value: v=spf1 include:amazonses.com ~all
```

**DMARC Record:**
```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none;
```

### 3. Update Supabase Edge Function URL

The edge function will automatically use your production URL if you set:

In Supabase Dashboard → Edge Functions → Configuration:
```
APP_URL = https://bycaliskan.com
```

---

## 🌐 DNS Record Summary

Here's a complete DNS setup for **bycaliskan.com**:

### For Vercel Deployment:

| Type  | Name | Value                  | TTL  |
|-------|------|------------------------|------|
| A     | @    | 76.76.21.21           | 3600 |
| CNAME | www  | cname.vercel-dns.com  | 3600 |

### For Email (Resend):

| Type | Name                | Value                          | TTL  |
|------|---------------------|--------------------------------|------|
| TXT  | @                   | [Resend verification code]    | 3600 |
| TXT  | resend._domainkey   | [Resend DKIM key]             | 3600 |
| TXT  | @                   | v=spf1 include:amazonses.com  | 3600 |
| TXT  | _dmarc              | v=DMARC1; p=none;             | 3600 |

---

## ✅ Verification Checklist

After deployment, verify:

- [ ] Site loads at https://bycaliskan.com
- [ ] HTTPS certificate is active (🔒 in browser)
- [ ] All pages load correctly
- [ ] Can login successfully
- [ ] 3D models load properly
- [ ] Database operations work
- [ ] Email notifications send (test by creating a user)
- [ ] No console errors (F12 → Console)
- [ ] Mobile responsive design works

---

## 🐛 Troubleshooting

### Site Not Loading

**Check:**
1. DNS propagation (use https://dnschecker.org)
2. Build completed successfully
3. Environment variables set correctly
4. HTTPS certificate issued

### API Errors

**Check:**
1. Supabase URL is correct in environment variables
2. CORS settings in Supabase allow your domain
3. API keys are valid and not expired

### Email Not Sending

**Check:**
1. Resend domain verified
2. DNS records added correctly
3. API key configured in Settings → General
4. Check Resend logs at https://resend.com/logs

---

## 🎯 Recommended: Vercel Deployment (Step-by-Step)

Here's the fastest way to get your app live:

### Quick Deploy Commands:

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Build your app
npm run build

# 3. Deploy to Vercel
vercel

# 4. Deploy to production
vercel --prod
```

### Then:

1. Go to https://vercel.com/dashboard
2. Find your project
3. Settings → Domains → Add `bycaliskan.com`
4. Copy the DNS records Vercel shows
5. Add those records to your domain registrar
6. Wait 24-48 hours for DNS to propagate
7. Done! 🎉

---

## 📞 Support

**Vercel Support**: https://vercel.com/support
**Netlify Support**: https://www.netlify.com/support/
**Supabase Support**: https://supabase.com/docs

---

## 🔐 Security Notes

Before going live:

1. ✅ Never commit `.env` files to git
2. ✅ Use environment variables for all secrets
3. ✅ Enable Supabase RLS policies (already done ✅)
4. ✅ Set up HTTPS (automatic on Vercel/Netlify)
5. ✅ Configure CORS properly
6. ✅ Set up domain verification for emails

---

**Ready to deploy? Start with Vercel - it's the easiest option!**

Need help? Let me know which deployment platform you prefer, and I can provide more specific guidance.
