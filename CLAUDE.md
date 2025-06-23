# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Development server**: `yarn dev` (runs on port 3001 with Turbopack)
- **Build**: `yarn build` (includes Prisma generation)
- **Lint**: `yarn lint`
- **Database push**: `yarn generate` (pushes Prisma schema to database)
- **Create subscription products**: `yarn createProduct` (populates database with Stripe products)

## Development Rules & Guidelines

### Core Development Principles
- **Simplicity First**: Always prefer simple solutions over complex ones. Check existing implementations before creating new code
- **DRY Principle**: Avoid code duplication - search the codebase for similar functionality before implementing
- **Environment Awareness**: Write code that adapts to dev, test, and prod environments using proper environment variables
- **Clean Architecture**: Keep files under 200-300 lines, maintain clear separation of concerns
- **No Production Mocking**: Only use mocking/stubbing for tests, never for dev/prod environments
- **Incremental Changes**: Make only requested changes or well-understood related modifications
- **Never Overwrite .env**: Always ask before modifying environment configuration

### Layered Architecture (MVC Pattern)

This project follows a strict 3-layer architecture aligned with the existing codebase structure:

**Controllers Layer** (Input validation & routing):
- **API Routes**: `/app/api/[resource]/route.ts` - RESTful endpoints
- **Server Actions**: `/actions/[action].ts` - Form submissions and mutations (flat structure, no subfolders)
- **tRPC Routes**: `/server/` - Type-safe API endpoints
- **Responsibilities**: 
  - Input validation with Zod schemas
  - HTTP request/response handling
  - Calling appropriate services
  - Error response formatting

**Services Layer** (Business logic orchestration):
- **Location**: `/services/[resource]/*.service.ts`
- **Responsibilities**: 
  - Business logic implementation
  - Workflow orchestration
  - Cross-domain operations
  - Data transformation and aggregation
  - Calling multiple repositories if needed
- **Restrictions**: 
  - NO direct database access
  - NO input validation (assumes validated data)
  - NO HTTP handling

**Repository Layer** (Data access):
- **Structure**: `/repository/[resource]/queries.ts` and `/repository/[resource]/mutations.ts`
- **Database Import**: Always use `import { db } from "@/lib/database/db"`
- **Responsibilities**: 
  - Pure database operations
  - External API calls
  - Data persistence logic
- **Restrictions**: 
  - NO business logic
  - NO input validation
  - Only CRUD operations and data retrieval

### Authentication & Security
- **Framework**: Lucia Auth for all authentication (configured in `/lib/lucia/index.ts`)
- **OAuth Providers**: Google, Facebook, GitHub, Magic Link support
- **Session Management**: Lucia handles sessions, middleware protects routes
- **Route Protection**: Use `(protected)` route groups for authenticated pages
- **Security Headers**: Implement proper CORS, CSP, and security headers
- **Role-Based Access**: Implement RBAC for multi-tenant features

### Form Management & Validation
- **Form Library**: Always use React Hook Form for form state management
- **Validation**: Zod schemas for type-safe validation (define in `/types/`)
- **Component Structure**: 
  ```typescript
  import { useForm } from "react-hook-form";
  import { zodResolver } from "@hookform/resolvers/zod";
  // Wrap inputs with @/components/Form/LabelBlock
  ```
- **Button Components**: Use `@/components/Button`, set `type="button"` for non-submit actions
- **Database Objects**: Every DB object requires a `dbId` for update/create distinction
- **Dynamic Forms**: Use `useFieldArray` for dynamic lists (beds, photos, equipment)
- **Data Fetching**: Use SWR for fetching existing data in update scenarios
- **Error Display**: Show validation errors through LabelBlock components

### Next.js 15 App Router Patterns
- **Component Simplicity**: Keep components focused, move complex logic to custom hooks
- **Hook Organization**: Business logic in `/hooks/` directory with descriptive names
- **File Naming**: Descriptive names, consistent patterns (ComponentName.tsx, useHookName.ts)
- **Early Returns**: Improve readability with guard clauses (`if (!data) return null`)
- **Styling**: Tailwind CSS only, no separate CSS files or inline styles
- **Accessibility**: ARIA labels, proper tabIndex, keyboard navigation support
- **Function Declaration**: Arrow functions as constants (`const handleClick = () => {}`)
- **TypeScript**: Strict typing, never use `any`, define interfaces in `/types/`
- **Client Data**: SWR for client-side data fetching and caching
- **Internationalization**: Use next-intl with `/messages/` directory structure

### Error Handling & Logging
- **Centralized Logging**: Use `@utils/logger` for all error logging with contextual information
- **Error Context**: Include request IDs, user data, operation context in logs
- **Environment-Specific**: Full details in dev, sanitized logs in production
- **Prisma Error Handling**: Wrap all Prisma operations with `@/lib/handlers/withErrorHandling.ts`
- **Structured Responses**: Standardized error objects with proper HTTP status codes
- **Async Operations**: Always wrap in try-catch blocks for DB calls and API requests
- **Global Error Boundary**: Implement React error boundaries for unhandled errors
- **Error Monitoring**: Consider Sentry integration for production error tracking

### Database & Prisma Best Practices
- **Database Import**: Consistent use of `import { db } from "@/lib/database/db"`
- **Schema Organization**: Domain-split schemas in `/prisma/` (users, flights, hosting, etc.)
- **Repository Pattern**: Strict separation - only repositories access Prisma client
- **Input Validation**: Validate all inputs before database operations (in controllers)
- **Query Optimization**: Use proper indexing, select only needed fields, server-side filtering
- **Transactions**: Use Prisma transactions for complex multi-table operations
- **Migration Management**: Use `yarn generate` for schema changes
- **Row-Level Security**: Implement where needed for multi-tenant data isolation
- **Connection Management**: Proper connection pooling and cleanup

