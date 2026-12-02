# TeamOS Frontend Architecture

**Status:** Approved architecture reference. The architecture below is planned unless explicitly identified as current implementation. Detailed product requirements and API contracts remain in the phase documents and roadmap.

## Project state

### Current implementation

The frontend is at the initial Next.js starter stage under `src/app/`. The starter page and root layout exist. Authentication, API clients, providers, feature modules, and product routes described here are not implemented.

Installed technologies include Next.js `16.4.6`, React and React DOM `19.3.0`, Tailwind CSS `4.3.3`, TypeScript `^5`, and ESLint `^9`. See `package.json` for the current manifest.

### Selected technologies

Project documentation selects Better Auth with its organization plugin, Axios for custom NestJS requests, TanStack Query v5 for server state, and shadcn/ui for shared UI. These are selected technologies, not currently installed dependencies. Their exact versions and any additional libraries require confirmation before installation.

### Planned architecture

Use the App Router, feature ownership, Better Auth cookie sessions, and a distinct API boundary for Better Auth and NestJS. Keep server state separate from local UI state. Prefer Server Components and use Client Components for interactivity, browser APIs, or client hooks.

### Unresolved decisions

The roadmap and Phase 1 disagree about organization limits, membership limits, and invitation expiry. Do not select values here. The `x-org-id` header is endpoint specific in Phase 1 and described differently in Phase 2. Do not make it a global requirement. Other unresolved API contracts are listed below.

## Application structure and routing

This is a proposed structure, not the current source tree. Parenthesized route groups organize files and do not appear in URLs.

```text
src/app/
  layout.tsx
  (public)/
    invite/
      [invitationId]/
        page.tsx
  (account)/
    onboarding/
      page.tsx
    verify-email/
      page.tsx
  (workspace)/
    layout.tsx
    dashboard/
      page.tsx
```

Phase 1 documents `/invite/[invitationId]`, `/onboarding`, `/verify-email`, and `/dashboard`. It does not specify sign in or account creation URLs. Phase 2 documents APIs, not frontend routes. Do not infer additional route paths from these documents.

The root layout owns the document shell, metadata, fonts, and global styles. The invitation page shows a public invitation preview; accepting requires authentication. The account routes support verification and onboarding. The workspace layout is the shared boundary for the dashboard and future organization scoped pages.

Phase 1 says the dashboard guard redirects an unverified user to `/verify-email`, and redirects a user who is not onboarded or has no organizations to `/onboarding`. The onboarding flows are for a signed in user after registration or for an invited user after signing in or creating an account and verifying email. User specific invitation queries and onboarding mutations require a session. The documents do not specify what an unauthenticated direct visit to `/onboarding` or `/dashboard` should render or where it should redirect. Keep those behaviors unresolved.

## Feature and shared layer boundaries

Each feature owns its UI, API operations, query and mutation hooks, and feature types. Shared UI contains reusable presentation components, not feature business rules. Shared utilities and configuration should be added only when multiple features need them. Keep providers at the narrowest common layout that needs them.

Features communicate through documented API operations and small public interfaces. Do not import another feature's internal components or data modules. Keep cross feature orchestration in the initiating flow, such as onboarding. This avoids circular dependencies and unnecessary global abstractions.

Prefer Server Components for static composition and server rendered UI. Use Client Components for interactive controls, React client hooks, browser APIs, or planned TanStack Query hooks. Better Auth and the documented Axios client use the browser managed cookie session. Do not assume cookie forwarding from Server Components or add a server side proxy without an approved design. Until that boundary is confirmed, load authenticated data through the documented client side flow.

## API architecture

Keep Better Auth operations and custom NestJS operations separate. Better Auth handles authentication and organization operations under `/api/auth`. Custom NestJS endpoints use `/api/v1` and the planned shared Axios client with `withCredentials: true`.

The proposed request flow is:

```text
Route page → feature UI → feature query or mutation → feature API operation
           → Better Auth client or shared Axios client → documented endpoint
```

TanStack Query v5 is selected but not installed. When implemented, query keys should include every variable that affects results, including the confirmed organization ID and filters. Scope invalidation to the affected feature and organization. Do not retain previous organization data as placeholder content during organization changes.

The Phase 1 inventory below is authoritative for Phase 1 endpoint paths and methods. It is a compact index, not a replacement for the phase documents' full response, validation, and authorization details. Request examples are reproduced only where Phase 1 documents them.

### Phase 1 Better Auth endpoints

Source: `phase-1.md`, Groups A and B.

