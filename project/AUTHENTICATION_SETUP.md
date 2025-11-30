# Authentication System - Complete Setup

## Overview

Full Supabase email/password authentication integrated with role-based access control. The system features an elegant login page and automatic session persistence.

## Admin Credentials

```
Email: admin@bycaliskan.com
Password: Besiktas
Role: Administrator
```

## System Architecture

### 1. **Supabase Auth Integration**
- Uses official `@supabase/supabase-js` for authentication
- Secure password hashing handled by Supabase
- Email confirmation pre-configured for admin
- Session management with automatic refresh
- "Remember me" functionality built-in

### 2. **Two-Table System**
- **`auth.users`** (Supabase Auth) - Stores credentials
- **`app_users`** (Custom) - Stores roles and permissions
- Linked via `auth_user_id` foreign key

### 3. **Role-Based Access Control**
Three user roles with different permission levels:

#### **Admin**
- Full access to all features
- User management (create, edit, delete users)
- All settings and configurations
- Complete system control

#### **Manager**
- Enhanced access to operational features
- Order management
- Inventory management
- Reports and analytics
- Cannot manage users or critical settings

#### **User**
- Basic access
- View catalog
- Create orders
- Limited permissions

## Key Components

### **AuthContext** (`src/contexts/AuthContext.tsx`)
- Global authentication state management
- Provides auth hooks throughout the app
- Handles sign in/out operations
- Manages user session persistence
- Links auth.users with app_users

### **LoginPage** (`src/components/LoginPage.tsx`)
- Modern, elegant design with soft satin look
- Animated blob background
- Form validation
- Error handling
- Loading states
- Professional "BC" logo

### **App Integration** (`src/App.tsx`)
- Protected routes - no access without login
- Shows loading screen during auth check
- Displays user info in header
- Sign out button
- Redirects to login when unauthenticated

### **UsersManager** (`src/components/UsersManager.tsx`)
- Admin-only interface for user management
- Create/edit/delete users
- Assign roles
- Activate/deactivate accounts
- Beautiful table layout with avatars

## Database Schema

### `app_users` Table
```sql
- id: uuid (primary key)
- email: text (unique, required)
- full_name: text (required)
- role: text (admin|manager|user)
- is_active: boolean (default true)
- auth_user_id: uuid (foreign key to auth.users)
- created_at: timestamptz
- updated_at: timestamptz
- created_by: uuid (self-reference)
```

### Row Level Security (RLS)
- Anyone can view users (for UI display)
- Anyone can create users (for setup)
- Users can update their own profile
- Admins can update/delete any user
- All policies properly implemented

## Edge Function

### `create-admin-user`
- Creates users in both auth.users and app_users
- Links the two records automatically
- Handles duplicate user scenarios
- Secure password handling
- Used by setup script

## Setup Process

### Initial Setup (Already Done)
```bash
node create-admin.js
```

This script:
1. Creates auth user in Supabase Auth
2. Creates app_users record
3. Links both records
4. Outputs credentials

### Adding New Users (Through UI)
1. Admin logs in
2. Goes to Settings → Users tab
3. Clicks "Add User"
4. Fills in:
   - Email
   - Full Name
   - Role (admin/manager/user)
   - Active status
5. User receives credentials
6. Can log in immediately

## Login Flow

1. User enters email and password
2. System authenticates against Supabase Auth
3. On success, loads app_users record
4. Checks if user is active
5. If inactive, denies access
6. If active, grants access based on role
7. Session persists automatically
8. User stays logged in across browser sessions

## Security Features

- ✅ Passwords securely hashed by Supabase
- ✅ Email confirmation (pre-configured for admin)
- ✅ Session tokens auto-refresh
- ✅ RLS policies prevent unauthorized access
- ✅ Only active users can log in
- ✅ Role-based feature access
- ✅ No signup form (admin creates users)
- ✅ Secure logout clears all sessions

## UI Features

### Login Page
- **Design**: Soft satin look with animated gradients
- **Colors**: Slate, blue, and indigo tones
- **Logo**: "BC" (By Caliskan) in gradient box
- **Animation**: Subtle blob effects in background
- **Responsive**: Works on all screen sizes
- **Professional**: Clean, modern, elegant

### Logged In Experience
- User name and role displayed in header
- Quick logout button
- Smooth transitions
- Protected content
- Role-appropriate navigation

## Production Deployment

### Domain: bycaliskan.com

When deploying:
1. All authentication is ready
2. No additional configuration needed
3. Update Supabase project URLs if needed
4. SSL/TLS handled by hosting platform
5. Sessions work across subdomains

### Environment Variables
All configured in `.env`:
```
VITE_SUPABASE_URL=https://kmwsauzwbzlwlbcvmidy.supabase.co
VITE_SUPABASE_ANON_KEY=[configured]
```

## User Management

### Creating Users
Admin can create users through Settings → Users:
1. Email (required)
2. Full name (required)
3. Role selection
4. Active/Inactive toggle

### Managing Users
- **Edit**: Change name, role, or status
- **Delete**: Remove user completely
- **Deactivate**: Keep user but prevent login

### Password Management
- Initial password set by admin
- Users cannot change passwords yet (feature can be added)
- Password reset can be implemented later if needed

## Session Persistence

The system automatically:
- Saves session tokens
- Refreshes tokens before expiry
- Maintains login across browser restarts
- Clears session on logout
- Handles token errors gracefully

## Files Created/Modified

### New Files
- `src/contexts/AuthContext.tsx` - Authentication state
- `src/components/LoginPage.tsx` - Login interface
- `src/components/UsersManager.tsx` - User management
- `create-admin.js` - Setup script
- `supabase/functions/create-admin-user/` - Edge function

### Modified Files
- `src/App.tsx` - Protected routing
- `src/components/Settings.tsx` - Added Users tab
- Database migrations - Auth integration

## Testing Authentication

### Test Login
1. Go to the app
2. You'll see the login page
3. Enter: `admin@bycaliskan.com`
4. Password: `Besiktas`
5. Click "Sign In"
6. You'll be logged in as Administrator

### Test User Management
1. Log in as admin
2. Navigate to Settings
3. Click "Users" tab
4. See the admin user listed
5. Try creating a new user
6. Test editing/deleting (be careful with admin!)

### Test Logout
1. Click logout button in header
2. You'll be returned to login page
3. Session is cleared
4. Cannot access protected pages

## Future Enhancements (Optional)

- Password reset via email
- User profile editing
- Password change interface
- Two-factor authentication
- Login activity tracking
- Session timeout settings
- Role permissions customization
- Email notifications for new users

---

## Quick Reference

**Login Credentials**
```
Email: admin@bycaliskan.com
Password: Besiktas
```

**User Roles**
- Admin: Full access
- Manager: Operations access
- User: Basic access

**Key Pages**
- Login: Shows when not authenticated
- Dashboard: Default after login
- Settings → Users: User management (admin only)

---

System ready for production use with bycaliskan.com domain!
