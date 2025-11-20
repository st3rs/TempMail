# TempMail - Temporary Email Generator

A modern, full-featured temporary email service built with React, Express, and PostgreSQL. Features a public interface for generating disposable email addresses and a comprehensive admin panel for managing domains and monitoring activity.

## Project Status

**Production Ready** - All MVP features complete and tested end-to-end

## Features

### Public Interface
- **Landing Page**: Modern Material Design hero with gradient backgrounds
- **Email Generator**: One-click temporary email generation from multiple domains
- **Inbox View**: Real-time message viewing with auto-refresh
- **Message Reader**: Full email content display with sender/subject/body

### Admin Panel
- **Dashboard**: Real-time statistics (total domains, emails, messages)
- **Domain Management**: Full CRUD operations for email domains
- **Email Logs**: Monitor all generated emails and message counts
- **Secure Access**: Role-based authentication with Replit Auth

## Tech Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query v5
- **UI Components**: Shadcn/ui + Radix UI
- **Styling**: Tailwind CSS with custom design system
- **Fonts**: Inter (UI) + JetBrains Mono (code/emails)

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL (Neon via Replit)
- **ORM**: Drizzle ORM with Drizzle Kit
- **Authentication**: Replit Auth (OpenID Connect)
- **Session**: express-session with PostgreSQL store
- **Validation**: Zod with drizzle-zod integration

## Architecture

### Database Schema

**users** - Authentication and user management
- id, email, firstName, lastName, isAdmin, profileImageUrl
- Managed by Replit Auth

**sessions** - Session storage (required for Replit Auth)
- sid, sess, expire

**domains** - Email domain management
- id, domain, isActive, createdAt
- Seeded with 3 active domains on first run

**tempEmails** - Generated temporary emails
- id, email, domainId (FK), expiresAt, createdAt
- Expires after 1 hour

**messages** - Received emails
- id, tempEmailId (FK), sender, subject, body, receivedAt
- Public access by design (disposable email model)

### Security Model

**Authentication**:
- Replit Auth for user authentication
- Session-based authentication with PostgreSQL storage
- Automatic session management and CSRF protection

**Authorization**:
- Public routes: Landing, email generation, message viewing
- Protected routes: Admin dashboard, domain management, email logs
- Role-based access control via `isAdmin` flag

**Data Security**:
- All API routes use Zod validation
- Input sanitization and type checking
- Environment-based configuration
- Admin promotion protected by env flag

**Temporary Email Model**:
- Messages are publicly accessible by temp email ID (by design)
- This is standard for disposable email services
- Emails expire automatically after 1 hour
- Not intended for sensitive information

## API Routes

### Public API
- `GET /api/domains/active` - List active domains
- `POST /api/emails/generate` - Generate temp email
- `GET /api/messages/:tempEmailId` - Get messages for temp email
- `POST /api/test/message` - Create test message (development)

### Admin API (requires authentication + admin role)
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/domains` - List all domains
- `POST /api/admin/domains` - Create domain
- `PATCH /api/admin/domains/:id` - Update domain
- `DELETE /api/admin/domains/:id` - Delete domain
- `GET /api/admin/email-logs` - List temp emails with counts

### Auth API
- `GET /api/login` - Initiate Replit Auth login
- `GET /api/callback` - Auth callback handler
- `GET /api/logout` - Logout and clear session
- `GET /api/auth/user` - Get current user
- `POST /api/admin/promote` - Promote user to admin (requires `ENABLE_ADMIN_PROMOTION=true`)

## Setup Instructions

### Initial Setup

1. **Dependencies**: Already installed via Replit packager
2. **Database**: Auto-created PostgreSQL instance (Neon)
3. **Environment**: Auto-configured by Replit (DATABASE_URL, SESSION_SECRET, REPL_ID)

### Creating First Admin User

See [ADMIN_SETUP.md](./ADMIN_SETUP.md) for detailed instructions.

**Recommended Method (Production)**:
```sql
UPDATE users SET is_admin = true WHERE email = 'your-email@example.com';
```

**Alternative Method (Development Only)**:
1. Set `ENABLE_ADMIN_PROMOTION=true` in Secrets
2. Restart application
3. Use `/api/admin/promote` endpoint
4. Remove or disable the env variable

### Database Migrations

```bash
# Push schema changes to database
npm run db:push

