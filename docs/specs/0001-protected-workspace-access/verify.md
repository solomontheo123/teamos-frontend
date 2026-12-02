# Verify: Protected workspace access, spec 0001, updated 2026-12-02

_Steps derived from spec 0001 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Visit `/dashboard` with no active session. Confirm the signed out state remains at the requested route and dashboard children do not render. → AC-1
- [ ] Delay the Better Auth session response. Confirm protected children remain hidden while it is pending. With a verified session, hide the browser tab and return to it. Confirm session revalidation runs and children remain hidden until it completes. → AC-2
- [ ] Use a session with `emailVerified` set to `false`. Confirm navigation to `/verify-email` and confirm protected children remain hidden. → AC-3
- [ ] Return the documented `GET /api/v1/users` response and confirm the membership request reads only documented fields. Remove a required field or make it malformed, then confirm access is blocked as an error, not treated as an empty list. → AC-4, AC-7
- [ ] Return a valid membership response with one or more entries. Once the documented backend membership mapping is confirmed, confirm workspace children render. → AC-5
- [ ] Return a valid membership response with an empty `data.members` array. Confirm the distinct blocked state appears and the app does not redirect to onboarding. → AC-6
- [ ] When an onboarding page is available, use a verified session and confirm its children render without a membership request or an `onboarded` check. → AC-6
- [ ] Fail the membership request twice. Confirm workspace children remain hidden and a manual retry is offered. Fail session revalidation and confirm protected children remain hidden with a session retry action. → AC-7
- [ ] Review the access guard and API operation. Confirm Better Auth is the only session source, no browser token storage or Proxy check was added, and protected API authorization remains the backend's responsibility. → AC-8

## Commands

- [x] `npm run lint` → passes. → AC-1 through AC-8
- [x] `npm run build` → passes and generates `/dashboard`. → AC-1 through AC-8

## Acceptance-criteria coverage

- AC-1 covered by the signed out route check.
- AC-2 covered by the pending session and foreground revalidation checks.
- AC-3 covered by the unverified session check.
- AC-4 covered by the documented response shape check.
- AC-5 covered by the non-empty membership check.
- AC-6 covered by the empty membership and onboarding mode checks.
- AC-7 covered by the malformed response and retry checks.
- AC-8 covered by the focused security review.
