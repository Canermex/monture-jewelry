# 🚀 Deploy to bycaliskan.com with Netlify - Complete Guide

This guide will walk you through deploying your Jewelry Management System to **bycaliskan.com** using Netlify.

---

## 📋 What You'll Need

- ✅ Netlify account (free)
- ✅ Your app code (already ready ✅)
- ✅ Access to your domain registrar (where you bought bycaliskan.com)
- ⏱️ 20 minutes of your time

---

## 🎯 Step-by-Step Deployment

### Step 1: Create Netlify Account (2 minutes)

1. Go to https://app.netlify.com/signup
2. Sign up with:
   - **GitHub** (recommended - easiest for future updates)
   - **GitLab**
   - **Bitbucket**
   - **Email**

3. Verify your email if required

---

### Step 2: Prepare Your Project (IMPORTANT!)

First, we need to push your code to GitHub (if not already done).

#### Option A: If You DON'T Have GitHub Repo Yet

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Ready for Netlify deployment"

# Create a new repo on GitHub:
# Go to https://github.com/new
# Name it: jewelry-management (or any name)
# Don't initialize with README
# Click "Create repository"

# Add GitHub remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/jewelry-management.git

# Push to GitHub
git branch -M main
git push -u origin main
```

#### Option B: If You Already Have GitHub Repo

```bash
# Make sure everything is committed
git add .
git commit -m "Ready for Netlify deployment"
git push origin main
```

---

### Step 3: Deploy to Netlify (5 minutes)

#### Via Netlify Dashboard (Easiest):

1. **Login** to https://app.netlify.com

2. **Click** "Add new site" → "Import an existing project"

3. **Connect to Git Provider**:
   - Click "GitHub" (or your git provider)
   - Authorize Netlify to access your repos
   - Select your repository

4. **Configure Build Settings**:
   ```
   Build command: npm run build
   Publish directory: dist
   ```

5. **Click** "Deploy site"

6. **Wait** 2-3 minutes for deployment

7. **You'll get a URL** like: `https://sparkly-unicorn-abc123.netlify.app`

8. **Test it!** Open that URL and verify your app works

---

### Step 4: Add Environment Variables (3 minutes)

Your app needs these variables to work:

1. **In Netlify Dashboard**:
   - Go to your site
   - **Site settings** → **Environment variables**
   - Click "Add a variable" → "Add a single variable"

2. **Add these variables one by one**:

**Variable 1:**
```
Key: VITE_SUPABASE_URL
Value: https://kmwsauzwbzlwlbcvmidy.supabase.co
```

**Variable 2:**
```
Key: VITE_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imttd3NhdXp3Ynpsd2xiY3ZtaWR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDQ0MTUsImV4cCI6MjA3NzY4MDQxNX0.HnvYWsNNOGvMioswyOMAHyyLzNnanhkuP7RVCZDX8tk
```

**Variable 3:**
```
Key: VITE_ANTHROPIC_API_KEY
Value: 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
```

3. **Trigger Redeploy**:
   - Go to "Deploys" tab
   - Click "Trigger deploy" → "Deploy site"
   - Wait 2-3 minutes
   - Test your URL again to verify environment variables work

---

### Step 5: Add Custom Domain bycaliskan.com (5 minutes)

1. **In Netlify Dashboard**:
   - Go to **Domain settings** (or **Domain management**)
   - Click "Add custom domain"

2. **Enter your domain**:
   ```
   bycaliskan.com
   ```
   - Click "Verify"
   - Click "Add domain"

3. **Add www subdomain** (optional but recommended):
   - Click "Add domain alias"
   - Enter: `www.bycaliskan.com`
   - Click "Add domain"

4. **Netlify will show you DNS configuration needed**

---

### Step 6: Configure DNS at Your Domain Registrar (5 minutes)

You need to point your domain to Netlify. The exact steps depend on where you bought your domain.

#### Get Your Netlify DNS Records:

In Netlify Dashboard:
- **Domain settings** → **bycaliskan.com** → Click "Set up Netlify DNS" or "Check DNS configuration"

You'll see instructions like:

**For Root Domain (bycaliskan.com):**
```
Type: A
Name: @ (or leave blank)
Value: 75.2.60.5
```

**For WWW (www.bycaliskan.com):**
```
Type: CNAME
Name: www
Value: YOUR-SITE-NAME.netlify.app
```

---

#### Where to Add DNS Records:

<details>
<summary><strong>🔸 GoDaddy</strong></summary>

1. **Login** to https://www.godaddy.com
2. **My Products** → **Domains**
3. **Click** on **bycaliskan.com**
4. **DNS** → **Manage DNS**
5. **Add records**:

**A Record:**
```
Type: A
Name: @
Value: 75.2.60.5
TTL: 600 seconds (10 minutes)
```

**CNAME Record:**
```
Type: CNAME
Name: www
Value: YOUR-SITE-NAME.netlify.app
TTL: 1 Hour
```