### TypeScript Excellence
- **Strict Typing**: Never use `any` - define proper types in `/types/` directory
- **Export Strategy**: Prefer named exports over default exports for better refactoring
- **Module Design**: Use ES modules, avoid circular dependencies
- **Interface Design**: Single responsibility principle for interfaces and types
- **Performance**: Code splitting with dynamic imports, lazy loading for large components
- **Generic Types**: Use generics for reusable type patterns
- **Utility Types**: Leverage TypeScript utility types (Pick, Omit, Partial, etc.)

### UI/UX Component System
- **Component Reusability**: Always search existing components before creating new ones
- **Design System**: Use consistent component patterns across the application
- **Component Architecture**: 
  - Keep components simple and focused on presentation
  - Extract business logic into custom hooks or container components
  - Use container pattern: `ComponentContainer` handles logic, `Component` handles UI
  - Props should be minimal and focused on what the component needs to render
- **Toast System**: 
  ```typescript
  import { toast } from "@/components/ui/use-toast";
  toast({
    title: "Opération réussie!",
    description: "Le type d'âge a été créé avec succès",
  });
  ```
- **Button Consistency**: Use `@/components/Button` with proper type attributes
- **Form Components**: Standardize with `@/components/Form/LabelBlock` wrapper
- **Loading States**: Implement skeleton components for better UX
- **File Uploads**: Use Cloudflare R2 integration with drag-and-drop support
- **Responsive Design**: Mobile-first approach with Tailwind breakpoints

### Project Structure Alignment
This structure aligns with the existing codebase organization:

- **`/actions/`**: Server actions for mutations (flat structure only)
- **`/app/[locale]/`**: Internationalized routes with locale-specific pages
  - **`(protected)/`**: Authenticated routes (dashboard, admin panel)
  - **`(withLayout)/`**: Public pages with consistent layout
- **`/app/constants/`**: Application-wide constants (Stripe config, feature flags)
- **`/components/`**: Domain-organized reusable UI components
  - **Feature folders**: Flight/, Hosting/, Trip/, etc.
  - **Shared folders**: ui/, Form/, Button/
- **`/hooks/`**: Custom hooks for state management and business logic
- **`/lib/`**: Core utilities, database client, authentication setup
- **`/server/`**: tRPC router definitions for type-safe APIs
- **`/services/`**: Business logic layer (calls repositories)
- **`/repository/`**: Data access layer (queries.ts + mutations.ts per domain)
- **`/types/`**: Shared TypeScript interfaces and Zod schemas
- **`/utils/`**: Pure utility functions and helpers

### Domain-Specific Implementation
- **Travel Domains**: Flight, Autocar, Hosting, Trip management
- **Complex Pricing**: Multi-period, room-type, age-combination pricing for accommodations
- **Multi-tenancy**: Subscription-based features with quota enforcement
- **File Management**: Document tracking with entity relationships
- **Client Management**: CRM functionality with ClientSheet components

### Performance & Security Guidelines
- **Bundle Optimization**: Remove unused dependencies, implement code splitting
- **Caching Strategy**: SWR for client-side caching, server-side caching where appropriate
- **Security Headers**: Implement CSP, CORS, security headers
- **Input Sanitization**: Zod validation prevents injection attacks
- **Memory Management**: Proper cleanup of connections and event listeners
- **SEO Optimization**: Server-side rendering with Next.js App Router
- **Monitoring**: Error tracking and performance monitoring setup

### Testing Strategy
- **Unit Testing**: Test business logic in hooks and services with proper mocking
- **Integration Testing**: Test API routes and database interactions
- **Component Testing**: Test UI components with React Testing Library
- **E2E Testing**: Critical user flows with Playwright or Cypress
- **Error Scenarios**: Test error handling and edge cases
- **Test Organization**: Descriptive test names, grouped by feature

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
- Lucia Auth handles session management (configured in `/lib/lucia/index.ts`)
- OAuth providers configured in `/lib/auth/` (Google, Facebook, GitHub, Magic Link)
- Protected routes use middleware for authentication checks (`middleware.ts`)
- Route groups organize protected vs public pages

**Data Layer:**
- Repository pattern for data access (`/repository/`) - queries.ts and mutations.ts per domain
- Service layer for business logic (`/services/`) - orchestrates repositories
- tRPC provides type-safe API endpoints (`/server/`) - replaces traditional REST where applicable

**Complex Pricing System:**
- Accommodation pricing supports multiple periods, room types, and age combinations
- Pricing logic in `/services/hosting/` following the service layer pattern
- Database models support flexible pricing structures with proper normalization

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

- **Port Configuration**: Port 3001 is used for development to avoid conflicts with other services
- **Build System**: Turbopack enabled for faster builds and hot reloading
- **Database Management**: Schema changes require running `yarn generate` (pushes to database)
- **Internationalization**: Messages located in `/messages/` directory (English/French support)
- **Environment Setup**: Variables defined in `.env` (see `.env.example` for reference)
- **Error Handling**: All routes must use `@/lib/handlers/withErrorHandling.ts` for Prisma operations
- **Code Quality**: ESLint and TypeScript strict mode enforced across the codebase