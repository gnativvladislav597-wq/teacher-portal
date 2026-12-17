// Security test specification for Firestore rules verification against the Dirty Dozen payloads.
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: "Unauthenticated PII read", path: "/users/u1", op: "get", expect: "PERMISSION_DENIED" },
  { id: 2, name: "Cross-user PII read", path: "/users/u2", op: "get", expect: "PERMISSION_DENIED" },
  { id: 3, name: "Self-assigned teacher role on create", path: "/users/student1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 4, name: "Role escalation on profile update", path: "/users/student1", op: "update", expect: "PERMISSION_DENIED" },
  { id: 5, name: "Student modifying journal scores", path: "/students/st101", op: "write", expect: "PERMISSION_DENIED" },
  { id: 6, name: "Submission shortcutting to approved", path: "/submissions/sub1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 7, name: "Submission author spoofing", path: "/submissions/sub1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 8, name: "Mutating terminal approved submission", path: "/submissions/sub1", op: "update", expect: "PERMISSION_DENIED" },
  { id: 9, name: "Shadow field injection on calendar event", path: "/calendar_events/ev1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 10, name: "Client-forged createdAt timestamp", path: "/tutor_sessions/s1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 11, name: "Cross-user tutor message access", path: "/tutor_sessions/other/messages/m1", op: "create", expect: "PERMISSION_DENIED" },
  { id: 12, name: "Oversized path ID poisoning", path: "/topics/" + "x".repeat(200), op: "create", expect: "PERMISSION_DENIED" },
] as const;