| Method and exact path | Purpose | Documented request |
|---|---|---|
| `POST /api/auth/sign-up/email` | Create an account and trigger verification when enabled. | `{ "name": "Jane Doe", "email": "user@example.com", "password": "securepassword123" }` |
| `POST /api/auth/sign-in/email` | Authenticate and issue the session cookie. | `{ "email": "user@example.com", "password": "securepassword123" }` |
| `POST /api/auth/sign-out` | End the session and expire its cookie. | No body documented. |
| `GET /api/auth/get-session` | Retrieve the signed in user and session details from the cookie. | No body documented. |
| `GET /api/auth/verify-email?token=...` | Verify email using the single use token. Query parameter: `token`. | No body documented. |
| `POST /api/auth/send-verification-email` | Send or resend a verification link. | `{ "email": "user@example.com" }` |
| `POST /api/auth/organization/create` | Create an organization and designate its creator as owner. | `{ "name": "Acme Corp", "slug": "acme-corp", "logo": "https://res.cloudinary.com/demo/image/upload/v1/team-os/org-logos/logo_org_123.jpg", "brandColor": "#2563EB" }` |
| `POST /api/auth/organization/set-active` | Set the active organization in the current session. | `{ "organizationId": "org-uuid" }` |
| `POST /api/auth/organization/invite` | Invite a user to the active organization. | `{ "email": "teammate@example.com", "role": "member" }` |
| `POST /api/auth/organization/accept-invitation` | Accept an organization invitation. | `{ "invitationId": "invite-uuid" }` |
| `GET /api/auth/organization/list` | List organizations belonging to the authenticated user. | No body documented. |
| `GET /api/auth/organization/get-user-invitations` | List pending invitations addressed to the signed in user. | No body documented. |
| `POST /api/auth/organization/update` | Update organization metadata, such as its logo. | `{ "organizationId": "org-uuid", "data": { "logo": "https://res.cloudinary.com/demo/image/upload/v1/team-os/org-logos/new_logo.webp" } }` |
| `POST /api/auth/organization/reject-invitation` | Reject an issued organization invitation. | `{ "invitationId": "invite-uuid" }` |

### Phase 1 custom NestJS endpoints

Source: `phase-1.md`, Groups C and D. These are distinct from Better Auth endpoints.

| Method and exact path | Purpose | Documented request |
|---|---|---|
| `POST /api/v1/upload/org-logo` | Upload an organization logo before workspace creation. | `multipart/form-data`, field `logo`, maximum 5 MB; JPEG, PNG, GIF, or WEBP. |
| `POST /api/v1/upload/avatar` | Upload a user profile photo. | `multipart/form-data`, field `avatar`, maximum 5 MB. |
| `PATCH /api/v1/users/me/complete-onboarding` | Mark the authenticated user's onboarding complete. | Body documented as none. |
| `GET /api/v1/users/me` | Retrieve the current user's active organization profile, role, department, and status. | No body documented. |
| `GET /api/v1/users` | Retrieve the calling user's memberships across organizations for tenant switching. | No body documented. |
| `PATCH /api/v1/users/organization-branding` | Update the active organization's brand color. | `{ "brandColor": "#2563EB" }` |
| `GET /api/v1/users/organization-branding` | Retrieve the active organization's brand color. | No body documented. |
| `GET /api/v1/users/org-branding-by-slug/:slug` | Retrieve organization branding by slug. Path parameter: `slug`. | No body documented. |
| `GET /api/v1/users/organization/members` | List active organization members. Optional query parameters: `role` (`owner`, `admin`, `supervisor`, `member`), `departmentId` (UUID), and `status` (`ACTIVE`, `INACTIVE`, `SUSPENDED`). | No body documented. |
| `GET /api/v1/invitations` | List pending invitations for the active workspace. | No body documented. |
| `GET /api/v1/invitations/:id` | Return public invitation details for the invitation preview. Path parameter: `id`. | No body documented. |
| `DELETE /api/v1/invitations/:invitationId` | Delete or revoke a pending organization invitation. Path parameter: `invitationId`. | No body documented. |

## Organization context and switching

The Better Auth session is the source for the active organization context. Phase 1's session example contains `activeOrganizationId`. Phase 2 says its endpoints require an active organization and describes session context as the normal source, with `x-org-id` as a fallback for API key integrations. Phase 1 has endpoint specific header requirements. Follow each endpoint's documented contract, not a global header rule.

Recommended switching lifecycle:

