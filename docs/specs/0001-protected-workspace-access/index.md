# 0001. Protected workspace access

**Date**: 2026-12-02
**Status**: In Progress

## Summary

This design uses one client side access guard with workspace and onboarding modes. It keeps protected content hidden until the Better Auth session is checked and rechecks that session when the browser returns to the foreground. Unverified users go to the documented `/verify-email` route. Workspace access additionally requires a valid membership response with at least one organization membership. An empty membership list is a separate blocked state, not an assumed onboarding route. The sign in route and the backend source for onboarding status remain undecided.

## Requirements

**User stories**:

* As a signed out visitor, I want protected workspace content withheld until I can authenticate.
* As an authenticated user, I want to be sent to email verification before workspace access when my email is not verified.
* As a user waiting for access checks, I want a clear loading or retry state rather than a flash of protected content.

**Acceptance criteria**:

* **AC-1**: In either route mode, the access guard does not render protected children until the Better Auth session has been checked. When no session is returned, it withholds protected content and shows a signed out state at the requested route. It does not redirect to an undecided sign in path.
* **AC-2**: Protected content remains hidden while the session is pending, being rechecked, or being redirected. When the browser returns to the foreground, the shared guard revalidates the session through the existing Better Auth session hook and keeps protected children hidden until revalidation completes.
* **AC-3**: A confirmed session with `emailVerified === false` is directed to the documented `/verify-email` route before any protected route content is shown.
* **AC-4**: Membership data is read only from the documented `GET /api/v1/users` operation and its Phase 1 response example. The implementation uses no response fields beyond that documented contract.
* **AC-5**: For workspace mode, when the backend confirms that `data.members` represents the user's organization memberships, a valid verified session with one or more entries satisfies the membership requirement and allows workspace children to render. This check does not infer roles or permissions.
* **AC-6**: In workspace mode, an empty `data.members` list is a distinct blocked state. It does not redirect to onboarding unless the backend confirms that relationship. Onboarding mode uses the same session and email-verification checks, then renders onboarding without checking memberships or reading `session.user.onboarded`.
* **AC-7**: Session or membership request failures keep protected content hidden and show a clear retry state. Membership requests retry once automatically, then offer manual retry. Missing or malformed required response fields are errors, not an unauthenticated session or an empty membership list.
* **AC-8**: Better Auth remains the sole authentication source. Frontend code does not create another auth store or store session, access, or refresh tokens in browser storage. Protected backend requests continue to rely on backend authorization.

## Decision

**Chosen option**: Option 1: Client gate with local request state.

Use one shared client side access guard with workspace and onboarding modes. Both modes use the existing Better Auth session hook for session and verification decisions. When the browser becomes visible after being in the background, the guard calls the hook's existing `refetch` function and withholds protected children until that check completes.

Workspace mode additionally reads memberships through the existing Axios client. Once the backend confirms `data.members` as the user's organization memberships, a valid non-empty list satisfies the membership requirement and permits workspace access. An empty list remains a distinct blocked state; do not redirect to onboarding until its relationship to onboarding is confirmed. Onboarding mode does not request memberships and does not read `session.user.onboarded`; after a valid, verified session, it renders the onboarding route.

Do not add a Next.js Proxy, TanStack Query dependency, or query provider in this unit. Keep signed out route behavior on the requested route until the sign in path is approved.

## Feature design

**Data model sketch**:

No new tables, fields, or persisted frontend access records.

| Existing source | Documented fields | Relationship and use |
|---|---|---|
| Better Auth session | `user.emailVerified`; Phase 1 also claims `user.onboarded` and shows `session.activeOrganizationId` | Better Auth owns session state. Use `emailVerified` as documented. Do not consume `onboarded` until the backend contract is confirmed. |
| `GET /api/v1/users` response example | `data.id`, `name`, `email`, `image`, `emailVerified`, and `members[]`; each member example has `id`, `role`, `organizationId`, and `organization` with `id`, `name`, `slug`, `logo` | Phase 1 describes `members` as the user's memberships across organizations. It does not identify this array as the source for the dashboard's `organizations.length` rule. Confirm that relationship before using an empty array as an onboarding condition. |
| Client component state | checking, signed out, verified, unverified, session revalidation, membership checking, membership available, no memberships, error | Temporary rendering state. The live session remains owned by Better Auth; this is not a second authentication store. |

**State transitions**:

`checking session` → `signed out` → withhold protected children and show a signed out state at the current route

`checking session` → `session error` → blocked error with retry

`checking session` → `unverified` → redirect to `/verify-email`

`checking session` → `verified` → workspace mode: `checking memberships`

`checking memberships` → valid non-empty membership response, with the membership contract confirmed → render workspace children

