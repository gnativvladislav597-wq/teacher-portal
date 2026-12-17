import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import type {
  CalendarEventItem,
  GroupInfo,
  JournalInfo,
  ParentMessage,
  PortalState,
  StudentRecord,
  SubmissionItem,
  TestAssignment,
  TestItem,
  TeacherProfile,
  TopicItem,
  TutorMessageItem,
  TutorMode,
  TutorSessionItem,
  UserAccount,
} from "../types";

const cleanId = (raw: string) =>
  raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120) || `id_${Date.now()}`;

const clampStr = (val: string | undefined, max: number) =>
  typeof val === "string" ? val.trim().slice(0, max) : "";

function toDateObj(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "object" && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    try {
      return (val as { toDate: () => Date }).toDate();
    } catch {
      return null;
    }
  }
  return null;
}

function formatTimeFromTimestamp(val: unknown): string {
  const d = toDateObj(val) ?? new Date();
  return d.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
}

export interface CloudSnapshot {
  groups?: GroupInfo[];
  journals?: JournalInfo[];
  studentsData?: Record<string, StudentRecord[]>;
  topics?: TopicItem[];
  submissions?: SubmissionItem[];
  tests?: TestItem[];
  assignments?: TestAssignment[];
  calendarEvents?: CalendarEventItem[];
  parentMessages?: ParentMessage[];
  teacherProfiles?: TeacherProfile[];
}