1. The user selects an organization from a documented organization list. Phase 1 mentions both `GET /api/auth/organization/list` and `GET /api/v1/users` in organization membership flows. Their canonical relationship is unresolved.
2. Immediately block or unmount protected workspace content, stop pending organization queries, and remove cached data for the organization being left. Do not display it as placeholder content.
3. Call `POST /api/auth/organization/set-active` through the Better Auth client with `{ "organizationId": "org-uuid" }`.
4. Refresh session context using the documented `GET /api/auth/get-session` capability. Continue only after it confirms the selected `activeOrganizationId`. Confirm the SDK's refresh mechanism during implementation.
5. Enable queries for the confirmed organization. Include its ID in query keys, for example `["members", activeOrganizationId, filters]`.
6. If setting or refreshing fails, keep protected content blocked. Recheck session state before offering a return to the previous organization, and reload its data rather than restoring cached content.

This lifecycle is a frontend safety recommendation, not a claim about undocumented backend behavior or authorization.

## Unresolved API contracts

Keep these discrepancies visible until confirmed. Do not normalize paths, request or response shapes, status values, or headers.

1. **`GET /api/v1/users`:** Phase 1 describes memberships for organization switching. Phase 2 describes a cross organization profile overview.
2. **`GET /api/v1/users/me`:** The documents show different response fields. Phase 1 includes `onboarded` and uppercase status such as `ACTIVE`; Phase 2 adds membership data and shows lowercase `active`.
3. **`GET /api/v1/users/organization/members`:** Phase 1 uses fields including `id` and `userId`, and status values `ACTIVE`, `INACTIVE`, and `SUSPENDED`. Phase 2 uses `memberId` and status values `active`, `inactive`, and `onLeave`.
4. **Department creation example:** Phase 2's catalog specifies `POST /api/v1/departments`, but its Axios example calls `client.post("/department", ...)` with an `/api/v1` base URL. Phase 1 does not define a department endpoint.
5. **Organization invitation request examples:** For `POST /api/auth/organization/invite`, Phase 1's body example contains `email` and `role`, while its SDK trigger also includes `organizationId`. The `POST /api/auth/organization/update` body example uses `organizationId` and nested `data`; its SDK trigger uses SDK parameters. Confirm wire behavior before relying on additional fields.
6. **`x-org-id`:** Phase 1 requires it for some invitation and member operations, allows session context for some organization scoped endpoints, and explicitly omits it for logo upload and onboarding completion. Phase 2 describes session context and a fallback header for API key integrations. Do not require or add the header globally.
7. **Organization list source:** Better Auth's organization list and the custom memberships endpoint both appear in Phase 1 organization flows. The canonical source is unresolved.
8. **Limits and invitation settings:** Phase 1 and the roadmap disagree about organization limits, membership limits, and invitation expiry. Refer to both documents; do not choose a value here.

## Dependencies across the 12 phases

This is a dependency guide, not a duplicate roadmap. The roadmap remains the source for phase scope.

| Phase | Module | Dependency |
|---|---|---|
| 1 | Authentication and organization setup | Foundation for user, organization, and invitation flows. |
| 2 | Departments and team hierarchy | Depends on Phase 1 organization context; provides people and department context. |
| 3 | Task management | Depends on organization and people context. |
| 4 | Task views | Depends on Phase 3 task data; should not define a second task model. |
| 5 | Aligned targets | Needs organization and department context; can proceed separately from task views once its contract is defined. |
| 6 | Performance and AI insights | Depends on task and performance data. A strict dependency on Phase 5 is not documented. |
| 7 | Review cycles and calibration | Depends on organization members and roles. A strict dependency on Phase 6 scores is not documented. |
| 8 | Recognition and complaints | Depends on organization and people context; the roadmap does not make it dependent on tasks. |
| 9 | Automation and Slack | Depends on task and target events. Execution and integration credentials remain backend responsibilities. |
| 10 | Notifications, real time, and jobs | Depends on defined event sources and delivery contracts. |
| 11 | Analytics and audit | Depends on earlier domain data and the backend audit contract. |
| 12 | Billing and production hardening | Depends on organization and subscription contracts; the billing provider remains undecided. |

Phases 5 and 8 can proceed independently of task views. A strict dependency from Phase 7 to Phase 6 is not documented. These are data dependencies, not reasons for direct cross feature imports.

## Source documents

1. `AGENTS.md` records repository context and coding conventions.
2. `phase-1.md` is authoritative for the Phase 1 endpoint paths and methods listed here, and remains the detailed source for Phase 1 flows and contracts.
3. `phase-2.md` remains the detailed source for Phase 2 APIs and requirements. Its conflicts with Phase 1 are listed above.
4. `teamos-roadmap.md` remains the source for product phases and roadmap scope.
