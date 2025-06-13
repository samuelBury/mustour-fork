# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Development server**: `yarn dev` (runs on port 3001 with Turbopack)
- **Build**: `yarn build` (includes Prisma generation)
- **Lint**: `yarn lint`
- **Database push**: `yarn generate` (pushes Prisma schema to database)
- **Create subscription products**: `yarn createProduct` (populates database with Stripe products)

## Architecture Overview

This is a multi-tenant travel management SaaS platform built with Next.js 15 App Router and TypeScript. The application follows a layered architecture with clear separation between presentation, business logic, and data access layers.

### Core Tech Stack
- **Frontend**: Next.js 15 with App Router, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes + tRPC for type-safe APIs
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Lucia Auth with OAuth providers (Google, Facebook, GitHub, Magic Link)
- **State Management**: Redux Toolkit + Jotai for specific atomic state
- **Internationalization**: next-intl (English/French)
- **Payments**: Stripe with subscription management
- **Storage**: Cloudflare R2 for file uploads

### Project Structure

**Route Organization:**
- `/app/[locale]/` - Internationalized routes
  - `(protected)/` - Authenticated routes (dashboard, admin)
  - `(withLayout)/` - Public pages with layout
- `/components/` - Reusable UI components organized by feature
- `/lib/` - Core utilities, database client, authentication
- `/server/` - tRPC router definitions
- `/actions/` - Server actions for mutations
- `/repository/` - Data access layer
- `/services/` - Business logic layer

**Domain-Specific Features:**
- **Flight/** - Flight booking and management
- **Autocar/** - Bus/coach transportation
- **Hosting/** - Accommodation with complex pricing system
- **Trip/** - Trip planning and organization
- **ClientSheet/** - Client relationship management

### Key Architectural Patterns

**Prisma Schema Organization:**
- Schema is split across multiple `.prisma` files by domain (users, flights, autocars, hosting, trips)
- Located in `/prisma/` directory
- Use `yarn generate` to push schema changes to database

**Authentication Flow:**
- Lucia Auth handles session management
- OAuth providers configured in `/lib/auth/`
- Protected routes use middleware for authentication checks

**Data Layer:**
- Repository pattern for data access (`/repository/`)
- Service layer for business logic (`/services/`)
- tRPC provides type-safe API endpoints

**Complex Pricing System:**
- Accommodation pricing supports multiple periods, room types, and age combinations
- Pricing logic in `/lib/services/hosting/`
- Database models support flexible pricing structures

**File Upload System:**
- Cloudflare R2 integration for secure file storage
- Document tracking with entity relationships
- FileUpload component supports drag-and-drop with progress tracking

### Multi-tenancy & Subscriptions

- Subscription-based SaaS model with Stripe integration
- Feature quotas enforced per subscription plan
- Admin dashboard for user and subscription management
- Payment links and products configured in `/app/constants/stripe.ts`

### Development Notes

- Port 3001 is used for development to avoid conflicts
- Turbopack enabled for faster builds
- Database schema changes require running `yarn generate`
- i18n messages located in `/messages/` directory
- Environment variables defined in `.env` (see `.env.example`)