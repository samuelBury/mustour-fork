# Spec-Driven Development Workflow

This directory contains the Spec Kit configuration for the Mustour Travel Platform.

## Directory Structure

```
.specify/
├── memory/
│   └── constitution.md      # Project principles and architecture standards
├── scripts/
│   └── bash/                # Utility scripts for workflow automation
│       ├── common.sh
│       ├── check-prerequisites.sh
│       ├── create-new-feature.sh
│       ├── setup-plan.sh
│       └── update-agent-context.sh
└── templates/               # Templates for specs, plans, and tasks
    ├── agent-file-template.md
    ├── plan-template.md
    ├── spec-template.md
    └── tasks-template.md

.github/
└── prompts/                 # AI agent prompts for each workflow phase
    ├── analyze.prompt.md
    ├── clarify.prompt.md
    ├── constitution.prompt.md
    ├── implement.prompt.md
    ├── plan.prompt.md
    ├── specify.prompt.md
    └── tasks.prompt.md

.claude/
└── agents/
    └── spec-kit.md          # Claude Code agent for spec-driven workflow

specs/                       # Feature specifications (created per feature)
└── [feature-id]/
    ├── spec.md
    ├── plan.md
    └── tasks.md
```

## Using the Spec-Kit Agent in Claude Code

### Quick Start

Instead of using the external `specify` CLI, you can use the built-in Claude Code agent:

```
@spec-kit create a spec for notification system
```

Or use the Task tool to invoke the agent programmatically.

### Workflow Phases

#### 1. Specify - Create Feature Specification
**Command:**
```
@spec-kit /specify notification system for users
```

**What it does:**
- Creates a new feature branch
- Generates `specs/XXX-feature-name/spec.md`
- Focuses on WHAT and WHY (user value, acceptance criteria)

**Output:** Feature specification in `specs/` directory

---

#### 2. Clarify - Refine Specification
**Command:**
```
@spec-kit /clarify
```

**What it does:**
- Asks targeted questions about ambiguities
- Identifies edge cases
- Validates assumptions
- Updates the spec

**Output:** Refined specification with clearer requirements

---

#### 3. Plan - Technical Implementation Plan
**Command:**
```
@spec-kit /plan
```

**What it does:**
- Reviews constitution and CLAUDE.md
- Designs architecture (Controller → Service → Repository)
- Selects technologies from existing stack
- Plans database schema, API endpoints, components
- Considers security, performance, testing

**Output:** `specs/XXX-feature-name/plan.md` with technical details

---

#### 4. Tasks - Break Down into Tasks
**Command:**
```
@spec-kit /tasks
```

**What it does:**
- Converts plan into small, testable tasks
- Orders tasks logically
- Specifies acceptance criteria
- Includes file paths and dependencies

**Output:** `specs/XXX-feature-name/tasks.md` with implementation checklist

---

#### 5. Implement - Execute Tasks
**Command:**
```
@spec-kit /implement
```

**What it does:**
- Implements each task systematically
- Follows architecture principles
- Runs lint and typecheck
- Writes tests
- Marks tasks complete

**Output:** Working, tested, production-ready code

---

#### 6. Analyze - Understand Existing Code
**Command:**
```
@spec-kit /analyze user authentication
```

**What it does:**
- Searches codebase for similar patterns
- Identifies reusable components
- Documents findings

**Output:** Analysis to inform planning

---

## Alternative: Manual Commands

If you prefer not to use the agent, you can ask directly:

### Create a Spec
```
Follow .github/prompts/specify.prompt.md to create a spec for "notification system"
```

### Create a Plan
```
Follow .github/prompts/plan.prompt.md to plan the notification system
```

### Create Tasks
```
Follow .github/prompts/tasks.prompt.md to break down the notification plan
```

### Implement
```
Follow .github/prompts/implement.prompt.md to implement notification tasks
```

## Constitution & Standards

All development must follow `.specify/memory/constitution.md`:

✓ **Layered Architecture** - Controller → Service → Repository
✓ **Type Safety** - No `any` types, Zod validation
✓ **DRY Principle** - Reuse existing code
✓ **Security First** - Lucia Auth, no secrets in code
✓ **Error Handling** - Centralized logging with context

See `CLAUDE.md` for detailed implementation patterns.

## Development Commands

- `yarn dev` - Start development server (port 3001)
- `yarn build` - Build production bundle
- `yarn lint` - Run ESLint
- `yarn typecheck` - Run TypeScript type checking
- `yarn generate` - Push Prisma schema to database
- `yarn test` - Run Jest tests

## Example Workflow

### Complete Feature Development

1. **Specify:**
   ```
   @spec-kit /specify user notification preferences with email/SMS/push toggles
   ```

2. **Clarify:**
   ```
   @spec-kit /clarify
   ```
   (Answer clarifying questions)

3. **Plan:**
   ```
   @spec-kit /plan
   ```

4. **Tasks:**
   ```
   @spec-kit /tasks
   ```

5. **Implement:**
   ```
   @spec-kit /implement
   ```

6. **Verify:**
   ```bash
   yarn lint
   yarn typecheck
   yarn test
   ```

7. **Commit & PR:**
   ```
   Create a PR for the notification preferences feature
   ```

## Templates

All templates are available in `.specify/templates/`:

- `spec-template.md` - Feature specification structure
- `plan-template.md` - Technical plan structure
- `tasks-template.md` - Task breakdown structure
- `agent-file-template.md` - Agent context configuration

## Scripts

Utility scripts in `.specify/scripts/bash/`:

- `common.sh` - Shared functions and variables
- `check-prerequisites.sh` - Validate workflow prerequisites
- `create-new-feature.sh` - Scaffold new feature structure
- `setup-plan.sh` - Initialize planning phase
- `update-agent-context.sh` - Sync agent configuration

## Tips

### When to Use Each Phase

- **Specify** - You have a feature idea
- **Clarify** - Spec has gaps or ambiguities
- **Plan** - Spec is solid, need technical approach
- **Tasks** - Plan approved, need breakdown
- **Implement** - Ready to code
- **Analyze** - Need to understand existing code first

### Best Practices

1. **Don't skip phases** - Each builds on the previous
2. **Get clarifications early** - Cheaper than refactoring
3. **Review constitution** - Avoid architecture violations
4. **Search codebase first** - Reuse existing patterns
5. **Test as you go** - Don't defer testing
6. **Keep specs updated** - Document decisions and changes

## Support

For detailed architectural guidance, refer to:
- `.specify/memory/constitution.md` - Core principles
- `CLAUDE.md` - Detailed implementation patterns
- `.claude/agents/spec-kit.md` - Agent instructions
- Spec Kit documentation: https://github.com/github/spec-kit