# Automatic Email Notifications Setup Guide

This guide explains how to configure automatic email notifications for your jewelry management system using **admin@deseojewelry.com** as the sender.

---

## 🎯 What This Does

When you add a new user through **Settings → Users → Add User**, the system will automatically:

1. ✅ Create the user account
2. ✅ Send a professional welcome email to the new user
3. ✅ Copy (CC) the admin email on the notification
4. ✅ Include role information and access details

---

## 📧 Email Features

### Welcome emails include:
- **Personalized greeting** with the user's name
- **Role badge** (Admin, Manager, or User) with color coding
- **Access level description** explaining what they can do
- **Login button** to access the dashboard
- **Security notice** about unexpected emails
- **Admin contact information** for support

### Email sent from:
```
Deseo Jewelry <admin@deseojewelry.com>
```

---

## 🛠️ Setup Instructions

### Step 1: Create a Resend Account

1. Go to [https://resend.com](https://resend.com)
2. Sign up for a free account (100 emails/day free tier)
3. Verify your email address

### Step 2: Verify Your Domain (admin@deseojewelry.com)

**Option A: Full Domain Verification (Recommended)**

1. In Resend dashboard, go to **Domains**
2. Click **Add Domain**
3. Enter: `deseojewelry.com`
4. Add the provided DNS records to your domain:
   - TXT record for verification
   - DKIM, SPF, and DMARC records for deliverability
5. Wait for DNS propagation (can take 24-48 hours)
6. Once verified, you can send from `admin@deseojewelry.com`

**Option B: Test with Resend's Domain (Quick Start)**

1. Use Resend's test domain for immediate testing
2. Emails will come from: `onboarding@resend.dev`
3. This is great for testing but not recommended for production

### Step 3: Get Your API Key

1. In Resend dashboard, go to **API Keys**
2. Click **Create API Key**
3. Name it: `Jewelry Management System`
4. Select permissions: **Full Access** or **Sending access**
5. Copy the API key (starts with `re_...`)

### Step 4: Configure in Your Application

1. **Login to your application**
2. **Navigate to**: Settings → General (Settings icon tab)
3. **Scroll down to**: "📧 Email Notifications (Resend)"
4. **Paste your API key** in the "Resend API Key" field
5. **Verify** that "Admin Contact Email" shows: `admin@deseojewelry.com`
6. **Click** "Save All Settings"

---

## ✅ Testing the Setup

### Test 1: Create a Test User

1. Go to **Settings → Users**
2. Click **Add User**
3. Fill in:
   - Email: Your test email (e.g., `test@yourpersonalemail.com`)
   - Full Name: `Test User`
   - Role: `User`
4. Click **Create User**
5. Watch for "Sending Welcome Email..." indicator
6. Check your test email inbox

### Test 2: Verify Email Contents

The welcome email should:
- ✅ Come from `Deseo Jewelry <admin@deseojewelry.com>` (or resend test domain)
- ✅ Have subject: "Welcome to Deseo Jewelry - Account Created"
- ✅ Show user's name and email
- ✅ Display role badge
- ✅ Include login button
- ✅ Show admin contact info

---

## 🔧 Advanced Configuration

### Customize Business Name

1. Go to **Settings → General**
2. Update **Business Name** field
3. This will appear in all emails

### Customize Admin Email

1. Go to **Settings → General**
2. Update **Admin Contact Email**
3. This email will:
   - Be CC'd on all user welcome emails
   - Be shown as support contact
   - Be used as the "From" address

### Environment Variables (Optional)

For advanced users, you can set these in Supabase Edge Functions:

```bash
RESEND_API_KEY=re_your_key_here
FROM_EMAIL=admin@deseojewelry.com
APP_URL=https://yourdomain.com
```

**Note**: The `RESEND_API_KEY` is automatically synced from your Business Settings to Supabase environment variables.

---

## 📊 Email Limits

### Resend Free Tier
- ✅ 100 emails per day
- ✅ 3,000 emails per month
- ✅ All features included

### Resend Pro Tier ($20/month)
- ✅ 50,000 emails per month
- ✅ Dedicated IP option
- ✅ Priority support

Most small businesses find the free tier sufficient for user management emails.

---

## 🐛 Troubleshooting

### Problem: Emails Not Sending

**Check:**
1. ✅ API key is correct in Settings → General
2. ✅ API key has "Sending access" permission
3. ✅ Domain is verified in Resend (for custom domain)
4. ✅ Check browser console for error messages
5. ✅ Verify Resend dashboard shows sent emails

**Browser Console Check:**
- Open DevTools (F12)
- Go to Console tab
- Create a user
- Look for success/error messages

### Problem: Emails Go to Spam

**Solutions:**
1. ✅ Verify your domain in Resend
2. ✅ Add all DNS records (SPF, DKIM, DMARC)
3. ✅ Ask recipients to whitelist `admin@deseojewelry.com`
4. ✅ Use consistent "From" address

### Problem: Can't Verify Domain

**Quick Fix:**
- Use Resend's test domain: `onboarding@resend.dev`
- Update `FROM_EMAIL` environment variable (contact developer)
- Domain verification can be done later

### Problem: "Email sending skipped (API key not configured)"

**This means:**
- The system works, but email isn't configured yet
- User is still created successfully
- Follow Steps 1-4 above to enable emails

---

## 🎨 Email Template Customization

The email template includes:
- **Responsive design** (mobile-friendly)
- **Gradient header** with diamond icon
- **Color-coded role badges**
  - 🔴 Admin - Red badge
  - 🔵 Manager - Blue badge
  - 🟢 User - Green badge
- **Professional footer** with contact info

To customize the template, contact your developer to modify:
```
supabase/functions/send-user-welcome-email/index.ts
```

---

## 🔐 Security Best Practices

1. ✅ **Never share** your Resend API key
2. ✅ **Rotate keys** regularly (every 6 months)
3. ✅ **Use different keys** for production and testing
4. ✅ **Monitor** email logs in Resend dashboard
5. ✅ **Verify domain** to prevent spoofing

---

## 📞 Support

### Need Help?

**Option 1: Check Logs**
- Open browser DevTools (F12)
- Check Console tab for errors

**Option 2: Resend Support**
- Visit: [https://resend.com/docs](https://resend.com/docs)
- Email: support@resend.com

**Option 3: System Admin**
- Contact: admin@deseojewelry.com

---

## 📝 Summary Checklist

- [ ] Created Resend account
- [ ] Verified domain or using test domain
- [ ] Generated API key
- [ ] Added API key to Settings → General
- [ ] Verified admin email is correct
- [ ] Saved settings
- [ ] Created test user
- [ ] Received test email
- [ ] Emails going to inbox (not spam)

---

## 🚀 Next Steps

Once emails are working:

1. **Create real users** for your team
2. **Monitor delivery** in Resend dashboard
3. **Verify domain** for production use
4. **Customize business name** if needed
5. **Upgrade plan** if you need more emails

---

**Last Updated**: 2025-11-30
**Version**: 1.0
**System**: Jewelry Management Platform