6. **Delete** any conflicting A records for @ and www
7. **Save**

</details>

<details>
<summary><strong>🔸 Namecheap</strong></summary>

1. **Login** to https://www.namecheap.com
2. **Domain List** → Click **Manage** next to bycaliskan.com
3. **Advanced DNS** tab
4. **Add records**:

**A Record:**
```
Type: A Record
Host: @
Value: 75.2.60.5
TTL: Automatic
```

**CNAME Record:**
```
Type: CNAME Record
Host: www
Value: YOUR-SITE-NAME.netlify.app
TTL: Automatic
```

5. **Delete** any parking page or default records
6. **Save**

</details>

<details>
<summary><strong>🔸 Cloudflare</strong></summary>

1. **Login** to https://dash.cloudflare.com
2. **Select** bycaliskan.com
3. **DNS** → **Records**
4. **Add records**:

**A Record:**
```
Type: A
Name: @
IPv4 address: 75.2.60.5
Proxy status: DNS only (gray cloud)
TTL: Auto
```

**CNAME Record:**
```
Type: CNAME
Name: www
Target: YOUR-SITE-NAME.netlify.app
Proxy status: DNS only (gray cloud)
TTL: Auto
```

5. **Important**: Set proxy to "DNS only" (gray cloud icon)
6. **Save**

</details>

<details>
<summary><strong>🔸 Google Domains</strong></summary>

1. **Login** to https://domains.google.com
2. **Click** on **bycaliskan.com**
3. **DNS** → **Manage custom records**
4. **Add records**:

**A Record:**
```
Type: A
Host name: @
Data: 75.2.60.5
TTL: 1 hour
```

**CNAME Record:**
```
Type: CNAME
Host name: www
Data: YOUR-SITE-NAME.netlify.app
TTL: 1 hour
```

5. **Save**

</details>

<details>
<summary><strong>🔸 Other Registrars</strong></summary>

Look for "DNS Settings" or "DNS Management" in your domain control panel.

Add these records:

```
Type: A
Name: @ (or blank or root)
Value: 75.2.60.5
TTL: 3600 (or lowest available)

Type: CNAME
Name: www
Value: YOUR-SITE-NAME.netlify.app
TTL: 3600 (or lowest available)
```

Delete any conflicting A or CNAME records.

</details>

---

### Step 7: Wait for DNS Propagation (1-48 hours)

DNS changes take time to spread worldwide.

**Check progress**:
- https://dnschecker.org
- Enter: `bycaliskan.com`
- Check if it shows Netlify's IP (75.2.60.5)

**Typical wait times**:
- Some registrars: 1-2 hours
- Most registrars: 4-6 hours
- Maximum: 48 hours

---

### Step 8: Enable HTTPS (Automatic)

Once DNS is configured:

1. **Netlify automatically issues SSL certificate** (usually within 1 hour)
2. **Check** in Netlify Dashboard → Domain settings
3. **You should see**: "HTTPS" with green checkmark
4. **Your site will be available at**: https://bycaliskan.com

If certificate doesn't issue automatically:
- Wait 1-2 hours after DNS propagation
- Click "Verify DNS configuration" in Netlify
- Click "Provision certificate" if available

---

## ✅ Verify Your Deployment

After DNS propagates and HTTPS is enabled:

### Test Your Live Site:

1. **Visit**: https://bycaliskan.com
   - ✅ Site loads correctly
   - ✅ Green lock icon 🔒 in browser
   - ✅ No certificate warnings

2. **Test Login**:
   - ✅ Can access login page
   - ✅ Can login successfully
   - ✅ Dashboard loads

3. **Test Features**:
   - ✅ 3D viewer works
   - ✅ Can view STL files
   - ✅ Settings page accessible
   - ✅ Database operations work

4. **Check Console** (F12):
   - ✅ No red errors
   - ✅ Supabase connected
   - ✅ All assets load

---

## 🔄 Future Updates

To update your live site after making changes:

### Method 1: Automatic (Recommended)

**Netlify auto-deploys when you push to GitHub:**

```bash
# Make your changes
# Then:
git add .
git commit -m "Update description"
git push origin main
```

**Netlify will automatically**:
- Detect the push
- Build your site
- Deploy the update
- Takes 2-3 minutes

### Method 2: Manual Deploy

In Netlify Dashboard:
- **Deploys** → **Trigger deploy** → **Deploy site**

---

## 📧 Configure Email Domain (Optional)

To send emails from `admin@bycaliskan.com`:

### Step 1: Add Domain to Resend

1. **Go to**: https://resend.com/domains
2. **Click**: "Add Domain"
3. **Enter**: `bycaliskan.com`
4. **Click**: "Add"

### Step 2: Add DNS Records for Email

Resend will show you DNS records to add. Go back to your domain registrar and add:

**TXT Record (Verification):**
```
Type: TXT
Name: @
Value: [Resend will provide this - starts with "resend-verification="]
TTL: 3600
```

