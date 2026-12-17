# Security Specification & Payload TDD

## 1. Data Invariants
1. A user profile in `/users/{userId}` can only be read by its owner or an authenticated teacher/admin, preventing PII email exposure across students or guests.
2. Users cannot self-elevate to `role: "teacher"` unless they are a verified admin (`vladislavgnativ586@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`).
3. Grades in `/students/{studentRecordId}` and curriculum items in `/groups/{groupId}`, `/topics/{topicId}` can only be created, updated, or deleted by a verified teacher/admin.
4. Student work in `/submissions/{subId}` must bind `studentUid == request.auth.uid` on creation with initial `status == "pending"` and cannot be updated once `status == "approved"` unless by a teacher/admin.
5. Parent messages in `/parent_messages/{msgId}` can only be listed or read by the message author (`senderUid == request.auth.uid`) or a verified teacher/admin.
6. AI tutor sessions in `/tutor_sessions/{sessionId}` and subcollection `/messages/{messageId}` are strictly private to `ownerId == request.auth.uid`, enforced via `get()` Master Gate on the parent session.
7. Every document write enforces strict `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, `isValidId()` on document IDs, string length caps, and `request.time` on `createdAt`/`updatedAt`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1` -> Denied (not signed in).
2. Student trying to read another student's `/users/u2` profile -> Denied (PII isolation).
3. Student trying to self-register `/users/{uid}` with `role: "teacher"` -> Denied (role escalation blocked).
4. Student trying to update own `/users/{uid}` changing `role` to `"teacher"` -> Denied (`affectedKeys` excludes `role`).
5. Student trying to write directly to `/students/st1` scores -> Denied (`isTeacher()` required).
6. Student creating `/submissions/sub1` with `status: "approved"` and `score: 100` -> Denied (initial status must be `"pending"`).
7. Student creating `/submissions/sub1` with `studentUid: "someone_else"` -> Denied (identity spoofing blocked).
8. Student updating an already `"approved"` submission -> Denied (terminal state lock).
9. Shadow field injection on `/calendar_events/ev1` (`{ ..., isOfficialOverride: true }`) -> Denied (`keys().hasOnly` rejects unknown fields).
10. Spoofed timestamp on `/tutor_sessions/s1` (`createdAt: "2020-01-01"`) -> Denied (`createdAt == request.time` required).
11. Cross-user access on `/tutor_sessions/other_session/messages/m1` -> Denied (Master Gate `ownerId` mismatch).
12. Invalid path ID (`1500`-char string or invalid chars) on `/topics/{topicId}` -> Denied (`isValidId` blocks resource poisoning).
