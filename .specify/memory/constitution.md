# Mustour Travel Platform Constitution

## Core Principles

### I. Simplicity First
Every solution must prioritize simplicity over complexity. Before implementing any feature:
- Search existing codebase for similar implementations
- Reuse existing components, patterns, and utilities
- Choose the most straightforward approach that meets requirements
- Keep files under 200-300 lines with clear separation of concerns

### II. Layered Architecture (MVC Pattern)
Strict 3-layer architecture must be maintained:

**Controllers Layer** (`/app/api/`, `/actions/`, `/server/`):
- Input validation with Zod schemas
- HTTP request/response handling
- Calling appropriate services
- Error response formatting

**Services Layer** (`/services/[resource]/*.service.ts`):
- Business logic implementation
- Workflow orchestration
- Cross-domain operations
- NO direct database access
- NO input validation (assumes validated data)

**Repository Layer** (`/repository/[resource]/queries.ts` and `mutations.ts`):
- Pure database operations using `import { db } from "@/lib/database/db"`
- External API calls
- Data persistence logic
- NO business logic
- Only CRUD operations

### III. DRY Principle (NON-NEGOTIABLE)
Duplication is prohibited. Before writing code:
- Search the codebase for similar functionality
- Extract common logic into reusable utilities
- Use existing components and patterns
- Document reusable patterns in CLAUDE.md

### IV. Type Safety & Validation
TypeScript strict typing enforced throughout:
- Never use `any` type
- Define interfaces in `/types/` directory
- Zod schemas for runtime validation
- Type-safe API endpoints with tRPC
- Named exports preferred over default exports

### V. Security & Authentication
Security is non-negotiable:
- Lucia Auth framework for all authentication
- OAuth providers: Google, Facebook, GitHub, Magic Link
- Protected routes use `(protected)` route groups
- No secrets in code or logs
- RBAC for multi-tenant features
- Row-level security with `organizationId` filtering

### VI. Form Management Standard
Consistent form handling across the application:
- React Hook Form for all form state management
- Zod schemas for validation (defined in `/types/`)
- Wrap inputs with `@/components/Form/LabelBlock`
- Use `@/components/Button` with proper type attributes
- Every DB object requires `dbId` for update/create distinction
- Use `useFieldArray` for dynamic lists

### VII. Error Handling & Observability
Comprehensive error handling and logging:
- Use `@utils/logger` for all error logging
- Include contextual information (request IDs, user data, operation context)
- Wrap Prisma operations with `@/lib/handlers/withErrorHandling.ts`
- Standardized error response format: `{ success: boolean; error?: string; data?: T }`
- Environment-specific logging (full in dev, sanitized in prod)

### VIII. Component Architecture
UI component development standards:
- Search existing components before creating new ones
- Keep components focused on presentation
- Extract business logic into custom hooks (`/hooks/`)
- Use container pattern: `ComponentContainer` handles logic, `Component` handles UI
- Tailwind CSS only, no separate CSS files
- Mobile-first responsive design

### IX. Database & Data Access
Prisma best practices strictly enforced:
- Consistent database import: `import { db } from "@/lib/database/db"`
- Repository pattern for all data access
- Domain-split schemas in `/prisma/`
- Use `yarn generate` for schema changes
- Proper indexing and query optimization
- Transactions for multi-table operations
- Multi-tenant isolation with `organizationId` filtering

### X. Testing & Quality Assurance
Testing strategy for production quality:
- Unit tests for hooks and services
- Integration tests for API routes and database interactions
- Test error scenarios and edge cases
- Use Jest for unit testing
- Run `yarn lint` and `yarn typecheck` before commits

## Technical Constraints

### Technology Stack
- **Frontend**: Next.js 15.3.5, React 19.1.0, TypeScript 5, Tailwind CSS 3.3.0
- **Backend**: Next.js API Routes + tRPC 11.0.0
- **Database**: PostgreSQL with Prisma ORM 5.17.0
- **Authentication**: Lucia Auth 3.0.1
- **State Management**: Redux Toolkit 1.9.3 + Jotai 2.12.2 + SWR 2.3.2
- **Forms**: React Hook Form 7.50.1 with Zod 3.24.2
- **Internationalization**: next-intl 3.26.3 (English/French)
- **Payments**: Stripe 16.2.0
- **Storage**: Cloudflare R2 + Firebase Storage

### Project Structure
```
/app/[locale]/        # Internationalized routes
  (protected)/        # Authenticated routes
  (withLayout)/       # Public pages with layout
/components/          # Domain-organized UI components
/hooks/               # Custom hooks for business logic
/lib/                 # Core utilities, database, auth
/server/              # tRPC router definitions
/actions/             # Server actions (flat structure)
/repository/          # Data access layer
/services/            # Business logic layer
/types/               # Shared TypeScript interfaces
/utils/               # Pure utility functions
```

### Domain-Specific Features
- **Flight Management**: ALLOTMENT/SALE allocation system
- **Trip Management**: Organigramme visual builder with component linking
- **Hosting**: Multi-dimensional pricing (periods, room types, age combinations)
- **Multi-tenancy**: Subscription-based features with quota enforcement

## Development Workflow

### Before Any Implementation
1. Review existing codebase for similar implementations
2. Check CLAUDE.md for architectural guidance
3. Plan using layered architecture (Controller → Service → Repository)
4. Define TypeScript types and Zod schemas first
5. Consider error handling and logging strategy

### Code Review Requirements
- Verify layered architecture compliance
- Check for code duplication
- Validate type safety (no `any` types)
- Ensure proper error handling
- Confirm security best practices
- Run `yarn lint` and `yarn typecheck`

### Development Commands
- Development: `yarn dev` (port 3001)
- Build: `yarn build`
- Lint: `yarn lint`
- Database: `yarn generate`
- Tests: `yarn test`

## Governance

This constitution supersedes all other development practices. All code changes, pull requests, and reviews must verify compliance with these principles.

Complexity must be justified and documented. When in doubt, choose simplicity.

Use CLAUDE.md for detailed runtime development guidance and implementation patterns.

**Version**: 1.0.0 | **Ratified**: 2025-09-25 | **Last Amended**: 2025-09-25