**TXT Record (DKIM):**
```
Type: TXT
Name: resend._domainkey
Value: [Resend will provide this - long string]
TTL: 3600
```

**TXT Record (SPF):**
```
Type: TXT
Name: @
Value: v=spf1 include:amazonses.com ~all
TTL: 3600
```

**TXT Record (DMARC):**
```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none;
TTL: 3600
```

### Step 3: Wait for Verification

- Check Resend dashboard
- Domain status should change to "Verified" (usually within 24 hours)
- Once verified, emails will send from `admin@bycaliskan.com`

---

## 🐛 Troubleshooting

### Problem: "Site not found" after DNS change

**Solution**:
1. Wait longer (DNS can take up to 48 hours)
2. Clear browser cache (Ctrl+Shift+Delete)
3. Try incognito mode
4. Check https://dnschecker.org
5. Verify DNS records are correct in your registrar

### Problem: "HTTPS certificate failed"

**Solution**:
1. Ensure DNS is fully propagated first
2. In Netlify: Domain settings → Verify DNS configuration
3. Remove and re-add the custom domain
4. Wait 1 hour and try again
5. Contact Netlify support if still failing

### Problem: Site loads but features don't work

**Solution**:
1. Check environment variables are set correctly
2. Check browser console (F12) for errors
3. Verify Supabase URL and keys are correct
4. Trigger a new deploy in Netlify

### Problem: API/Database errors

**Solution**:
1. Update Supabase CORS settings to allow your domain
2. Go to Supabase Dashboard → Authentication → URL Configuration
3. Add: `https://bycaliskan.com` to allowed URLs
4. Also add: `https://www.bycaliskan.com`

### Problem: Redirect loop or 404 on routes

**Solution**:
- The `netlify.toml` file should handle this
- Verify it exists in your project root
- Check it contains the redirect rule (already created ✅)

---

## 📊 Monitoring Your Site

### Netlify Analytics (Free)

In Netlify Dashboard:
- **Analytics** tab shows:
  - Visitor count
  - Page views
  - Top pages
  - Bandwidth usage

### Check Deployment Status

- **Deploys** tab shows:
  - All deployments
  - Build logs
  - Deploy time
  - Success/failure status

---

## 💰 Netlify Pricing

**Free Tier** (Perfect for this app):
- ✅ 100GB bandwidth/month
- ✅ Unlimited sites
- ✅ Automatic HTTPS
- ✅ Continuous deployment
- ✅ 300 build minutes/month

**You won't need to upgrade** for normal usage.

---

## 📞 Support Resources

**Netlify Help**:
- Docs: https://docs.netlify.com
- Community: https://answers.netlify.com
- Status: https://www.netlifystatus.com

**DNS Help**:
- Check propagation: https://dnschecker.org
- DNS lookup: https://mxtoolbox.com

**Your Support**:
- Email system: admin@bycaliskan.com
- Resend dashboard: https://resend.com/logs

---

## 🎯 Quick Command Reference

```bash
# Initial setup (GitHub)
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/jewelry-management.git
git push -u origin main

# Future updates
git add .
git commit -m "Description of changes"
git push origin main
# Netlify auto-deploys in 2-3 minutes

# Force rebuild (if needed)
# Go to Netlify Dashboard → Deploys → Trigger deploy
```

---

## ✅ Deployment Checklist

Before considering deployment complete:

- [ ] Site deployed to Netlify
- [ ] Test URL works (YOUR-SITE.netlify.app)
- [ ] Environment variables added
- [ ] Custom domain added (bycaliskan.com)
- [ ] DNS records configured at registrar
- [ ] DNS propagated (check dnschecker.org)
- [ ] HTTPS certificate issued
- [ ] Site loads at https://bycaliskan.com
- [ ] Can login successfully
- [ ] All features work
- [ ] Email domain configured (optional)
- [ ] Email domain verified (optional)
- [ ] Test email sends successfully

---

## 🎉 You're Live!

Once DNS propagates and HTTPS is enabled:

**Your jewelry management system will be live at:**
- ✅ https://bycaliskan.com
- ✅ https://www.bycaliskan.com

**Automatic updates**:
- Just push to GitHub
- Netlify rebuilds automatically
- Changes live in 2-3 minutes

**Secure and professional**:
- ✅ HTTPS encryption
- ✅ Global CDN
- ✅ Fast loading worldwide
- ✅ Automatic scaling

---

## 📝 Summary

**Total Time**: ~20 minutes + DNS wait (1-48 hours)

**Steps**:
1. ✅ Create Netlify account
2. ✅ Push code to GitHub
3. ✅ Connect GitHub to Netlify
4. ✅ Add environment variables
5. ✅ Add custom domain
6. ✅ Configure DNS
7. ⏱️ Wait for DNS
8. ✅ Enable HTTPS
9. 🎉 GO LIVE!

---

**Ready to start? Follow Step 1 above!**

**Questions or stuck?** Check the Troubleshooting section or Netlify support.
