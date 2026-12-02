# 0001. Protected workspace access rationale

## Context

Unit 1 implementation checks have been accepted. Browser level authentication verification is deferred until the relevant interface is available. This design preserves the existing Better Auth client, session hook, authentication operations, and Axios client.

People need a predictable way to enter a workspace without briefly seeing protected content while their session and membership are being checked. The frontend uses the Next.js App Router and already has a Better Auth client and a cookie credentialed Axios client. No TanStack Query package or query provider is present in the current package manifest or source.

Phase 1 documents an `onboarded` user field in the Better Auth session and gives a membership response example for `GET /api/v1/users`. The backend implementation is not present here, so the actual session field contract and the relationship between the membership list and the dashboard's no organization rule are not verified. The frontend must not rely on either relationship until it is confirmed.

## Options considered

### Option 1: Client gate with local request state

Use the existing Better Auth session hook and Axios client in one shared client side access guard. Keep membership request state local to the hook that performs this route check.

**Pros**:

* Reuses Unit 1 without adding dependencies or a query provider.
* Uses Better Auth's actual session response instead of treating cookie presence as authentication.
* Keeps one shared session decision for workspace and onboarding routes, with membership checks applied only in workspace mode.

**Cons**:

* A signed out request reaches the App Router before the client can hide its children.
* The membership request does not get the caching and invalidation features of TanStack Query.

### Option 2: TanStack Query for the membership check

Add TanStack Query and a provider for the membership request, while keeping Better Auth as the session source.

**Pros**:

* Provides a reusable cache and request lifecycle for future server state consumers.
* Supports retry and invalidation through the selected query library.

**Cons**:

* The project has no current TanStack Query integration, so this adds a dependency and provider for one access check.
* It adds shared infrastructure before another server state consumer needs it.

### Option 3: Proxy plus client gate

Add a Next.js Proxy that checks for a cookie before the client gate runs.

**Pros**:

* Could redirect early if the cookie is sent to the frontend origin.
* Could reduce the initial client side wait for signed out users.

**Cons**:

* Cookie availability at the frontend origin is not established.
* Cookie presence cannot validate a Better Auth session, so the client gate remains necessary.
* It risks blocking all users if the backend cookie is not sent to frontend page requests.

### Option 4: Server side session and membership guard

Read and validate the session in a Server Component or server endpoint, then redirect before rendering protected routes.

**Pros**:

* Can avoid rendering protected page output before the session decision.
* Keeps the initial access decision on the server.

**Cons**:

* The project has no Better Auth server instance or documented server session integration.
* Cookie forwarding and a server side backend boundary are not established.
* It adds server request plumbing beyond the approved Unit 1 client architecture.

## Rationale

The project already chose Better Auth cookie sessions and a separate Axios client for custom NestJS requests. A client guard can consume the existing session hook without changing Unit 1. The source does not establish that the cookie reaches the frontend origin, and this feature does not need an early cookie presence check to keep protected content out of the client render.

The Phase 1 document describes TanStack Query as a planned integration, but this workspace has no package or provider. A small membership request does not justify adding shared query infrastructure before other consumers need it. The guard has a clear route-specific contract: a confirmed non-empty membership list permits workspace access, an empty list blocks workspace access without implying onboarding, and a verified session permits access to the onboarding route without relying on membership or onboarding status fields.
