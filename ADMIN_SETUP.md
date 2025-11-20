# Admin Setup Instructions

## Creating the First Admin User

After deploying the application, you need to promote at least one user to admin status.

### Method 1: Using SQL (Recommended for Production)

1. Log in to the application at least once using Replit Auth
2. Go to your database console (Database pane in Replit)
3. Run the following SQL to promote your user to admin:

```sql
UPDATE users SET is_admin = true WHERE email = 'your-email@example.com';
```

Replace `your-email@example.com` with your actual email address.

### Method 2: Using the Admin Promotion API (Development Only)

**CRITICAL**: This method requires the `ENABLE_ADMIN_PROMOTION` environment variable to be set to `true`. This should **NEVER** be enabled in production!

1. Add the environment variable:
   - In Replit: Go to Tools → Secrets
   - Add: `ENABLE_ADMIN_PROMOTION` = `true`

2. Restart your application

3. Log in to the application

4. Find your user ID from the database:
   ```sql
   SELECT id, email, is_admin FROM users WHERE email = 'your-email@example.com';
   ```

5. Call the promotion endpoint:
   ```bash
   curl -X POST https://your-app.replit.app/api/admin/promote \
     -H "Content-Type: application/json" \
     -H "Cookie: connect.sid=YOUR_SESSION_COOKIE" \
     -d '{"userId": "YOUR_USER_ID"}'
   ```

6. **IMPORTANT**: After promoting yourself, immediately remove or set `ENABLE_ADMIN_PROMOTION` to `false`

## Environment Variables

### Required for All Environments
- `DATABASE_URL` - PostgreSQL connection string (auto-configured by Replit)
- `SESSION_SECRET` - Session encryption secret (auto-configured by Replit)
- `REPL_ID` - Replit project ID (auto-configured by Replit)

### Optional / Development Only
- `ENABLE_ADMIN_PROMOTION` - Set to `true` only during initial setup to enable admin promotion endpoint

## Security Notes

- **NEVER** enable `ENABLE_ADMIN_PROMOTION` in production
- Use Method 1 (SQL) for production admin creation
- Only grant admin access to trusted users
- Regularly audit the admin user list
- Monitor admin actions in application logs
- Consider implementing audit trails for admin operations

## Temporary Email Security Model

This application implements a **public temporary email** model:
- Anyone with a temporary email ID can view its messages
- Emails expire automatically after 1 hour
- This is by design for disposable email services
- Do not use for sensitive information
- Messages are public to anyone who knows the email address