# Force push (if needed)
npm run db:push --force

# Generate migrations (optional)
npm run db:generate
```

### Running the Application

```bash
npm run dev
```

Starts both frontend (Vite) and backend (Express) on port 5000.

## Design System

Comprehensive design guidelines in [design_guidelines.md](./design_guidelines.md):
- **Colors**: Material Design color palette with light/dark themes
- **Typography**: Inter for UI, JetBrains Mono for technical content
- **Spacing**: Consistent 4/6/8 spacing scale
- **Components**: Shadcn/ui with custom variants
- **Interactions**: Subtle hover/active states with elevation

## Project Structure

```
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/              # Shadcn components
│   │   │   └── app-sidebar.tsx  # Admin sidebar
│   │   ├── hooks/
│   │   │   └── useAuth.ts       # Authentication hook
│   │   ├── lib/
│   │   │   ├── queryClient.ts   # TanStack Query setup
│   │   │   └── authUtils.ts     # Auth utilities
│   │   ├── pages/
│   │   │   ├── landing.tsx      # Public landing page
│   │   │   ├── home.tsx         # Email generator
│   │   │   └── admin/           # Admin pages
│   │   ├── App.tsx              # Root component
│   │   └── index.css            # Global styles
│   └── index.html
├── server/
│   ├── db.ts                    # Database connection
│   ├── storage.ts               # Storage interface & implementation
│   ├── replitAuth.ts            # Replit Auth setup
│   ├── routes.ts                # API routes
│   ├── vite.ts                  # Vite dev server
│   └── index.ts                 # Express server
├── shared/
│   └── schema.ts                # Drizzle schema + Zod validation
├── drizzle/
│   └── seed.ts                  # Database seed data
├── design_guidelines.md         # Design system documentation
├── ADMIN_SETUP.md              # Admin setup instructions
└── replit.md                   # This file
```

## Testing

End-to-end tests verify:
- Authentication flow (login/logout)
- Email generation and message viewing
- Admin dashboard and statistics
- Domain management (CRUD)
- Email logs and monitoring
- Access control and authorization

## Known Behaviors

- Temporary emails expire after 1 hour
- Messages are public to anyone with the temp email ID (by design)
- Admin promotion endpoint is disabled by default (security)
- First-time setup requires manual admin user creation
- Session cookies required for authenticated routes

## Security Considerations

1. **Admin Promotion**: Only enable `ENABLE_ADMIN_PROMOTION` during initial setup
2. **Message Privacy**: Temp emails are public by design - don't use for sensitive data
3. **Session Security**: Uses secure session cookies with PostgreSQL storage
4. **Input Validation**: All API routes validate input with Zod schemas
5. **CSRF Protection**: Session middleware includes CSRF protection

## Future Enhancements

Potential features for future releases:
- Email forwarding to real addresses
- Custom email prefixes
- Longer expiration times (configurable)
- Email attachments support
- Webhook notifications for new messages
- API rate limiting
- Email search and filtering
- Spam filtering
- Multiple language support
- Dark mode persistence

## Development Guidelines

See [development_guidelines](development_guidelines) for:
- Code style and conventions
- Component structure
- API design patterns
- Database best practices
- Testing requirements

## Support

For issues or questions:
1. Check [ADMIN_SETUP.md](./ADMIN_SETUP.md) for setup help
2. Review [design_guidelines.md](./design_guidelines.md) for UI/UX standards
3. Contact Replit support for platform-specific issues
