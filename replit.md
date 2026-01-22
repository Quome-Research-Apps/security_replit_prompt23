# ChatFlow - Real-time Messaging Application

## Overview

ChatFlow is a real-time messaging application that enables users to have private conversations and group chats. The application features WebSocket-based real-time communication, user authentication via Replit Auth, online presence tracking, and a modern React-based UI with dark/light theme support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Build Tool**: Vite with custom plugins for Replit integration
- **Real-time**: Custom WebSocket client with automatic reconnection

The frontend follows a component-based architecture with:
- Page components in `client/src/pages/`
- Reusable UI components in `client/src/components/`
- Custom hooks in `client/src/hooks/`
- Utility functions in `client/src/lib/`

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **Real-time**: WebSocket server (ws library) integrated with HTTP server
- **Session Management**: Express sessions with PostgreSQL store (connect-pg-simple)

The backend uses a layered architecture:
- Routes defined in `server/routes.ts`
- Database operations abstracted in `server/storage.ts`
- Authentication handled in `server/replit_integrations/auth/`

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)

Database tables:
- `users` - User accounts (managed by Replit Auth)
- `sessions` - Session storage for authentication
- `conversations` - Chat conversations (direct messages and groups)
- `conversation_members` - Many-to-many relationship for conversation participants
- `messages` - Chat messages with sender and conversation references

### Authentication
- **Provider**: Replit Auth (OpenID Connect)
- **Session Storage**: PostgreSQL-backed sessions
- **Implementation**: Passport.js with custom OIDC strategy

Authentication flow is handled entirely by the Replit Auth integration, with user data automatically synced to the database on login.

### Real-time Communication
- WebSocket server runs on the same HTTP server as Express
- Session sharing between HTTP and WebSocket connections
- Online presence tracking with broadcast to relevant users
- Message delivery scoped to conversation members only

## External Dependencies

### Database
- PostgreSQL database (provisioned via Replit)
- Connection string provided via `DATABASE_URL` environment variable

### Authentication
- Replit Auth service (OIDC provider)
- Required environment variables: `ISSUER_URL`, `REPL_ID`, `SESSION_SECRET`

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `express` / `express-session` - Web server and session management
- `ws` - WebSocket server
- `passport` / `openid-client` - Authentication
- `@tanstack/react-query` - Data fetching and caching
- `@radix-ui/*` - Accessible UI primitives via shadcn/ui

### Development Tools
- `vite` - Frontend build and dev server
- `tsx` - TypeScript execution for server
- `esbuild` - Production bundling for server code