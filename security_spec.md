# GlobalVisa Security Specification

## 1. Data Invariants
1. **Nationality Lock**: All `visa_products` and `applications` enforce `originCountry == 'Việt Nam'` and `customers` enforce `nationality == 'Việt Nam'`.
2. **Identity Integrity**: Standard users can only create `customers/{uid}` where `uid == request.auth.uid` and `role == 'customer'`. Role escalation to `'admin'` is forbidden on client create/update.
3. **Application Ownership & State Locking**: Standard users can only read/list/create/update their own `applications` (`userId == request.auth.uid`). Users may only update applications while `status` is `'Draft'` or `'Action Required'`, and cannot self-approve (`Approved`) or forge `adminNotes` or `Submitted to Gov`.
4. **Catalog & Article Integrity**: `visa_products` and `articles` are publicly readable (`get`, `list`), and writable strictly by verified admins (`isAdmin()`).
5. **PII Protection**: `customers` and `applications` never allow blanket `isSignedIn()` reads or lists. `allow list` strictly evaluates `resource.data.uid == request.auth.uid` (customers) or `resource.data.userId == request.auth.uid` (applications), or `isAdmin()`.
6. **Temporal & Immutable Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create/update; `createdAt`, `userId`, `uid`, `originCountry` are immutable.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/customers/user123`.
2. Unauthenticated list on `/applications`.
3. Standard user creating `/customers/userA` with `role: "admin"` (privilege escalation).
4. Standard user updating own `/customers/userA` to `role: "admin"` (shadow role mutation).
5. Standard user creating `/customers/otherUser` with `uid: "otherUser"` (identity spoofing).
6. Standard user reading `/applications/appOfUserB` (cross-tenant PII leak).
7. Standard user creating `/applications/app1` with `status: "Approved"` (state shortcutting).
8. Standard user updating `/applications/app1` from `Draft` to `Approved` or modifying `adminNotes` (unauthorized approval).
9. Standard user updating an already `Approved` `/applications/app1` (terminal state tampering).
10. Standard user writing a shadow ghost field `{ isVerified: true }` on `/applications/app1` (shadow field injection).
11. Unverified email admin spoof (`email: "duong.nam@m.tugo.com.vn"`, `email_verified: false`) attempting `/applications` list.
12. Standard user writing a new price (`priceVnd: 1000`) to `/visa_products/us-b1-b2` (catalog tampering).
