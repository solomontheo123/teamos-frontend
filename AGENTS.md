<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.MD
AI coding agent conventions for this codebase. Assume competence, skip basics, follow these without re-asking.

## 1. Project Context
- **Project:** TeamOS frontend (Task Management Pro).
- **Package manager:** npm.
- **Node.js:** No project version is specified in `package.json`.

## 2. Current State and Stack

The frontend is at initial setup. Its application source is the starter scaffold under `src/app/`; authentication, API integration, providers, and product features are not implemented here. Project documents describe selected architecture and planned work, not necessarily working functionality.

### Installed dependencies

Versions and scripts below reflect `package.json`:
- Runtime: Next.js `16.4.6`, React `19.3.0`, React DOM `19.3.0`.
- Development: Tailwind CSS `4.3.3`, TypeScript `^5`, ESLint `^9`, and `eslint-config-next` `16.4.6`.
- Available scripts: `npm run dev`, `npm run build`, `npm run start`, and `npm run lint`.

### Selected technologies, not yet installed

The roadmap and Phase 1 documentation select Better Auth with its organization plugin, Axios for custom NestJS endpoints, TanStack Query v5, and shadcn/ui. These are planned integrations; they are not currently declared in this frontend's `package.json`.

Do not treat other libraries as selected unless project documentation or the developer approves them. This includes icon, animation, form, and validation libraries.

### Implemented

The current application contains the Next.js starter page and root layout. Do not describe planned routes, authentication, API clients, state providers, or product features as implemented until they exist in the source.

## 3. Core Principles
- Prefer Server Components. Add `"use client"` only where interactivity, React client hooks, or browser APIs require it, and keep the client boundary as narrow as practical.
- Avoid premature abstractions. Prefer small composable components and follow established code patterns.
- Verify API shapes against project documentation or existing backend types. Do not invent contracts.

## 4. Selected Architecture Decisions

The roadmap and phase documents are the sources for product phases and detailed API contracts. Keep their endpoint definitions, phase responsibilities, and changing product details there rather than duplicating them in this file. If those documents conflict, flag the conflict and ask; do not choose a value or invent a contract.

### Unresolved

- Project documents disagree about some organization limits and invitation settings. Consult the relevant documents and ask the developer; do not choose or copy a value here.
- The `x-org-id` header is described differently across endpoint documentation. Follow the relevant endpoint contract and do not assume a global requirement.

### Authentication and API boundaries

- The documented authentication choice is Better Auth with its organization plugin and cookie based sessions. The frontend must not read or store session, access, or refresh tokens.
- Better Auth handles authentication and organization operations under `/api/auth`. Custom NestJS endpoints are under `/api/v1`.
- The documented Axios setup uses `withCredentials: true` for custom API requests.
- For requests that require an active organization, set it through Better Auth as specified by the applicable phase documentation. The `x-org-id` header is endpoint specific in the documentation; do not require or add it globally.
- Do not invent backend endpoints, permissions, request bodies, response shapes, or error behavior. Confirm them in the applicable phase documentation or existing backend types before relying on them.

## 5. Planned Implementation Guidance

These are implementation guidelines for the selected technologies. They do not mean the related libraries or features are already installed or implemented.

### Server and client components

- Keep server data and UI state distinct. TanStack Query v5 is a selected, planned server state library; use React state for local UI state when implementing that plan.
- When using query keys, include all variables that affect the result. For example:
  ```ts
  type NoteFilters = { status?: string };

  const noteKeys = {
    all: ["notes"] as const,
    list: (filters: NoteFilters) => ["notes", "list", filters] as const,
    detail: (id: string) => ["notes", "detail", id] as const,
  };

  const queryKey = noteKeys.list(filters);
  ```
- Ask before cross cutting architecture or routing changes.

### Styling and accessibility

- Tailwind CSS is installed. Use the existing theme and styling patterns.
- shadcn/ui is a selected, planned component library, not currently installed. If and when it is added, follow its documented generated component conventions.
- Use semantic HTML, keyboard accessible controls, visible focus, meaningful image alternatives, and do not rely on color alone to communicate meaning.
- Prefer `next/image` and `next/font` where appropriate. Respect reduced motion when adding motion effects.

## 6. Security and Data Handling

- Do not store authentication credentials in `localStorage` or `sessionStorage`. The documented session is carried in a cookie managed by the browser.
- Do not log passwords, tokens, or sensitive personal data.
- Do not render untrusted input as HTML. Validate external data at appropriate boundaries using an approved, installed solution.
- Check with the developer before adding dependencies or introducing a library that is not already installed or selected in project documentation.

## 7. Code and Quality Checks

- Use strict TypeScript and preserve the types and conventions established by the code.
- Prefer named exports except where Next.js requires a default export.
- Keep components and files focused. Match existing naming and file organization rather than imposing a new folder convention.
- Available package scripts are `npm run lint` and `npm run build`. No test framework or test script is currently configured. Run the checks and relevant tests that are available for the change.

## 8. Next.js Proxy

Next.js Proxy defaults to the Node.js runtime. Follow the documentation for the installed Next.js version; do not describe Proxy as running at the Edge runtime or assume a Proxy implementation exists in this project.
