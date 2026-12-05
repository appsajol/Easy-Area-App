# Security Specification

## Data Invariants
1. Measurements must belong to the authenticated user (`userId` field must match `request.auth.uid`).
2. Custom units must belong to the authenticated user.
3. User settings are private to the owner.
4. Timestamps should ideally be server-managed or matched.

## Dirty Dozen Payloads
1. Attempting to write a measurement with someone else's `userId`.
2. Attempting to read another user's measurements.
3. Writing a measurement with a 1MB title string.
4. Writing a measurement with negative area.
5. Updating a measurement's `userId` field.
6. Writing a custom unit with a negative factor.
7. Deleting another user's custom unit.
8. Injecting extra fields into the measurement object.
9. Writing a measurement with `mode` other than "map" or "image".
10. Attempting to list all users' measurements.
11. Spoofing authenticated email without verification (if required).
12. Creating a measurement without a title.

## Test Runner (Logic Check)
- `create` on `/users/{uid}/measurements/{mid}` should succeed if `uid == auth.uid` and data is valid.
- `create` on `/users/{uid}/measurements/{mid}` should fail if `uid != auth.uid`.
- `update` should fail for immutable fields like `userId`.
- `list` should only return current user's documents.