export async function fetchOrCreateUserProfile(
  uid: string,
  email: string,
  displayName: string,
  requestedRole?: "teacher" | "student" | "parent",
  extras?: { group?: string; book?: string; studentId?: number }
): Promise<UserAccount> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      const role = (d.role as "teacher" | "student" | "parent") || "student";
      return {
        id: d.studentId ?? uid,
        uid,
        email: String(d.email || email),
        name: String(d.name || displayName || email),
        role,
        roleLabel: role === "teacher" ? "Викладач" : role === "parent" ? "Батьки" : "Студент",
        avatar: String(d.avatar || "ЛН"),
        group: typeof d.group === "string" ? d.group : undefined,
        book: typeof d.book === "string" ? d.book : undefined,
        studentId: typeof d.studentId === "number" ? d.studentId : undefined,
      };
    }

    const isBootstrapAdmin = email.toLowerCase() === "vladislavgnativ586@gmail.com";
    const resolvedRole: "teacher" | "student" | "parent" = isBootstrapAdmin
      ? requestedRole ?? "teacher"
      : requestedRole === "parent"
        ? "parent"
        : "student";

    const safeName = clampStr(displayName || email.split("@")[0], 120) || "Користувач ЛНУП";
    const parts = safeName.split(/\s+/);
    const avatar = ((parts[0]?.[0] || "Л") + (parts[1]?.[0] || "Н")).toUpperCase().slice(0, 4);

    const payload: Record<string, unknown> = {
      uid: cleanId(uid),
      email: clampStr(email, 200),
      name: safeName,
      role: resolvedRole,
      avatar,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (extras?.group) payload.group = clampStr(extras.group, 64);
    if (extras?.book) payload.book = clampStr(extras.book, 64);
    if (typeof extras?.studentId === "number") payload.studentId = Math.round(extras.studentId);

    await setDoc(ref, payload);

    return {
      id: extras?.studentId ?? uid,
      uid,
      email: clampStr(email, 200),
      name: safeName,
      role: resolvedRole,
      roleLabel: resolvedRole === "teacher" ? "Викладач" : resolvedRole === "parent" ? "Батьки" : "Студент",
      avatar,
      group: extras?.group,
      book: extras?.book,
      studentId: extras?.studentId,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfileCloud(
  uid: string,
  updates: { name?: string; group?: string; book?: string; studentId?: number }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name) {
      const safeName = clampStr(updates.name, 120);
      payload.name = safeName;
      const parts = safeName.split(/\s+/);
      payload.avatar = ((parts[0]?.[0] || "Л") + (parts[1]?.[0] || "Н")).toUpperCase().slice(0, 4);
    }
    if (updates.group) payload.group = clampStr(updates.group, 64);
    if (updates.book) payload.book = clampStr(updates.book, 64);
    if (typeof updates.studentId === "number") payload.studentId = Math.round(updates.studentId);
    await updateDoc(doc(db, "users", uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchPortalCloudSnapshot(
  uid: string,
  isTeacher: boolean
): Promise<CloudSnapshot> {
  const snapshot: CloudSnapshot = {};

  try {
    const [groupsSnap, journalsSnap, studentsSnap, topicsSnap, testsSnap, assignsSnap, eventsSnap, teacherProfilesSnap] =
      await Promise.all([
        getDocs(query(collection(db, "groups"), limit(50))),
        getDocs(query(collection(db, "journals"), limit(50))),
        getDocs(query(collection(db, "students"), limit(150))),
        getDocs(query(collection(db, "topics"), limit(100))),
        getDocs(query(collection(db, "tests"), limit(60))),
        getDocs(query(collection(db, "assignments"), limit(60))),
        getDocs(query(collection(db, "calendar_events"), limit(100))),
        getDocs(query(collection(db, "teacher_profiles"), limit(50))),
      ]);

    if (!groupsSnap.empty) {
      snapshot.groups = groupsSnap.docs.map((d) => ({
        key: String(d.data().key || d.id),
        code: String(d.data().code || d.id),
        name: String(d.data().name || d.id),
      }));
    }

    if (!journalsSnap.empty) {
      snapshot.journals = journalsSnap.docs.map((d) => ({
        id: d.id,
        subject: String(d.data().subject || ""),
        group: String(d.data().group || ""),
      }));
    }

    if (!studentsSnap.empty) {
      const grouped: Record<string, StudentRecord[]> = {};
      studentsSnap.docs.forEach((d) => {
        const data = d.data();
        const gKey = String(data.groupKey || "K-31");
        if (!grouped[gKey]) grouped[gKey] = [];
        grouped[gKey].push({
          id: Number(data.studentNumId || 0),
          name: String(data.name || ""),
          book: String(data.book || ""),
          scores: (data.scores as Record<string, number | "Н/Б">) || {},
        });
      });
      Object.values(grouped).forEach((arr) => arr.sort((a, b) => a.name.localeCompare(b.name, "uk")));
      snapshot.studentsData = grouped;
    }

    if (!topicsSnap.empty) {
      snapshot.topics = topicsSnap.docs
        .map((d) => ({
          id: d.id,
          title: String(d.data().title || ""),
          type: (d.data().type as TopicItem["type"]) || "lecture",
          date: String(d.data().date || ""),
          desc: typeof d.data().desc === "string" ? d.data().desc : undefined,
          url: typeof d.data().url === "string" ? d.data().url : undefined,
          subject: typeof d.data().subject === "string" ? d.data().subject : undefined,
          deadline: typeof d.data().deadline === "string" ? d.data().deadline : undefined,
          journalId: typeof d.data().journalId === "string" ? d.data().journalId : undefined,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
    }

    if (!testsSnap.empty) {
      snapshot.tests = testsSnap.docs.map((d) => ({
        id: d.id,
        title: String(d.data().title || ""),
        discipline: String(d.data().discipline || ""),
        duration: Number(d.data().duration || 15),
        questions: Array.isArray(d.data().questions) ? d.data().questions : [],
      }));
    }

    if (!assignsSnap.empty) {
      const assignmentsWithAttempts = await Promise.all(
        assignsSnap.docs.map(async (d) => {
          const data = d.data();
          const completedBy: Record<number, { score: number; completedAt: string }> = {};
          try {
            const attQuery = isTeacher
              ? query(collection(db, "assignments", d.id, "attempts"), limit(60))
              : query(
                  collection(db, "assignments", d.id, "attempts"),
                  where("studentUid", "==", uid),
                  limit(10)
                );
            const attSnap = await getDocs(attQuery);
            attSnap.docs.forEach((aDoc) => {
              const ad = aDoc.data();
              const sid = Number(ad.studentId || 0);
              const sc = Number(ad.score || 0);
              const ca = String(ad.completedAt || "");
              if (sid > 0) {
                completedBy[sid] = { score: sc, completedAt: ca };
              }
            });
          } catch {
            // Keep assignment metadata even if attempts subcollection is empty/restricted
          }
          const attemptScores = Object.values(completedBy).map((x) => x.score);
          const doneCount = attemptScores.length || Number(data.doneCount || 0);
          const avgScore =
            attemptScores.length > 0
              ? Math.round(attemptScores.reduce((acc, v) => acc + v, 0) / attemptScores.length)
              : Number(data.avgScore || 0);

          return {
            id: d.id,
            testId: String(data.testId || ""),
            targetType: (data.targetType as "group" | "all") || "group",
            targetVal: String(data.targetVal || "K-31"),
            deadline: String(data.deadline || ""),
            doneCount,
            avgScore,
            completedBy,
          } as TestAssignment;
        })
      );
      snapshot.assignments = assignmentsWithAttempts;
    }

    if (!eventsSnap.empty) {
      snapshot.calendarEvents = eventsSnap.docs
        .map((d) => ({
          id: d.id,
          title: String(d.data().title || ""),
          date: String(d.data().date || ""),
          time: typeof d.data().time === "string" ? d.data().time : undefined,
          type: (d.data().type as CalendarEventItem["type"]) || "event",
          group: typeof d.data().group === "string" ? d.data().group : undefined,
          subject: typeof d.data().subject === "string" ? d.data().subject : undefined,
          location: typeof d.data().location === "string" ? d.data().location : undefined,
          description: typeof d.data().description === "string" ? d.data().description : undefined,
          author: typeof d.data().author === "string" ? d.data().author : undefined,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
    }

    if (!teacherProfilesSnap.empty) {
      snapshot.teacherProfiles = teacherProfilesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerUid: typeof data.ownerUid === "string" ? data.ownerUid : undefined,
          name: String(data.name || ""),
          position: String(data.position || "Викладач фахових дисциплін"),
          photoUrl: typeof data.photoUrl === "string" ? data.photoUrl : undefined,
          email: String(data.email || ""),
          department: String(data.department || ""),
          location: String(data.location || ""),
          bio: String(data.bio || ""),
          education: String(data.education || ""),
          disciplines: Array.isArray(data.disciplines)
            ? data.disciplines.map((x) => String(x)).filter(Boolean).slice(0, 15)
            : [],
          consultationHours: String(data.consultationHours || ""),
        };
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "portal_collections");
  }

  try {
    const subQuery = isTeacher
      ? query(collection(db, "submissions"), limit(80))
      : query(collection(db, "submissions"), where("studentUid", "==", uid), limit(40));
    const subSnap = await getDocs(subQuery);
    if (!subSnap.empty) {
      snapshot.submissions = subSnap.docs
        .map((d) => {
          const data = d.data();
          const item: SubmissionItem = {
            id: d.id,
            kind: (data.kind as "sandbox" | "github") || "sandbox",
            studentId: Number(data.studentId || 0),
            studentName: String(data.studentName || ""),
            topicId: typeof data.topicId === "string" ? data.topicId : null,
            topicTitle: String(data.topicTitle || ""),
            url: typeof data.url === "string" ? data.url : null,
            date: String(data.date || ""),
            status: (data.status as SubmissionItem["status"]) || "pending",
            score: typeof data.score === "number" ? data.score : null,
            feedback: String(data.feedback || ""),
            ...(data.kind === "sandbox"
              ? {
                  code: {
                    html: String(data.htmlCode || ""),
                    css: String(data.cssCode || ""),
                    js: String(data.jsCode || ""),
                  },
                }
              : {}),
          };
          return {
            item,
            ms: toDateObj(data.createdAt)?.getTime() ?? 0,
          };
        })
        .sort((a, b) => b.ms - a.ms)
        .map((x) => x.item);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "submissions");
  }

  try {
    const msgQuery = isTeacher
      ? query(collection(db, "parent_messages"), limit(60))
      : query(collection(db, "parent_messages"), where("senderUid", "==", uid), limit(30));
    const msgSnap = await getDocs(msgQuery);
    if (!msgSnap.empty) {
      snapshot.parentMessages = msgSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            item: {
              id: d.id,
              sender: String(data.sender || ""),
              text: String(data.text || ""),
              date: String(data.date || ""),
            } as ParentMessage,
            ms: toDateObj(data.createdAt)?.getTime() ?? 0,
          };
        })
        .sort((a, b) => b.ms - a.ms)
        .map((x) => x.item);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "parent_messages");
  }

  return snapshot;
}

export async function seedInitialDataToCloud(portalState: PortalState): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Необхідно увійти через Google");

  let count = 0;
  try {
    const batch = writeBatch(db);
    portalState.groups.slice(0, 10).forEach((g) => {
      batch.set(doc(db, "groups", cleanId(g.key)), {
        key: cleanId(g.key),
        code: clampStr(g.code, 32),
        name: clampStr(g.name, 160),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    });

    portalState.journals.slice(0, 15).forEach((j) => {
      batch.set(doc(db, "journals", cleanId(j.id)), {
        subject: clampStr(j.subject, 140),
        group: clampStr(j.group, 64),
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      count++;
    });

    Object.entries(portalState.studentsData).forEach(([groupKey, list]) => {
      list.slice(0, 45).forEach((st) => {
        batch.set(doc(db, "students", cleanId(`st_${groupKey}_${st.id}`)), {
          studentNumId: Math.round(st.id),
          groupKey: clampStr(groupKey, 64),
          name: clampStr(st.name, 140),
          book: clampStr(st.book, 64),
          scores: st.scores || {},
          ownerId: uid,
          updatedAt: serverTimestamp(),
        });
        count++;
      });
    });

    portalState.topics.slice(0, 30).forEach((t) => {
      const data: Record<string, unknown> = {
        title: clampStr(t.title, 200),
        type: t.type,
        date: clampStr(t.date, 32),
        ownerId: uid,
        createdAt: serverTimestamp(),
      };
      if (t.desc) data.desc = clampStr(t.desc, 1000);
      if (t.url) data.url = clampStr(t.url, 500);
      if (t.subject) data.subject = clampStr(t.subject, 120);
      if (t.deadline) data.deadline = clampStr(t.deadline, 32);
      if (t.journalId) data.journalId = clampStr(t.journalId, 64);
      batch.set(doc(db, "topics", cleanId(t.id)), data);
      count++;
    });

    portalState.tests.slice(0, 20).forEach((test) => {
      if (!test.questions.length) return;
      batch.set(doc(db, "tests", cleanId(test.id)), {
        title: clampStr(test.title, 200),
        discipline: clampStr(test.discipline, 140),
        duration: Math.max(1, Math.min(240, Math.round(test.duration))),
        questions: test.questions.slice(0, 50),
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
      count++;
    });

    portalState.calendarEvents.slice(0, 30).forEach((ev) => {
      const data: Record<string, unknown> = {
        title: clampStr(ev.title, 200),
        date: clampStr(ev.date, 20),
        type: ev.type,
        authorUid: uid,
        createdAt: serverTimestamp(),
      };
      if (ev.time) data.time = clampStr(ev.time, 16);
      if (ev.group) data.group = clampStr(ev.group, 64);
      if (ev.subject) data.subject = clampStr(ev.subject, 120);
      if (ev.location) data.location = clampStr(ev.location, 120);
      if (ev.description) data.description = clampStr(ev.description, 600);
      if (ev.author) data.author = clampStr(ev.author, 120);
      batch.set(doc(db, "calendar_events", cleanId(ev.id)), data);
      count++;
    });

    Object.values(portalState.teacherProfiles ?? {})
      .slice(0, 20)
      .forEach((tp) => {
        const docId = cleanId(tp.id);
        const payload: Record<string, unknown> = {
          ownerUid: tp.ownerUid ? cleanId(tp.ownerUid) : uid,
          name: clampStr(tp.name, 140) || "Викладач ЛНУП",
          position: clampStr(tp.position, 140) || "Викладач",
          email: clampStr(tp.email, 200) || "teacher@stryi-college.edu.ua",
          department: clampStr(tp.department, 180) || "Циклова комісія",
          location: clampStr(tp.location, 180) || "Кабінет №58",
          bio: clampStr(tp.bio, 1500) || "Викладач коледжу",
          education: clampStr(tp.education, 1500) || "Вища освіта",
          disciplines: (tp.disciplines.length ? tp.disciplines : ["Інформатика"])
            .map((x) => clampStr(x, 140))
            .filter(Boolean)
            .slice(0, 15),
          consultationHours: clampStr(tp.consultationHours, 400) || "За розкладом",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (tp.photoUrl && tp.photoUrl.length <= 245000) {
          payload.photoUrl = tp.photoUrl;
        }
        batch.set(doc(db, "teacher_profiles", docId), payload);
        count++;
      });

    await batch.commit();

    // Commit assignments in a second batch after tests exist in Firestore
    if (portalState.assignments.length > 0) {
      const testIds = new Set(portalState.tests.slice(0, 20).map((t) => cleanId(t.id)));
      const assignBatch = writeBatch(db);
      let assignCount = 0;
      portalState.assignments.slice(0, 20).forEach((a) => {
        const cleanTestId = cleanId(a.testId);
        if (!testIds.has(cleanTestId)) return;
        assignBatch.set(doc(db, "assignments", cleanId(a.id)), {
          testId: cleanTestId,
          targetType: a.targetType === "all" ? "all" : "group",
          targetVal: clampStr(a.targetVal, 64),
          deadline: clampStr(a.deadline, 32),
          doneCount: Math.max(0, Math.round(a.doneCount)),
          avgScore: Math.max(0, Math.min(100, Math.round(a.avgScore))),
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
        assignCount++;
      });
      if (assignCount > 0) {
        await assignBatch.commit();
        count += assignCount;
      }
    }

    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "seed_initial_data");
  }
}

export async function saveStudentScoresCloud(groupKey: string, student: StudentRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(`st_${groupKey}_${student.id}`);
  try {
    await setDoc(doc(db, "students", docId), {
      studentNumId: Math.round(student.id),
      groupKey: clampStr(groupKey, 64),
      name: clampStr(student.name, 140),
      book: clampStr(student.book, 64),
      scores: student.scores || {},
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `students/${docId}`);
  }
}

export async function saveBatchStudentScoresCloud(
  groupKey: string,
  students: StudentRecord[]
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || students.length === 0) return;
  try {
    const batch = writeBatch(db);
    students.slice(0, 60).forEach((st) => {
      const docId = cleanId(`st_${groupKey}_${st.id}`);
      batch.set(doc(db, "students", docId), {
        studentNumId: Math.round(st.id),
        groupKey: clampStr(groupKey, 64),
        name: clampStr(st.name, 140),
        book: clampStr(st.book, 64),
        scores: st.scores || {},
        ownerId: uid,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `students_batch/${groupKey}`);
  }
}

export async function saveGroupCloud(group: GroupInfo): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(group.key);
  try {
    await setDoc(doc(db, "groups", docId), {
      key: docId,
      code: clampStr(group.code, 32),
      name: clampStr(group.name, 160),
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `groups/${docId}`);
  }
}

export async function saveJournalCloud(journal: JournalInfo): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(journal.id);
  try {
    await setDoc(doc(db, "journals", docId), {
      subject: clampStr(journal.subject, 140),
      group: clampStr(journal.group, 64),
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `journals/${docId}`);
  }
}

export async function saveTestCloud(test: TestItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !test.questions.length) return;
  const docId = cleanId(test.id);
  try {
    await setDoc(doc(db, "tests", docId), {
      title: clampStr(test.title, 200),
      discipline: clampStr(test.discipline, 140),
      duration: Math.max(1, Math.min(240, Math.round(test.duration))),
      questions: test.questions.slice(0, 50),
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `tests/${docId}`);
  }
}

export async function deleteTestCloud(testId: string, assignmentIds: string[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(testId);
  try {
    const batch = writeBatch(db);
    assignmentIds.forEach((aid) => batch.delete(doc(db, "assignments", cleanId(aid))));
    batch.delete(doc(db, "tests", docId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tests/${docId}`);
  }
}

export async function saveAssignmentCloud(
  assignment: TestAssignment,
  test?: TestItem
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const cleanTestId = cleanId(assignment.testId);
  const docId = cleanId(assignment.id);
  try {
    const testSnap = await getDoc(doc(db, "tests", cleanTestId));
    if (!testSnap.exists() && test && test.questions.length > 0) {
      await setDoc(doc(db, "tests", cleanTestId), {
        title: clampStr(test.title, 200),
        discipline: clampStr(test.discipline, 140),
        duration: Math.max(1, Math.min(240, Math.round(test.duration))),
        questions: test.questions.slice(0, 50),
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, "assignments", docId), {
      testId: cleanTestId,
      targetType: assignment.targetType === "all" ? "all" : "group",
      targetVal: clampStr(assignment.targetVal, 64),
      deadline: clampStr(assignment.deadline, 32),
      doneCount: Math.max(0, Math.round(assignment.doneCount)),
      avgScore: Math.max(0, Math.min(100, Math.round(assignment.avgScore))),
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `assignments/${docId}`);
  }
}

export async function saveTestAttemptCloud(
  assignmentId: string,
  studentId: number,
  scorePct: number,
  completedAt: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const cleanAssignId = cleanId(assignmentId);
  const attemptId = cleanId(`att_${uid}_${Date.now()}`);
  try {
    const assignSnap = await getDoc(doc(db, "assignments", cleanAssignId));
    if (!assignSnap.exists()) return;
    await setDoc(doc(db, "assignments", cleanAssignId, "attempts", attemptId), {
      studentUid: uid,
      studentId: Math.round(studentId),
      score: Math.max(0, Math.min(100, Math.round(scorePct))),
      completedAt: clampStr(completedAt, 32),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `assignments/${cleanAssignId}/attempts/${attemptId}`);
  }
}

export async function saveCalendarEventCloud(ev: CalendarEventItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(ev.id);
  try {
    const data: Record<string, unknown> = {
      title: clampStr(ev.title, 200),
      date: clampStr(ev.date, 20),
      type: ev.type,
      authorUid: uid,
      createdAt: serverTimestamp(),
    };
    if (ev.time) data.time = clampStr(ev.time, 16);
    if (ev.group) data.group = clampStr(ev.group, 64);
    if (ev.subject) data.subject = clampStr(ev.subject, 120);
    if (ev.location) data.location = clampStr(ev.location, 120);
    if (ev.description) data.description = clampStr(ev.description, 600);
    if (ev.author) data.author = clampStr(ev.author, 120);
    await setDoc(doc(db, "calendar_events", docId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `calendar_events/${docId}`);
  }
}

export async function deleteCalendarEventCloud(id: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(id);
  try {
    await deleteDoc(doc(db, "calendar_events", docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `calendar_events/${docId}`);
  }
}

export async function saveParentMessageCloud(msg: ParentMessage): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(msg.id);
  try {
    await setDoc(doc(db, "parent_messages", docId), {
      sender: clampStr(msg.sender, 140),
      senderUid: uid,
      text: clampStr(msg.text, 1200),
      date: clampStr(msg.date, 32),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `parent_messages/${docId}`);
  }
}

export async function saveSubmissionCloud(sub: SubmissionItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(sub.id);
  try {
    const data: Record<string, unknown> = {
      studentUid: uid,
      studentId: Math.round(sub.studentId),
      studentName: clampStr(sub.studentName, 140),
      kind: sub.kind === "github" ? "github" : "sandbox",
      topicTitle: clampStr(sub.topicTitle, 200),
      date: clampStr(sub.date, 32),
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (sub.topicId) data.topicId = clampStr(sub.topicId, 64);
    if (sub.url) data.url = clampStr(sub.url, 500);
    if (sub.code?.html) data.htmlCode = clampStr(sub.code.html, 20000);
    if (sub.code?.css) data.cssCode = clampStr(sub.code.css, 20000);
    if (sub.code?.js) data.jsCode = clampStr(sub.code.js, 20000);
    await setDoc(doc(db, "submissions", docId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${docId}`);
  }
}

export async function reviewSubmissionCloud(
  subId: string,
  status: "approved" | "revision",
  score: number | null,
  feedback: string,
  topicId?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(subId);
  try {
    const payload: Record<string, unknown> = {
      status,
      feedback: clampStr(feedback, 1500),
      updatedAt: serverTimestamp(),
    };
    if (typeof score === "number") payload.score = Math.max(0, Math.min(100, Math.round(score)));
    if (topicId) payload.topicId = clampStr(topicId, 64);
    await updateDoc(doc(db, "submissions", docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${docId}`);
  }
}

export async function saveTopicCloud(topic: TopicItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(topic.id);
  try {
    const data: Record<string, unknown> = {
      title: clampStr(topic.title, 200),
      type: topic.type,
      date: clampStr(topic.date, 32),
      ownerId: uid,
      createdAt: serverTimestamp(),
    };
    if (topic.desc) data.desc = clampStr(topic.desc, 1000);
    if (topic.url) data.url = clampStr(topic.url, 500);
    if (topic.subject) data.subject = clampStr(topic.subject, 120);
    if (topic.deadline) data.deadline = clampStr(topic.deadline, 32);
    if (topic.journalId) data.journalId = clampStr(topic.journalId, 64);
    await setDoc(doc(db, "topics", docId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `topics/${docId}`);
  }
}

export async function deleteTopicCloud(topicId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(topicId);
  try {
    await deleteDoc(doc(db, "topics", docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `topics/${docId}`);
  }
}

export async function fetchTutorSessionsCloud(uid: string): Promise<TutorSessionItem[]> {
  try {
    const q = query(
      collection(db, "tutor_sessions"),
      where("ownerId", "==", uid),
      limit(20)
    );
    const snap = await getDocs(q);
    const sessionsWithOrder: Array<{ item: TutorSessionItem; ms: number }> = [];
    for (const d of snap.docs) {
      const data = d.data();
      const msgSnap = await getDocs(
        query(collection(db, "tutor_sessions", d.id, "messages"), orderBy("createdAt", "asc"), limit(50))
      );
      const messages: TutorMessageItem[] = msgSnap.docs.map((m) => {
        const md = m.data();
        return {
          id: m.id,
          role: md.senderRole === "model" ? "model" : "user",
          text: String(md.text || ""),
          createdAt: formatTimeFromTimestamp(md.createdAt),
        };
      });
      const updatedMs = toDateObj(data.updatedAt)?.getTime() ?? 0;
      sessionsWithOrder.push({
        ms: updatedMs,
        item: {
          id: d.id,
          title: String(data.title || "Діалог з тьютором"),
          discipline: String(data.discipline || "WEB-технології та WEB-дизайн"),
          mode: (data.mode as TutorMode) || "student_tutor",
          updatedAt: formatTimeFromTimestamp(data.updatedAt),
          messages,
        },
      });
    }
    return sessionsWithOrder.sort((a, b) => b.ms - a.ms).map((x) => x.item);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "tutor_sessions");
  }
}

export async function saveTutorTurnCloud(
  session: TutorSessionItem,
  userMsg: TutorMessageItem,
  modelMsg: TutorMessageItem
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const sessionId = cleanId(session.id);
  try {
    const sessionRef = doc(db, "tutor_sessions", sessionId);
    const existingSnap = await getDoc(sessionRef);
    if (!existingSnap.exists()) {
      await setDoc(sessionRef, {
        ownerId: uid,
        title: clampStr(session.title, 160),
        discipline: clampStr(session.discipline, 120),
        mode: session.mode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(sessionRef, {
        title: clampStr(session.title, 160),
        discipline: clampStr(session.discipline, 120),
        mode: session.mode,
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, "tutor_sessions", sessionId, "messages", cleanId(userMsg.id)), {
      ownerId: uid,
      senderRole: "user",
      text: clampStr(userMsg.text, 16000),
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "tutor_sessions", sessionId, "messages", cleanId(modelMsg.id)), {
      ownerId: uid,
      senderRole: "model",
      text: clampStr(modelMsg.text, 16000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tutor_sessions/${sessionId}`);
  }
}

export async function deleteTutorSessionCloud(sessionId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const clean = cleanId(sessionId);
  try {
    const msgSnap = await getDocs(
      query(collection(db, "tutor_sessions", clean, "messages"), limit(60))
    );
    const batch = writeBatch(db);
    msgSnap.docs.forEach((m) => batch.delete(m.ref));
    batch.delete(doc(db, "tutor_sessions", clean));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tutor_sessions/${clean}`);
  }
}

export async function saveTeacherProfileCloud(profile: TeacherProfile): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docId = cleanId(profile.id);
  const path = `teacher_profiles/${docId}`;
  try {
    const ref = doc(db, "teacher_profiles", docId);
    const existingSnap = await getDoc(ref);
    const disciplines = (profile.disciplines.length ? profile.disciplines : ["Інформатика"])
      .map((x) => clampStr(x, 140))
      .filter(Boolean)
      .slice(0, 15);
    const baseData: Record<string, unknown> = {
      name: clampStr(profile.name, 140) || "Викладач ЛНУП",
      position: clampStr(profile.position, 140) || "Викладач",
      email: clampStr(profile.email, 200) || (auth.currentUser?.email || "teacher@stryi-college.edu.ua"),
      department: clampStr(profile.department, 180) || "Циклова комісія",
      location: clampStr(profile.location, 180) || "Кабінет №58",
      bio: clampStr(profile.bio, 1500) || "Викладач коледжу",
      education: clampStr(profile.education, 1500) || "Вища освіта",
      disciplines,
      consultationHours: clampStr(profile.consultationHours, 400) || "За розкладом",
      updatedAt: serverTimestamp(),
    };
    if (profile.photoUrl && profile.photoUrl.length <= 245000) {
      baseData.photoUrl = profile.photoUrl;
    } else if (profile.photoUrl === "") {
      baseData.photoUrl = "";
    }

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...baseData,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
