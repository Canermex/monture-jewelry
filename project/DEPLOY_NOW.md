# 🚀 Deploy Your App to bycaliskan.com NOW!

Follow these steps to get your app live in **15 minutes**.

---

## ⚡ Quick Deploy (Vercel - Recommended)

### Step 1: Install Vercel (1 minute)

```bash
npm install -g vercel
```

### Step 2: Build Your App (1 minute)

```bash
npm run build
```

You should see:
```
✓ built in 23.06s
```

### Step 3: Deploy (2 minutes)

```bash
vercel login
```

Enter your email, click the verification link.

Then:

```bash
vercel
```

Answer the prompts:
- **Set up and deploy?** `Y`
- **Which scope?** Choose your account
- **Link to existing project?** `N`
- **Project name?** `jewelry-management` (or whatever you prefer)
- **Directory?** `.` (press Enter)
- **Override settings?** `N` (press Enter)

Wait for deployment...

You'll get a URL like: `https://jewelry-management-xyz.vercel.app`

**Test it!** Open that URL and verify your app works.

### Step 4: Deploy to Production (1 minute)

```bash
vercel --prod
```

You'll get your production URL.

### Step 5: Add Your Custom Domain (5 minutes)

1. **Go to**: https://vercel.com/dashboard
2. **Select** your project
3. **Click**: Settings → Domains
4. **Type**: `bycaliskan.com`
5. **Click**: Add

Vercel will show you DNS records like:

```
Type: A
Name: @
Value: 76.76.21.21
```

### Step 6: Update DNS at Your Domain Registrar (5 minutes)

**Where did you buy bycaliskan.com?**

<details>
<summary><strong>GoDaddy</strong></summary>

1. Login to GoDaddy
2. My Products → Domains
3. Click on **bycaliskan.com**
4. Manage DNS
5. Add these records:

```
Type: A
Name: @
Value: 76.76.21.21
TTL: 600
```

```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: 600
```

6. Save
</details>

<details>
<summary><strong>Namecheap</strong></summary>

1. Login to Namecheap
2. Domain List → Manage
3. Advanced DNS
4. Add these records:

```
Type: A Record
Host: @
Value: 76.76.21.21
TTL: Automatic
```

```
Type: CNAME Record
Host: www
Value: cname.vercel-dns.com
TTL: Automatic
```

5. Save
</details>

<details>
<summary><strong>Cloudflare</strong></summary>

1. Login to Cloudflare
2. Select **bycaliskan.com**
3. DNS → Records
4. Add record:

```
Type: A
Name: @
IPv4 address: 76.76.21.21
Proxy status: Proxied (orange cloud)
```

```
Type: CNAME
Name: www
Target: cname.vercel-dns.com
Proxy status: Proxied (orange cloud)
```

5. Save
</details>

<details>
<summary><strong>Other Registrar</strong></summary>

Add these DNS records:

```
Type: A
Name: @ (or leave blank for root)
Value: 76.76.21.21
```

```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
```
</details>

### Step 7: Add Environment Variables (2 minutes)

In Vercel Dashboard:

1. **Project** → Settings → Environment Variables
2. **Add** these (one by one):

```
Name: VITE_SUPABASE_URL
Value: https://kmwsauzwbzlwlbcvmidy.supabase.co
```

```
Name: VITE_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imttd3NhdXp3Ynpsd2xiY3ZtaWR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDQ0MTUsImV4cCI6MjA3NzY4MDQxNX0.HnvYWsNNOGvMioswyOMAHyyLzNnanhkuP7RVCZDX8tk
```

```
Name: VITE_ANTHROPIC_API_KEY
Value: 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
```

3. **Redeploy**: Deployments → Click "..." → Redeploy

---

## ⏱️ Wait for DNS (24-48 hours)

DNS changes can take time. Check progress at:
- https://dnschecker.org

Enter `bycaliskan.com` and check if it points to Vercel's IP.

---

## ✅ Verify It Works

After DNS propagates:

1. **Visit**: https://bycaliskan.com
2. **Check**:
   - ✅ Site loads
   - ✅ HTTPS lock icon (🔒) shows
   - ✅ Can login
   - ✅ 3D models work
   - ✅ Database works

---

## 🎉 You're Live!

Your jewelry management system is now live at:
- **https://bycaliskan.com**
- **https://www.bycaliskan.com**

---

## 🔄 Future Updates

To update your live site:

```bash
# Make changes to your code
# Then:
npm run build
vercel --prod
```

Your site updates in seconds!

---

## 📧 Setup Email Domain (Optional)

For emails to send from `admin@bycaliskan.com`:

1. **Go to**: https://resend.com/domains
2. **Add domain**: `bycaliskan.com`
3. **Add DNS records** Resend provides to your domain
4. **Wait** for verification (24 hours)
5. **Done!** Emails now send from your domain

See **EMAIL_SETUP_GUIDE.md** for details.

---

## 🆘 Need Help?

**DNS not working after 48 hours?**
- Clear your browser cache
- Try incognito mode
- Check https://dnschecker.org
- Contact your domain registrar support

**Site not loading?**
- Check Vercel deployment logs
- Verify environment variables
- Check browser console (F12)

**App errors?**
- Check Vercel logs
- Verify Supabase is accessible
- Check environment variables match .env file

---

## 🎯 Summary of Commands

```bash
# One-time setup
npm install -g vercel
vercel login

# Every deployment
npm run build
vercel --prod
```

**That's it!** Your app is now live at bycaliskan.com 🎉

---

**Current Status:**
- ✅ App built and ready
- ✅ Deployment configs created (vercel.json, netlify.toml)
- ⏳ Waiting for you to deploy
- ⏳ Waiting for DNS configuration

**Start now with Step 1!** ⬆️