`checking memberships` → valid empty membership response → `no memberships` blocked state; do not redirect to onboarding until that relationship is confirmed

`checking memberships` → `membership error` → blocked error with manual retry after one automatic retry

`checking session` → `verified` → onboarding mode: render onboarding children without a membership request or an `onboarded` check

`protected content visible` → browser returns to foreground → `session revalidation` → keep protected children hidden until Better Auth revalidation completes, then resume the applicable route decision

**API surface**:

| Endpoint or interface | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| Better Auth `useSession()` using `/api/auth/get-session` | GET | No request fields | Better Auth session data, `isPending`, `isRefetching`, `error`, and `refetch` | Browser managed session cookie | No session; request error |
| `/api/v1/users` through the existing Axios client | GET | No request fields | Phase 1 example fields: `success`, `statusCode`, `message`, `data.id`, `data.name`, `data.email`, `data.image`, `data.emailVerified`, and `data.members[]`; each member example has `id`, `role`, `organizationId`, and `organization.id`, `name`, `slug`, `logo` | Better Auth cookie sent with credentials | Request failure; missing or invalid documented fields |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show signed out state | Protected content remains hidden; no redirect destination is used | Better Auth returns no session; sign in route is undecided |
| Redirect unverified user | `/verify-email` | Documented route and `session.user.emailVerified` |
| Show checking state | Loading message | Better Auth pending/refetching state or local membership request state |
| Show retry state | Error message and retry action | Better Auth session error or local membership request error |
| Read memberships | `data.members[]` and the documented example fields | Phase 1 `GET /api/v1/users` response example |
| Satisfy workspace membership requirement | One or more entries in `data.members[]` | Backend confirmation that the documented list represents the user's organization memberships |
| Block workspace access for no memberships | Empty `data.members[]`; no onboarding redirect | The valid membership response; its relationship to onboarding remains unconfirmed |
| Render onboarding | A valid session with a verified email; no membership or `onboarded` check | Shared session decision and route-specific guard mode |

**Key invariants**:

* Better Auth remains the only authentication source.
* No protected child content is rendered while the session is pending, being revalidated, unknown, failing, or redirecting. Workspace children also remain hidden until the required membership check succeeds.
* The membership request runs only in workspace mode and after a confirmed, verified session.
* Session and membership response fields are not added to local types unless their backend contracts are established.
* A valid non-empty `data.members` array satisfies the workspace membership requirement once the backend confirms the documented membership mapping. An empty array blocks workspace access and does not imply onboarding.
* Onboarding mode shares session and verification decisions with workspace mode but does not check memberships or consume `session.user.onboarded`.
* Returning to the foreground triggers session revalidation through the existing Better Auth hook. The guard does not maintain a separate copy of session truth.
* The guard does not invent roles, permissions, membership rules, active organization selection, API fields, or endpoints.
* No protected server data is fetched into a Server Component before the client gate. The backend remains responsible for authorization on every protected API request.
* The membership request uses the existing Axios client and cookie credentials. It does not add a global `x-org-id` header.

**Security model**:

The browser managed Better Auth cookie authenticates the user through the existing client. The client gate controls what the interface displays; it is not an authorization boundary. NestJS must continue to authorize each protected request from the session cookie. No role or permission checks are added here. The implementation must not expose protected server rendered data before the gate or place tokens in `localStorage` or `sessionStorage`.

**Configuration required**:

No new environment variables or third party credentials. The existing `NEXT_PUBLIC_API_URL` remains required. This unit does not depend on cookie visibility at the frontend origin.

**Files to create or modify**:

| File | Change and responsibility |
|---|---|
| `src/app/(workspace)/layout.tsx` | Apply the shared access guard to workspace routes. Keep the layout a Server Component and do not fetch protected data there. |
| `src/app/(workspace)/dashboard/page.tsx` | Establish the documented dashboard route with a protected route shell. Product dashboard content remains outside this unit. |
| `src/app/(workspace)/loading.tsx` | Show the workspace route transition loading state. |
| `src/app/(workspace)/error.tsx` | Provide an App Router error boundary for unexpected rendering failures. Membership request errors remain handled by the shared guard. |
| `src/app/(account)/onboarding/layout.tsx` | Apply the shared access guard in onboarding mode. Require a valid, verified session, but do not check memberships or `session.user.onboarded`. Keep signed out content hidden at the current route until a sign in destination is approved, without guarding public invitation or email verification routes. |
| `src/features/workspace-access/api/get-current-user-memberships.ts` | Read the Phase 1 `GET /api/v1/users` response example through the existing Axios client. Define only documented response fields. |
| `src/features/workspace-access/hooks/use-current-user-memberships.ts` | Manage the workspace-only membership request with local React state, cancellation, loading, error, and retry behavior. Do not add a second query provider. |
| `src/features/workspace-access/components/access-guard.tsx` | Own common session and verification decisions for workspace and onboarding modes, foreground revalidation through the existing session hook, and the workspace-only membership decision. |

No Unit 1 source files or package manifests change in this unit. No `src/proxy.ts`, TanStack Query package, or provider is added. The sign in route remains undecided and no sign in page is created here.

**Critical test scenarios**:

* Unverified session: the user is directed to `/verify-email`, and protected content remains hidden, verifies **AC-2** and **AC-3**.
* Foreground return: while protected content is visible, returning the browser to the foreground revalidates through the Better Auth hook and hides children until completion, verifies **AC-2**.
* Workspace membership: a confirmed valid non-empty membership response renders workspace children; a valid empty response shows a distinct blocked state without routing to onboarding, verifies **AC-4**, **AC-5**, and **AC-6**.
* Onboarding mode: a verified session renders onboarding without requesting memberships or reading `onboarded`, verifies **AC-6**.
* Failure case: the membership request fails twice, keeps workspace content hidden, and presents a manual retry, verifies **AC-7**.
* Signed out: a request with no valid Better Auth session cannot render protected children and does not navigate to an undecided sign in path, verifies **AC-1** and **AC-8**.

## Build plan

The project uses the Journey approach. Build shared session and verification logic first, then apply the route-specific decisions. No database migration is needed because this feature only reads existing session and membership data.

1. Add the shared access guard and use it from the workspace and onboarding route layouts. Reuse `useSession()` and its `refetch` function to revalidate when the document becomes visible. Keep protected children hidden during initial loading, foreground revalidation, and errors; direct unverified users to `/verify-email`. Preserve Unit 1 files and avoid a second session store. Satisfies **AC-1**, **AC-2**, **AC-3**, and **AC-8**.
2. Add the membership API operation and local React request hook using the Phase 1 response example only. In workspace mode, once the backend confirms the membership mapping, let one or more entries satisfy the membership requirement. Keep an empty list as a distinct blocked state; keep malformed or failed responses in a blocked retry state. Do not add a TanStack Query package or provider for this request. Satisfies **AC-4**, **AC-5**, **AC-6**, and **AC-7**.
3. Configure onboarding mode to use the shared session and email-verification decisions, then render onboarding without a membership request or `onboarded` check. Do not route an empty workspace membership list to onboarding unless the backend confirms that relationship. Satisfies **AC-6**.
4. Verify loading, signed out, unverified, foreground revalidation, session failure, non-empty and empty membership results, onboarding mode without membership data, membership failure, and manual retry when the relevant interface and backend are available. Run the existing lint and build commands. Do not add a test framework or perform browser level authentication verification before the interface is available. Satisfies **AC-1** through **AC-8**.

## Consequences

**Positive**:

* The workspace uses the existing Better Auth session hook and documented membership operation.
* Users do not see workspace content while access is being checked.
* Unit 1 remains unchanged, and the access guard has one shared session decision.

**Negative / tradeoffs**:

* Signed out users remain on the requested route until the sign in path is decided.
* Workspace access can use a non-empty membership list once its documented backend mapping is confirmed. An empty list remains blocked, and its relationship to onboarding must be confirmed before adding a route transition.
* A client side check is a user interface gate only. The backend must still authorize protected requests.

**Neutral**:

* TanStack Query remains a selected future technology, but this unit does not add a package or provider because none is currently integrated and this access check needs only one request.
* Organization selection remains the responsibility of the existing Better Auth active organization context and the later membership switching unit.

## Follow-up

* [ ] Confirm with the backend that the Better Auth session response actually includes `user.onboarded` before any future feature consumes it. Unit 2 onboarding access does not depend on this field.
* [ ] Confirm with the backend that `GET /api/v1/users` `data.members` implements the documented organization membership contract. Once confirmed, one or more memberships satisfy the workspace membership requirement; a valid empty list remains blocked.
* [ ] Confirm whether an empty `data.members` list is the source for the dashboard rule that refers to `organizations.length` and whether it should lead to onboarding. Until confirmed, do not route the empty-list state to onboarding.
* [ ] Decide the frontend sign in route before adding a redirect destination or sign in link. No sign in path is approved by this spec.
* [ ] Complete browser level authentication verification when the relevant sign in interface is available. The Unit 1 implementation checks have already been accepted.
* [ ] Add TanStack Query and its provider only when a confirmed server state integration needs the shared query infrastructure.
* [ ] Confirm the onboarding flow establishes active organization context before workspace features make organization scoped requests.
