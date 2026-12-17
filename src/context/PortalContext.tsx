import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, testConnection } from "../firebase";
import {
  ACCOUNTS,
  createInitialState,
  createStarterTeacherProfile,
} from "../data/initialData";
import {
  deleteCalendarEventCloud,
  deleteTestCloud,
  deleteTopicCloud,
  deleteTutorSessionCloud,
  fetchOrCreateUserProfile,
  fetchPortalCloudSnapshot,
  fetchTutorSessionsCloud,
  reviewSubmissionCloud,
  saveAssignmentCloud,
  saveBatchStudentScoresCloud,
  saveCalendarEventCloud,
  saveGroupCloud,
  saveJournalCloud,
  saveParentMessageCloud,
  saveStudentScoresCloud,
  saveSubmissionCloud,
  saveTeacherProfileCloud,
  saveTestAttemptCloud,
  saveTestCloud,
  saveTopicCloud,
  saveTutorTurnCloud,
  seedInitialDataToCloud,
  updateUserProfileCloud,
} from "../services/firestoreSync";
import { parseJsonResponse } from "../utils/aiClient";
import { computeStudentAverage } from "../utils/grades";
import {
  computeProsodicTuning,
  listRankedSpeechVoices,
  pickBestBrowserVoice,
  prepareTextForSpeech,
  segmentProsodicPhrases,
  type SpeechVoiceOption,
} from "../utils/speechEngine";
import type {
  AttendanceCode,
  CalendarEventItem,
  ColorBlindMode,
  ColorTheme,
  CourseContextPayload,
  GradeValue,
  MaterialType,
  PortalState,
  StudentRecord,
  TabId,
  TeacherProfile,
  TestAssignment,
  TestItem,
  TutorImageAttachment,
  TutorMessageItem,
  TutorMode,
  TutorSessionItem,
  UserAccount,
  VisualMode,
} from "../types";

const STORAGE_KEY = "PORTAL_LNUP_STRYI_V9";
const TUTOR_STORAGE_KEY = "PORTAL_LNUP_TUTOR_CHATS_V1";

export interface ToastMessage {
  id: string;
  text: string;
  type: "info" | "success" | "error";
}

interface OpenTutorOptions {
  discipline?: string;
  mode?: TutorMode;
  initialPrompt?: string;
  codeSnippet?: string;
  openDrawer?: boolean;
}

interface PortalContextValue {
  state: PortalState;
  toasts: ToastMessage[];
  showToast: (text: string, type?: "info" | "success" | "error") => void;
  setActiveTab: (tab: TabId) => void;
  quickLogin: (role: "teacher" | "student" | "parent") => void;
  loginAs: (user: UserAccount) => void;
  logout: () => void;
  registerUser: (user: UserAccount, groupKey?: string) => void;
  updateState: (updater: (prev: PortalState) => PortalState) => void;
  updateStudentScore: (groupKey: string, studentId: number, topicId: string, val: GradeValue) => void;
  batchGradeGroup: (groupKey: string, topicId: string, val: GradeValue) => void;
  addTopic: (payload: {
    title: string;
    type: MaterialType;
    date: string;
    desc?: string;
    url?: string;
    subject?: string;
    deadline?: string;
    addToJournal?: boolean;
  }) => void;
  deleteTopic: (topicId: string) => void;
  addGroup: (code: string, desc: string, studentNames: string[]) => boolean;
  addStudents: (groupKey: string, studentNames: string[]) => number;
  addJournal: (subject: string, groupKey: string) => boolean;
  cycleAttendance: (sessionId: string, studentId: number) => void;
  addAttendanceSession: (groupKey: string, label: string, date: string) => void;
  reviewSubmission: (
    subId: string,
    status: "approved" | "revision",
    score: number | null,
    feedback: string,
    targetTopicId?: string
  ) => void;
  batchReviewSubmissions: (
    subIds: string[],
    status: "approved" | "revision",
    score: number | null,
    feedback: string,
    targetTopicId?: string
  ) => void;
  reportPreset: {
    kind?: "group" | "student" | "parent" | "submissions";
    studentId?: number;
    submissionId?: string;
  } | null;
  setReportPreset: (
    preset: {
      kind?: "group" | "student" | "parent" | "submissions";
      studentId?: number;
      submissionId?: string;
    } | null
  ) => void;
  openReportForTarget: (preset: {
    kind?: "group" | "student" | "parent" | "submissions";
    studentId?: number;
    submissionId?: string;
  }) => void;
  submitSandboxWork: (
    title: string,
    code: { html: string; css: string; js: string },
    topicId?: string
  ) => void;
  submitLinkWork: (title: string, url: string, topicId?: string) => void;
  createTest: (test: TestItem) => void;
  assignTestToGroup: (testId: string, groupKey: string, deadline: string) => void;
  deleteTest: (testId: string) => void;
  submitTestAttempt: (assignmentId: string, scorePct: number) => void;
  toggleChecklistItem: (itemId: string) => void;
  addCalendarEvent: (ev: Omit<CalendarEventItem, "id">) => void;
  deleteCalendarEvent: (id: string) => void;
  sendConsultationRequest: (date: string, format: string, topic: string) => void;
  sendParentMessage: (text: string) => boolean;
  saveTeacherProfile: (profile: TeacherProfile) => Promise<void>;
  selectTeacherProfile: (profileId: string) => void;
  exportBackupJson: () => void;
  importBackupJson: (file: File) => void;
  resetAllData: () => void;
  speakText: (text: string) => void;
  stopSpeech: () => void;
  togglePauseSpeech: () => void;
  testVoiceSample: () => void;
  availableVoices: SpeechVoiceOption[];
  activeVoiceLabel: string;
  isSpeaking: boolean;
  ttsLoading: boolean;
  ttsPaused: boolean;
  isListening: boolean;
  toggleVoiceListening: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (v: boolean) => void;
  registerModalOpen: boolean;
  setRegisterModalOpen: (v: boolean) => void;
  a11yModalOpen: boolean;
  setA11yModalOpen: (v: boolean) => void;
  a11yModalTab: "themes" | "reading" | "speech" | "data";
  setA11yModalTab: (tab: "themes" | "reading" | "speech" | "data") => void;
  cmdPaletteOpen: boolean;
  setCmdPaletteOpen: (v: boolean) => void;
  consultModalOpen: boolean;
  setConsultModalOpen: (v: boolean) => void;
  // Cloud Sync & Firebase Auth
  firebaseUid: string | null;
  authReady: boolean;
  cloudConnected: boolean;
  cloudBusy: boolean;
  signInWithGoogle: (preferredRole?: "teacher" | "student" | "parent") => Promise<void>;
  syncCloudNow: () => Promise<void>;
  seedCloudData: () => Promise<void>;
  updateCloudProfileDetails: (updates: { name?: string; group?: string; studentId?: number }) => Promise<void>;
  // Multi-turn AI Tutor
  tutorSessions: TutorSessionItem[];
  activeTutorSessionId: string;
  setActiveTutorSessionId: (id: string) => void;
  tutorDrawerOpen: boolean;
  setTutorDrawerOpen: (v: boolean) => void;
  tutorDraftPrompt: string;
  setTutorDraftPrompt: (v: string) => void;
  tutorCodeContext: string;
  setTutorCodeContext: (v: string) => void;
  tutorSending: boolean;
  createNewTutorSession: (opts?: { discipline?: string; mode?: TutorMode; title?: string }) => TutorSessionItem;
  deleteTutorSession: (id: string) => void;
  sendTutorMessage: (
    text: string,
    opts?: {
      sessionId?: string;
      overrideSession?: TutorSessionItem;
      discipline?: string;
      mode?: TutorMode;
      useGrounding?: boolean;
      tone?: string;
      codeSnippet?: string;
      image?: TutorImageAttachment;
    }
  ) => Promise<TutorMessageItem | null>;
  openTutorWithPrompt: (opts: OpenTutorOptions) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function loadPersistedState(): PortalState {
  const fresh = createInitialState();
  if (typeof window === "undefined") return fresh;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      ...fresh,
      ...parsed,
      groups: parsed.groups?.length ? parsed.groups : fresh.groups,
      journals: parsed.journals?.length ? parsed.journals : fresh.journals,
      studentsData: { ...fresh.studentsData, ...(parsed.studentsData ?? {}) },
      topics: parsed.topics?.length ? parsed.topics : fresh.topics,
      attendanceSessions: parsed.attendanceSessions?.length
        ? parsed.attendanceSessions
        : fresh.attendanceSessions,
      calendarEvents: parsed.calendarEvents?.length ? parsed.calendarEvents : fresh.calendarEvents,
      docs: parsed.docs?.length ? parsed.docs : fresh.docs,
      teacherProfiles: { ...fresh.teacherProfiles, ...(parsed.teacherProfiles ?? {}) },
      activeTeacherProfileId: parsed.activeTeacherProfileId || fresh.activeTeacherProfileId,
    };
  } catch {
    return fresh;
  }
}

function createDefaultTutorSession(role: string = "teacher"): TutorSessionItem {
  const mode: TutorMode =
    role === "teacher" ? "teacher_method" : role === "parent" ? "parent_guide" : "student_tutor";
  return {
    id: `ts_${Date.now()}`,
    title: "Новий діалог із ШІ-тьютором",
    discipline: "WEB-технології та WEB-дизайн",
    mode,
    updatedAt: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
    messages: [],
  };
}

function loadTutorSessions(): TutorSessionItem[] {
  if (typeof window === "undefined") return [createDefaultTutorSession()];
  try {
    const raw = localStorage.getItem(TUTOR_STORAGE_KEY);
    if (!raw) return [createDefaultTutorSession()];
    const parsed = JSON.parse(raw) as TutorSessionItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createDefaultTutorSession()];
  } catch {
    return [createDefaultTutorSession()];
  }
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PortalState>(loadPersistedState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechVoiceOption[]>([]);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState("");
  const [isListening, setIsListening] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [a11yModalOpen, setA11yModalOpen] = useState(false);
  const [a11yModalTab, setA11yModalTab] = useState<"themes" | "reading" | "speech" | "data">("themes");
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [consultModalOpen, setConsultModalOpen] = useState(false);
  const [reportPreset, setReportPreset] = useState<{
    kind?: "group" | "student" | "parent" | "submissions";
    studentId?: number;
    submissionId?: string;
  } | null>(null);

  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(true);
  const [cloudBusy, setCloudBusy] = useState(false);

  const [tutorSessions, setTutorSessions] = useState<TutorSessionItem[]>(loadTutorSessions);
  const [activeTutorSessionId, setActiveTutorSessionId] = useState<string>(
    () => loadTutorSessions()[0]?.id || ""
  );
  const [tutorDrawerOpen, setTutorDrawerOpen] = useState(false);
  const [tutorDraftPrompt, setTutorDraftPrompt] = useState("");
  const [tutorCodeContext, setTutorCodeContext] = useState("");
  const [tutorSending, setTutorSending] = useState(false);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechAbortRef = useRef<AbortController | null>(null);
  const speechSessionIdRef = useRef(0);
  const speechPauseTimerRef = useRef<number | null>(null);
  const ttsPausedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const tutorSessionsRef = useRef(tutorSessions);
  tutorSessionsRef.current = tutorSessions;
  const activeTutorSessionIdRef = useRef(activeTutorSessionId);
  activeTutorSessionIdRef.current = activeTutorSessionId;
  const tutorCodeContextRef = useRef(tutorCodeContext);
  tutorCodeContextRef.current = tutorCodeContext;

  const showToast = useCallback((text: string, type: "info" | "success" | "error" = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Persist local cache
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      const compactSessions = tutorSessions.slice(0, 15).map((s) => ({
        ...s,
        messages: s.messages.map(({ attachmentPreview: _preview, ...rest }) => rest),
      }));
      localStorage.setItem(TUTOR_STORAGE_KEY, JSON.stringify(compactSessions));
    } catch {
      // Ignore quota errors
    }
  }, [tutorSessions]);

  // Firebase Auth & connection gate
  const applyCloudSnapshot = useCallback(
    async (uid: string, role: "teacher" | "student" | "parent") => {
      setCloudBusy(true);
      try {
        const [snap, remoteSessions] = await Promise.all([
          fetchPortalCloudSnapshot(uid, role === "teacher"),
          fetchTutorSessionsCloud(uid),
        ]);
        setState((prev) => {
          const nextTeacherProfiles = { ...prev.teacherProfiles };
          if (snap.teacherProfiles?.length) {
            snap.teacherProfiles.forEach((tp) => {
              nextTeacherProfiles[tp.id] = tp;
            });
          }
          let nextCurrentUser = prev.currentUser;
          if (nextCurrentUser?.role === "teacher") {
            const matchedProfile =
              nextTeacherProfiles[String(nextCurrentUser.uid || nextCurrentUser.id)] ||
              Object.values(nextTeacherProfiles).find(
                (p) => p.ownerUid === nextCurrentUser?.uid
              );
            if (matchedProfile) {
              nextCurrentUser = {
                ...nextCurrentUser,
                name: matchedProfile.name || nextCurrentUser.name,
                photoUrl: matchedProfile.photoUrl ?? nextCurrentUser.photoUrl,
                department: matchedProfile.department || nextCurrentUser.department,
              };
            }
          }
          return {
            ...prev,
            currentUser: nextCurrentUser,
            groups: snap.groups?.length ? snap.groups : prev.groups,
            journals: snap.journals?.length ? snap.journals : prev.journals,
            studentsData: snap.studentsData
              ? { ...prev.studentsData, ...snap.studentsData }
              : prev.studentsData,
            topics: snap.topics?.length ? snap.topics : prev.topics,
            submissions: snap.submissions?.length ? snap.submissions : prev.submissions,
            tests: snap.tests?.length ? snap.tests : prev.tests,
            assignments: snap.assignments?.length ? snap.assignments : prev.assignments,
            calendarEvents: snap.calendarEvents?.length ? snap.calendarEvents : prev.calendarEvents,
            parentMessages: snap.parentMessages?.length ? snap.parentMessages : prev.parentMessages,
            teacherProfiles: nextTeacherProfiles,
          };
        });
        if (remoteSessions.length > 0) {
          setTutorSessions(remoteSessions);
          setActiveTutorSessionId(remoteSessions[0].id);
        }
      } catch (err) {
        console.error("Cloud snapshot sync warning:", err);
      } finally {
        setCloudBusy(false);
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    void testConnection().then((ok) => setCloudConnected(ok));

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setFirebaseUid(null);
        setAuthReady(true);
        return;
      }
      setFirebaseUid(fbUser.uid);
      try {
        const profile = await fetchOrCreateUserProfile(
          fbUser.uid,
          fbUser.email || "",
          fbUser.displayName || "Користувач ЛНУП"
        );
        setState((prev) => {
          const nextProfiles = { ...prev.teacherProfiles };
          let nextUser = profile;
          let nextActiveProfileId = prev.activeTeacherProfileId;
          if (profile.role === "teacher") {
            const key = String(profile.uid || profile.id);
            const existingProf =
              nextProfiles[key] ||
              Object.values(nextProfiles).find(
                (p) => p.ownerUid === profile.uid || p.email.toLowerCase() === profile.email.toLowerCase()
              );
            if (!existingProf) {
              nextProfiles[key] = createStarterTeacherProfile(profile);
              nextActiveProfileId = key;
            } else {
              nextActiveProfileId = existingProf.id;
              nextUser = {
                ...profile,
                name: existingProf.name || profile.name,
                photoUrl: existingProf.photoUrl ?? profile.photoUrl,
                department: existingProf.department || profile.department,
              };
            }
          }
          return {
            ...prev,
            currentUser: nextUser,
            selectedGroup: nextUser.group || prev.selectedGroup,
            teacherProfiles: nextProfiles,
            activeTeacherProfileId: nextActiveProfileId,
          };
        });
        await applyCloudSnapshot(fbUser.uid, profile.role);
      } catch (err) {
        console.error("Firebase auth profile sync warning:", err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, [applyCloudSnapshot]);

  // Apply theme & WCAG AAA classes to html/body
  useEffect(() => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    const body = document.body;

    html.lang = state.lang === "en" ? "en" : "uk";
    html.classList.toggle("dark", state.colorTheme === "dark");
    html.classList.remove("font-scale-125", "font-scale-150");
    if (state.fontScale === "125") html.classList.add("font-scale-125");
    if (state.fontScale === "150") html.classList.add("font-scale-150");

    const themeClasses: ColorTheme[] = ["default", "dark", "emerald", "sepia"];
    themeClasses.forEach((t) => body.classList.remove(`theme-${t}`));
    if (state.colorTheme !== "default" && state.colorTheme !== "dark") {
      body.classList.add(`theme-${state.colorTheme}`);
    }

    const visualMap: Record<VisualMode, string | null> = {
      normal: null,
      "ultra-contrast": "ultra-high-contrast",
      "light-contrast": "light-high-contrast",
      "yellow-contrast": "yellow-high-contrast",
      monochrome: "monochrome-mode",
      invert: "invert-mode",
    };
    Object.values(visualMap).forEach((c) => c && body.classList.remove(c));
    const activeVisualClass = visualMap[state.visualMode];
    if (activeVisualClass) body.classList.add(activeVisualClass);

    const cbClasses: ColorBlindMode[] = ["protanopia", "deuteranopia", "tritanopia"];
    cbClasses.forEach((c) => body.classList.remove(`${c}-filter`));
    if (state.colorBlindMode !== "none") {
      body.classList.add(`${state.colorBlindMode}-filter`);
    }

    body.classList.toggle("dyslexia-font", state.dyslexiaFont);
    body.classList.toggle("big-cursor", state.bigCursor);
    body.classList.toggle("reduced-motion", state.reducedMotion);
  }, [
    state.lang,
    state.colorTheme,
    state.fontScale,
    state.visualMode,
    state.colorBlindMode,
    state.dyslexiaFont,
    state.bigCursor,
    state.reducedMotion,
  ]);

  // Keyboard shortcuts (Ctrl+K, Alt+A, Alt+R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdPaletteOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setA11yModalOpen((v) => !v);
      } else if (e.altKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        setState((prev) => ({ ...prev, readingRuler: !prev.readingRuler }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const updateState = useCallback((updater: (prev: PortalState) => PortalState) => {
    setState((prev) => updater(prev));
  }, []);

  const setActiveTab = useCallback((tab: TabId) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  }, []);

  const loginAs = useCallback(
    (user: UserAccount) => {
      const nextTab: TabId =
        user.role === "teacher"
          ? "dashboard"
          : user.role === "parent"
            ? "parent-portal"
            : "my-grades";
      setState((prev) => {
        const nextProfiles = { ...prev.teacherProfiles };
        let resolvedUser = user;
        let nextActiveProfileId = prev.activeTeacherProfileId;
        if (user.role === "teacher") {
          const key = String(user.uid || user.id);
          const existingProf =
            nextProfiles[key] ||
            Object.values(nextProfiles).find(
              (p) =>
                (user.uid && p.ownerUid === user.uid) ||
                p.email.toLowerCase() === user.email.toLowerCase()
            );
          if (!existingProf) {
            nextProfiles[key] = createStarterTeacherProfile(user);
            nextActiveProfileId = key;
          } else {
            nextActiveProfileId = existingProf.id;
            resolvedUser = {
              ...user,
              name: existingProf.name || user.name,
              photoUrl: existingProf.photoUrl ?? user.photoUrl,
              department: existingProf.department || user.department,
            };
          }
        }
        return {
          ...prev,
          currentUser: resolvedUser,
          activeTab: nextTab,
          selectedGroup: resolvedUser.group || prev.selectedGroup,
          teacherProfiles: nextProfiles,
          activeTeacherProfileId: nextActiveProfileId,
        };
      });
      setAuthModalOpen(false);
      setRegisterModalOpen(false);
      showToast(`Вхід виконано: ${user.name}`, "success");
    },
    [showToast]
  );

  const quickLogin = useCallback(
    (role: "teacher" | "student" | "parent") => {
      loginAs(ACCOUNTS[role]);
    },
    [loginAs]
  );

  const signInWithGoogle = useCallback(
    async (preferredRole?: "teacher" | "student" | "parent") => {
      setCloudBusy(true);
      try {
        const res = await signInWithPopup(auth, googleProvider);
        const fbUser = res.user;
        const profile = await fetchOrCreateUserProfile(
          fbUser.uid,
          fbUser.email || "",
          fbUser.displayName || "Користувач ЛНУП",
          preferredRole,
          preferredRole === "student" ? { group: "K-31", book: "К-3105", studentId: 105 } : undefined
        );
        loginAs(profile);
        await applyCloudSnapshot(fbUser.uid, profile.role);
        showToast(`Хмарний вхід Google успішний: ${profile.name}`, "success");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Помилка авторизації Google";
        showToast(msg, "error");
      } finally {
        setCloudBusy(false);
      }
    },
    [applyCloudSnapshot, loginAs, showToast]
  );

  const syncCloudNow = useCallback(async () => {
    if (!auth.currentUser) {
      showToast("Для синхронізації увійдіть через Google", "info");
      return;
    }
    const role = stateRef.current.currentUser?.role;
    const resolvedRole = role === "teacher" || role === "parent" ? role : "student";
    await applyCloudSnapshot(auth.currentUser.uid, resolvedRole);
    showToast("Хмарні дані синхронізовано з Firebase", "success");
  }, [applyCloudSnapshot, showToast]);

  const seedCloudData = useCallback(async () => {
    if (!auth.currentUser) {
      showToast("Спочатку увійдіть через Google-акаунт викладача", "error");
      return;
    }
    setCloudBusy(true);
    try {
      const count = await seedInitialDataToCloud(stateRef.current);
      showToast(`Завантажено у Firebase записів: ${count}`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Помилка завантаження в хмару";
      showToast(msg, "error");
    } finally {
      setCloudBusy(false);
    }
  }, [showToast]);

  const updateCloudProfileDetails = useCallback(
    async (updates: { name?: string; group?: string; studentId?: number }) => {
      if (auth.currentUser) {
        await updateUserProfileCloud(auth.currentUser.uid, updates);
      }
      setState((prev) =>
        prev.currentUser
          ? {
              ...prev,
              currentUser: { ...prev.currentUser, ...updates },
              selectedGroup: updates.group || prev.selectedGroup,
            }
          : prev
      );
      showToast("Профіль оновлено", "success");
    },
    [showToast]
  );

  const logout = useCallback(() => {
    if (auth.currentUser) {
      void signOut(auth);
    }
    setState((prev) => ({
      ...prev,
      currentUser: null,
      activeTab: "materials",
    }));
    showToast("Ви перейшли в гостьовий режим", "info");
  }, [showToast]);

  const registerUser = useCallback(
    (user: UserAccount, groupKey?: string) => {
      setState((prev) => {
        const nextStudents = { ...prev.studentsData };
        if (user.role === "student" && groupKey) {
          const list = [...(nextStudents[groupKey] ?? [])];
          list.push({
            id: Number(user.id),
            name: user.name,
            book: user.book || `${groupKey}-${list.length + 1}`,
            scores: {},
          });
          nextStudents[groupKey] = list;
        }
        const nextProfiles = { ...prev.teacherProfiles };
        let nextActiveProfileId = prev.activeTeacherProfileId;
        if (user.role === "teacher") {
          const starter = createStarterTeacherProfile(user);
          nextProfiles[starter.id] = starter;
          nextActiveProfileId = starter.id;
        }
        return {
          ...prev,
          registeredUsers: [...prev.registeredUsers, user],
          studentsData: nextStudents,
          teacherProfiles: nextProfiles,
          activeTeacherProfileId: nextActiveProfileId,
          currentUser: user,
          activeTab:
            user.role === "teacher"
              ? "dashboard"
              : user.role === "parent"
                ? "parent-portal"
                : "my-grades",
        };
      });
      setRegisterModalOpen(false);
      showToast("Реєстрацію завершено!", "success");
    },
    [showToast]
  );

  const updateStudentScore = useCallback(
    (groupKey: string, studentId: number, topicId: string, val: GradeValue) => {
      const existing = (stateRef.current.studentsData[groupKey] ?? []).find(
        (st) => st.id === studentId
      );
      const updatedStudent = existing
        ? { ...existing, scores: { ...existing.scores, [topicId]: val } }
        : null;
      setState((prev) => {
        const list = (prev.studentsData[groupKey] ?? []).map((st) =>
          st.id === studentId ? { ...st, scores: { ...st.scores, [topicId]: val } } : st
        );
        return {
          ...prev,
          studentsData: { ...prev.studentsData, [groupKey]: list },
        };
      });
      if (auth.currentUser && updatedStudent && stateRef.current.currentUser?.role === "teacher") {
        void saveStudentScoresCloud(groupKey, updatedStudent).catch((err) =>
          console.error("Cloud score save failed:", err)
        );
      }
      showToast("Оцінку збережено в журналі", "success");
    },
    [showToast]
  );

  const batchGradeGroup = useCallback(
    (groupKey: string, topicId: string, val: GradeValue) => {
      const updatedList = (stateRef.current.studentsData[groupKey] ?? []).map((st) => ({
        ...st,
        scores: { ...st.scores, [topicId]: val },
      }));
      setState((prev) => {
        const list = (prev.studentsData[groupKey] ?? []).map((st) => ({
          ...st,
          scores: { ...st.scores, [topicId]: val },
        }));
        return {
          ...prev,
          studentsData: { ...prev.studentsData, [groupKey]: list },
        };
      });
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveBatchStudentScoresCloud(groupKey, updatedList).catch((err) =>
          console.error("Cloud batch grade failed:", err)
        );
      }
      showToast("Масове оцінювання застосовано!", "success");
    },
    [showToast]
  );

  const addTopic = useCallback(
    (payload: {
      title: string;
      type: MaterialType;
      date: string;
      desc?: string;
      url?: string;
      subject?: string;
      deadline?: string;
      addToJournal?: boolean;
    }) => {
      const id = `top_${Date.now()}`;
      const newTopic = {
        id,
        title: payload.title,
        type: payload.type,
        date: payload.date,
        desc: payload.desc,
        url: payload.url,
        subject: payload.subject || "WEB-технології та WEB-дизайн",
        deadline: payload.deadline,
        journalId: payload.addToJournal !== false ? stateRef.current.activeJournalId : undefined,
      };
      setState((prev) => ({
        ...prev,
        topics: [...prev.topics, newTopic],
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveTopicCloud(newTopic).catch((err) => console.error("Cloud topic save failed:", err));
      }
      showToast("Матеріал / тему додано", "success");
    },
    [showToast]
  );

  const deleteTopic = useCallback(
    (topicId: string) => {
      setState((prev) => ({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== topicId),
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void deleteTopicCloud(topicId).catch((err) => console.error("Cloud topic delete failed:", err));
      }
      showToast("Тему вилучено", "info");
    },
    [showToast]
  );

  const addGroup = useCallback(
    (code: string, desc: string, studentNames: string[]) => {
      const cleanCode = code.trim();
      if (!cleanCode) return false;
      if (stateRef.current.groups.some((g) => g.code.toLowerCase() === cleanCode.toLowerCase())) {
        showToast("Група з таким кодом уже існує", "error");
        return false;
      }
      const now = Date.now();
      const key = `G-${now}`;
      const newGroup = {
        key,
        code: cleanCode,
        name: desc ? `${cleanCode} (${desc})` : cleanCode,
      };
      const newStudents: StudentRecord[] = studentNames.map((name, i) => ({
        id: now + i + 1,
        name,
        book: `${cleanCode.replace(/\s+/g, "")}${String(i + 1).padStart(2, "0")}`,
        scores: {},
      }));
      const jId = `j-${now}`;
      const newJournal = {
        id: jId,
        subject: "WEB-технології та WEB-дизайн",
        group: key,
      };
      setState((prev) => ({
        ...prev,
        groups: [...prev.groups, newGroup],
        studentsData: { ...prev.studentsData, [key]: newStudents },
        journals: [...prev.journals, newJournal],
        selectedGroup: key,
        activeJournalId: jId,
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveGroupCloud(newGroup).catch((err) => console.error("Cloud group save failed:", err));
        void saveJournalCloud(newJournal).catch((err) =>
          console.error("Cloud journal save failed:", err)
        );
        if (newStudents.length > 0) {
          void saveBatchStudentScoresCloud(key, newStudents).catch((err) =>
            console.error("Cloud students save failed:", err)
          );
        }
      }
      showToast(`Групу ${cleanCode} створено`, "success");
      return true;
    },
    [showToast]
  );

  const addStudents = useCallback(
    (groupKey: string, studentNames: string[]) => {
      const g = stateRef.current.groups.find((x) => x.key === groupKey);
      const list = [...(stateRef.current.studentsData[groupKey] ?? [])];
      const addedRecords: StudentRecord[] = [];
      for (const rawName of studentNames) {
        const name = rawName.trim().replace(/\s+/g, " ");
        if (!name || list.some((s) => s.name.toLowerCase() === name.toLowerCase())) continue;
        const prefix = (g?.code || groupKey).replace(/\s+/g, "");
        const book = `${prefix}${String(list.length + 1).padStart(2, "0")}`;
        const rec: StudentRecord = {
          id: Date.now() + addedRecords.length + Math.floor(Math.random() * 100),
          name,
          book,
          scores: {},
        };
        list.push(rec);
        addedRecords.push(rec);
      }
      if (addedRecords.length > 0) {
        setState((prev) => ({
          ...prev,
          studentsData: {
            ...prev.studentsData,
            [groupKey]: [...(prev.studentsData[groupKey] ?? []), ...addedRecords],
          },
        }));
        if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
          void saveBatchStudentScoresCloud(groupKey, addedRecords).catch((err) =>
            console.error("Cloud add students failed:", err)
          );
        }
      }
      showToast(
        addedRecords.length > 0
          ? `Додано студентів: ${addedRecords.length}`
          : "Нових студентів не додано",
        "info"
      );
      return addedRecords.length;
    },
    [showToast]
  );

  const addJournal = useCallback(
    (subject: string, groupKey: string) => {
      const cleanSubj = subject.trim();
      if (!cleanSubj) return false;
      if (
        stateRef.current.journals.some(
          (j) => j.group === groupKey && j.subject.toLowerCase() === cleanSubj.toLowerCase()
        )
      ) {
        showToast("Такий журнал для цієї групи вже існує", "error");
        return false;
      }
      const id = `j-${Date.now()}`;
      const newJournal = { id, subject: cleanSubj, group: groupKey };
      setState((prev) => ({
        ...prev,
        journals: [...prev.journals, newJournal],
        selectedGroup: groupKey,
        activeJournalId: id,
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveJournalCloud(newJournal).catch((err) =>
          console.error("Cloud journal save failed:", err)
        );
      }
      showToast(`Журнал «${cleanSubj}» створено`, "success");
      return true;
    },
    [showToast]
  );

  const cycleAttendance = useCallback((sessionId: string, studentId: number) => {
    const order: AttendanceCode[] = ["П", "ПП", "Н"];
    setState((prev) => ({
      ...prev,
      attendanceSessions: prev.attendanceSessions.map((sess) => {
        if (sess.id !== sessionId) return sess;
        const current = sess.records[studentId] || "П";
        const next = order[(order.indexOf(current) + 1) % order.length];
        return {
          ...sess,
          records: { ...sess.records, [studentId]: next },
        };
      }),
    }));
  }, []);

  const addAttendanceSession = useCallback(
    (groupKey: string, label: string, date: string) => {
      setState((prev) => {
        const students = prev.studentsData[groupKey] ?? [];
        const records: Record<number, AttendanceCode> = {};
        students.forEach((s) => {
          records[s.id] = "П";
        });
        return {
          ...prev,
          attendanceSessions: [
            ...prev.attendanceSessions,
            {
              id: `att-${Date.now()}`,
              group: groupKey,
              label,
              date,
              records,
            },
          ],
        };
      });
      showToast("Додано нове заняття до матриці відвідуваності", "success");
    },
    [showToast]
  );

  const reviewSubmission = useCallback(
    (
      subId: string,
      status: "approved" | "revision",
      score: number | null,
      feedback: string,
      targetTopicId?: string
    ) => {
      const subSnapshot = stateRef.current.submissions.find((s) => s.id === subId);
      const topicIdToSaveSnapshot = targetTopicId || subSnapshot?.topicId;
      const updatedStudentsCloud: Array<{ groupKey: string; student: StudentRecord }> = [];
      if (subSnapshot && topicIdToSaveSnapshot && score !== null) {
        for (const [gKey, list] of Object.entries(stateRef.current.studentsData)) {
          const found = list.find((st) => st.id === subSnapshot.studentId);
          if (found) {
            updatedStudentsCloud.push({
              groupKey: gKey,
              student: {
                ...found,
                scores: { ...found.scores, [topicIdToSaveSnapshot]: score },
              },
            });
          }
        }
      }

      setState((prev) => {
        const sub = prev.submissions.find((s) => s.id === subId);
        const nextSubs = prev.submissions.map((s) =>
          s.id === subId
            ? {
                ...s,
                status,
                score,
                feedback,
                topicId: targetTopicId ?? s.topicId,
              }
            : s
        );

        let nextStudents = prev.studentsData;
        const topicIdToSave = targetTopicId || sub?.topicId;

        if (sub && topicIdToSave && score !== null) {
          nextStudents = { ...prev.studentsData };
          for (const gKey of Object.keys(nextStudents)) {
            nextStudents[gKey] = nextStudents[gKey].map((st) =>
              st.id === sub.studentId
                ? { ...st, scores: { ...st.scores, [topicIdToSave]: score } }
                : st
            );
          }
        }

        const notif = sub
          ? [
              {
                id: `n-${Date.now()}`,
                title: status === "approved" ? "Роботу перевірено та зараховано" : "Роботу повернуто на доопрацювання",
                text: `${sub.studentName}: ${sub.topicTitle}${score !== null ? ` — ${score} балів` : ""}`,
                date: "Щойно",
                read: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications;

        return {
          ...prev,
          submissions: nextSubs,
          studentsData: nextStudents,
          notifications: notif,
        };
      });
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void reviewSubmissionCloud(subId, status, score, feedback, targetTopicId).catch((err) =>
          console.error("Cloud submission review failed:", err)
        );
        updatedStudentsCloud.forEach(({ groupKey, student }) => {
          void saveStudentScoresCloud(groupKey, student).catch((err) =>
            console.error("Cloud student score sync failed:", err)
          );
        });
      }
      showToast("Рецензію збережено, оцінку синхронізовано з журналом", "success");
    },
    [showToast]
  );

  const batchReviewSubmissions = useCallback(
    (
      subIds: string[],
      status: "approved" | "revision",
      score: number | null,
      feedback: string,
      targetTopicId?: string
    ) => {
      if (subIds.length === 0) return;
      const targetIdSet = new Set(subIds);
      const curState = stateRef.current;
      const matchedSubs = curState.submissions.filter((s) => targetIdSet.has(s.id));
      if (matchedSubs.length === 0) return;

      const updatedStudentsCloud = new Map<string, { groupKey: string; student: StudentRecord }>();
      if (score !== null) {
        matchedSubs.forEach((sub) => {
          const topicIdToSave = targetTopicId || sub.topicId;
          if (!topicIdToSave) return;
          for (const [gKey, list] of Object.entries(curState.studentsData)) {
            const found = list.find((st) => st.id === sub.studentId);
            if (found) {
              const mapKey = `${gKey}_${found.id}`;
              const existingEntry = updatedStudentsCloud.get(mapKey);
              const baseStudent = existingEntry?.student ?? found;
              updatedStudentsCloud.set(mapKey, {
                groupKey: gKey,
                student: {
                  ...baseStudent,
                  scores: { ...baseStudent.scores, [topicIdToSave]: score },
                },
              });
            }
          }
        });
      }

      setState((prev) => {
        const nextSubs = prev.submissions.map((s) =>
          targetIdSet.has(s.id)
            ? {
                ...s,
                status,
                score,
                feedback: feedback || s.feedback,
                topicId: targetTopicId ?? s.topicId,
              }
            : s
        );

        const nextStudents = { ...prev.studentsData };
        if (score !== null) {
          for (const sub of matchedSubs) {
            const topicIdToSave = targetTopicId || sub.topicId;
            if (!topicIdToSave) continue;
            for (const gKey of Object.keys(nextStudents)) {
              nextStudents[gKey] = nextStudents[gKey].map((st) =>
                st.id === sub.studentId
                  ? { ...st, scores: { ...st.scores, [topicIdToSave]: score } }
                  : st
              );
            }
          }
        }

        const notif = {
          id: `n-${Date.now()}`,
          title:
            status === "approved"
              ? `Миттєво оцінено робіт: ${matchedSubs.length}`
              : `Повернуто на доопрацювання: ${matchedSubs.length}`,
          text:
            score !== null
              ? `Оцінку ${score} б. синхронізовано з журналом.`
              : "Коментарі викладача надіслано студентам.",
          date: "Щойно",
          read: false,
        };

        return {
          ...prev,
          submissions: nextSubs,
          studentsData: nextStudents,
          notifications: [notif, ...prev.notifications],
        };
      });

      if (auth.currentUser && curState.currentUser?.role === "teacher") {
        matchedSubs.forEach((sub) => {
          void reviewSubmissionCloud(
            sub.id,
            status,
            score,
            feedback || sub.feedback,
            targetTopicId || sub.topicId || undefined
          ).catch((err) => console.error("Cloud batch submission review failed:", err));
        });
        updatedStudentsCloud.forEach(({ groupKey, student }) => {
          void saveStudentScoresCloud(groupKey, student).catch((err) =>
            console.error("Cloud batch student score sync failed:", err)
          );
        });
      }

      const isEn = curState.lang === "en";
      showToast(
        isEn
          ? `Instantly graded ${matchedSubs.length} submission(s) and synced to gradebook`
          : `Миттєво оцінено робіт: ${matchedSubs.length} (синхронізовано з журналом)`,
        "success"
      );
    },
    [showToast]
  );

  const openReportForTarget = useCallback(
    (preset: {
      kind?: "group" | "student" | "parent" | "submissions";
      studentId?: number;
      submissionId?: string;
    }) => {
      setReportPreset(preset);
      setActiveTab("reports");
    },
    [setActiveTab]
  );

  const submitSandboxWork = useCallback(
    (title: string, code: { html: string; css: string; js: string }, topicId?: string) => {
      const user = stateRef.current.currentUser;
      if (!user) return;
      const date = new Date().toISOString().slice(0, 10);
      const studentId = typeof user.id === "number" ? user.id : 105;
      const resolvedTopicId =
        topicId || stateRef.current.topics[1]?.id || stateRef.current.topics[0]?.id || "top_2";
      const newSub = {
        id: `sub-${Date.now()}`,
        kind: "sandbox" as const,
        studentId,
        studentName: user.name,
        topicId: resolvedTopicId,
        topicTitle: title || "Практична робота зі Sandbox",
        url: null,
        date,
        status: "pending" as const,
        score: null,
        feedback: "",
        code,
      };
      setState((prev) => ({
        ...prev,
        submissions: [newSub, ...prev.submissions],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "Нова робота зі Sandbox",
            text: `${user.name} надіслав(ла) «${newSub.topicTitle}» на перевірку.`,
            date: "Щойно",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      if (auth.currentUser) {
        void saveSubmissionCloud(newSub).catch((err) => console.error("Cloud submission failed:", err));
      }
      showToast("Роботу зі Sandbox надіслано викладачу!", "success");
    },
    [showToast]
  );

  const submitLinkWork = useCallback(
    (title: string, url: string, topicId?: string) => {
      const user = stateRef.current.currentUser;
      if (!user) return;
      const date = new Date().toISOString().slice(0, 10);
      const studentId = typeof user.id === "number" ? user.id : 105;
      const resolvedTopicId =
        topicId || stateRef.current.topics[1]?.id || stateRef.current.topics[0]?.id || "top_2";
      const newSub = {
        id: `sub-${Date.now()}`,
        kind: "github" as const,
        studentId,
        studentName: user.name,
        topicId: resolvedTopicId,
        topicTitle: title || "Практична робота (GitHub)",
        url: url.trim(),
        date,
        status: "pending" as const,
        score: null,
        feedback: "",
      };
      setState((prev) => ({
        ...prev,
        submissions: [newSub, ...prev.submissions],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "Надіслано практичну роботу",
            text: `${user.name} прикріпив(ла) посилання для «${newSub.topicTitle}».`,
            date: "Щойно",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      if (auth.currentUser) {
        void saveSubmissionCloud(newSub).catch((err) => console.error("Cloud submission failed:", err));
      }
      showToast("Посилання на роботу надіслано викладачу!", "success");
    },
    [showToast]
  );

  const createTest = useCallback(
    (test: TestItem) => {
      setState((prev) => ({
        ...prev,
        tests: [test, ...prev.tests],
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveTestCloud(test).catch((err) => console.error("Cloud test save failed:", err));
      }
      showToast(`Тест «${test.title}» створено`, "success");
    },
    [showToast]
  );

  const assignTestToGroup = useCallback(
    (testId: string, groupKey: string, deadline: string) => {
      const test = stateRef.current.tests.find((t) => t.id === testId);
      const newAssign: TestAssignment = {
        id: `a-${Date.now()}`,
        testId,
        targetType: "group",
        targetVal: groupKey,
        deadline,
        doneCount: 0,
        avgScore: 0,
        completedBy: {},
      };
      setState((prev) => ({
        ...prev,
        assignments: [newAssign, ...prev.assignments],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "Призначено новий тест",
            text: `${test?.title ?? "Онлайн-тест"} для групи ${groupKey} (до ${deadline})`,
            date: "Щойно",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void saveAssignmentCloud(newAssign, test).catch((err) =>
          console.error("Cloud assign test failed:", err)
        );
      }
      showToast(`Тест призначено групі ${groupKey}`, "success");
    },
    [showToast]
  );

  const deleteTest = useCallback(
    (testId: string) => {
      const assignmentIds = stateRef.current.assignments
        .filter((a) => a.testId === testId)
        .map((a) => a.id);
      setState((prev) => ({
        ...prev,
        tests: prev.tests.filter((t) => t.id !== testId),
        assignments: prev.assignments.filter((a) => a.testId !== testId),
      }));
      if (auth.currentUser && stateRef.current.currentUser?.role === "teacher") {
        void deleteTestCloud(testId, assignmentIds).catch((err) =>
          console.error("Cloud delete test failed:", err)
        );
      }
      showToast("Тест видалено", "info");
    },
    [showToast]
  );

  const submitTestAttempt = useCallback(
    (assignmentId: string, scorePct: number) => {
      const curUser = stateRef.current.currentUser;
      const studentId =
        curUser && typeof curUser.id === "number" ? curUser.id : 105;
      const completedAt = new Date().toISOString().slice(0, 10);

      setState((prev) => {
        const nextAssignments = prev.assignments.map((a) => {
          if (a.id !== assignmentId) return a;
          const nextCompleted = {
            ...(a.completedBy ?? {}),
            [studentId]: { score: scorePct, completedAt },
          };
          const scores = Object.values(nextCompleted).map((x) => x.score);
          const avg = Math.round(scores.reduce((acc, v) => acc + v, 0) / scores.length);
          return {
            ...a,
            doneCount: Object.keys(nextCompleted).length,
            avgScore: avg || scorePct,
            completedBy: nextCompleted,
          };
        });

        return {
          ...prev,
          assignments: nextAssignments,
          notifications: [
            {
              id: `n-${Date.now()}`,
              title: "Тест завершено",
              text: `Ваш результат: ${scorePct} балів.`,
              date: "Щойно",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
      if (auth.currentUser) {
        void saveTestAttemptCloud(assignmentId, studentId, scorePct, completedAt).catch((err) =>
          console.error("Cloud test attempt save failed:", err)
        );
      }
      showToast(`Тест завершено! Результат: ${scorePct} балів`, "success");
    },
    [showToast]
  );

  const toggleChecklistItem = useCallback((itemId: string) => {
    setState((prev) => {
      const exists = prev.completedChecklistIds.includes(itemId);
      return {
        ...prev,
        completedChecklistIds: exists
          ? prev.completedChecklistIds.filter((x) => x !== itemId)
          : [...prev.completedChecklistIds, itemId],
      };
    });
  }, []);

  const addCalendarEvent = useCallback(
    (ev: Omit<CalendarEventItem, "id">) => {
      const id = `ev-${Date.now()}`;
      const newEv: CalendarEventItem = { ...ev, id };
      setState((prev) => ({
        ...prev,
        calendarEvents: [...prev.calendarEvents, newEv],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "Нова подія в календарі",
            text: `${ev.title} (${ev.date}${ev.time ? ` о ${ev.time}` : ""})`,
            date: "Щойно",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      if (auth.currentUser) {
        void saveCalendarEventCloud(newEv).catch((err) =>
          console.error("Cloud calendar save failed:", err)
        );
      }
      showToast("Подію додано в академічний календар", "success");
    },
    [showToast]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
      }));
      if (auth.currentUser) {
        void deleteCalendarEventCloud(id).catch((err) =>
          console.error("Cloud calendar delete failed:", err)
        );
      }
      showToast("Подію видалено з календаря", "info");
    },
    [showToast]
  );

  const sendConsultationRequest = useCallback(
    (date: string, format: string, topic: string) => {
      const sender = stateRef.current.currentUser ? stateRef.current.currentUser.name : "Гість";
      const groupLabel = stateRef.current.currentUser?.group
        ? stateRef.current.groups.find((g) => g.key === stateRef.current.currentUser?.group)?.code ??
          stateRef.current.currentUser.group
        : "Усі";
      const newEv: CalendarEventItem = {
        id: `ev-cons-${Date.now()}`,
        title: `Консультація: ${topic}`,
        date,
        time: "14:30",
        type: "consultation",
        group: groupLabel,
        subject: "Індивідуальна консультація",
        location: format,
        description: `Запис від: ${sender}`,
        author: sender,
      };
      const newMsg = {
        id: `pm-${Date.now()}`,
        sender,
        text: `Запит на консультацію (${date}, ${format}): ${topic}`,
        date,
      };
      setState((prev) => ({
        ...prev,
        calendarEvents: [...prev.calendarEvents, newEv],
        parentMessages: [newMsg, ...prev.parentMessages],
        notifications: [
          {
            id: `n-${Date.now()}`,
            title: "Запит на консультацію",
            text: `${sender} — ${date} (${format})`,
            date: "Щойно",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      if (auth.currentUser) {
        void saveCalendarEventCloud(newEv).catch((err) => console.error(err));
        void saveParentMessageCloud(newMsg).catch((err) => console.error(err));
      }
      setConsultModalOpen(false);
      showToast("Запит на консультацію надіслано та додано в календар", "success");
    },
    [showToast]
  );

  const sendParentMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return false;
      const sender = stateRef.current.currentUser?.name || "Батьки студента";
      const newMsg = {
        id: `pm-${Date.now()}`,
        sender,
        text: trimmed,
        date: new Date().toLocaleDateString("uk-UA"),
      };
      setState((prev) => ({
        ...prev,
        parentMessages: [newMsg, ...prev.parentMessages],
      }));
      if (auth.currentUser) {
        void saveParentMessageCloud(newMsg).catch((err) =>
          console.error("Cloud parent message save failed:", err)
        );
      }
      showToast("Повідомлення надіслано викладачу", "success");
      return true;
    },
    [showToast]
  );

  const selectTeacherProfile = useCallback((profileId: string) => {
    setState((prev) => ({ ...prev, activeTeacherProfileId: profileId }));
  }, []);

  const saveTeacherProfile = useCallback(
    async (profile: TeacherProfile) => {
      const cleanName = profile.name.trim().replace(/\s+/g, " ");
      const parts = cleanName.split(" ");
      const nextAvatar =
        ((parts[0]?.[0] || "В") + (parts[1]?.[0] || "П")).toUpperCase().slice(0, 4) || "ВП";

      const normalized: TeacherProfile = {
        ...profile,
        name: cleanName || "Викладач ЛНУП",
        position: profile.position.trim() || "Викладач фахових дисциплін",
        email: profile.email.trim(),
        department: profile.department.trim(),
        location: profile.location.trim(),
        bio: profile.bio.trim(),
        education: profile.education.trim(),
        disciplines: profile.disciplines.map((d) => d.trim()).filter(Boolean).slice(0, 15),
        consultationHours: profile.consultationHours.trim(),
        updatedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const nextProfiles = {
          ...prev.teacherProfiles,
          [normalized.id]: normalized,
        };
        const cur = prev.currentUser;
        const isCurrentTeacher =
          cur?.role === "teacher" &&
          (String(cur.id) === normalized.id ||
            (cur.uid && (cur.uid === normalized.id || cur.uid === normalized.ownerUid)) ||
            cur.email.toLowerCase() === normalized.email.toLowerCase());

        const nextCurrentUser =
          isCurrentTeacher && cur
            ? {
                ...cur,
                name: normalized.name,
                email: normalized.email || cur.email,
                avatar: nextAvatar,
                photoUrl: normalized.photoUrl,
                department: normalized.department,
              }
            : cur;

        const nextRegisteredUsers = prev.registeredUsers.map((u) =>
          u.role === "teacher" &&
          (String(u.id) === normalized.id || (u.uid && u.uid === normalized.ownerUid))
            ? {
                ...u,
                name: normalized.name,
                email: normalized.email || u.email,
                avatar: nextAvatar,
                photoUrl: normalized.photoUrl,
                department: normalized.department,
              }
            : u
        );

        return {
          ...prev,
          teacherProfiles: nextProfiles,
          activeTeacherProfileId: normalized.id,
          currentUser: nextCurrentUser,
          registeredUsers: nextRegisteredUsers,
        };
      });

      if (auth.currentUser) {
        try {
          await saveTeacherProfileCloud({
            ...normalized,
            ownerUid: normalized.ownerUid || auth.currentUser.uid,
          });
          if (stateRef.current.currentUser?.role === "teacher") {
            await updateUserProfileCloud(auth.currentUser.uid, { name: normalized.name });
          }
        } catch (err) {
          console.error("Cloud teacher profile save failed:", err);
          showToast("Збережено локально; хмарне збереження потребує прав викладача", "info");
          return;
        }
      }
      showToast("Профіль та фото викладача збережено", "success");
    },
    [showToast]
  );

  // Multi-turn AI Tutor Engine with Live Course Context
  const createNewTutorSession = useCallback(
    (opts?: { discipline?: string; mode?: TutorMode; title?: string }) => {
      const role = stateRef.current.currentUser?.role ?? "guest";
      const defaultMode: TutorMode =
        opts?.mode ??
        (role === "teacher" ? "teacher_method" : role === "parent" ? "parent_guide" : "student_tutor");
      const sess: TutorSessionItem = {
        id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title: opts?.title || "Новий діалог із ШІ-тьютором",
        discipline: opts?.discipline || "WEB-технології та WEB-дизайн",
        mode: defaultMode,
        updatedAt: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
        messages: [],
      };
      tutorSessionsRef.current = [sess, ...tutorSessionsRef.current.slice(0, 14)];
      activeTutorSessionIdRef.current = sess.id;
      setTutorSessions((prev) => [sess, ...prev.slice(0, 14)]);
      setActiveTutorSessionId(sess.id);
      return sess;
    },
    []
  );

  const deleteTutorSession = useCallback(
    (id: string) => {
      setTutorSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== id);
        if (filtered.length === 0) {
          const fallback = createDefaultTutorSession(stateRef.current.currentUser?.role ?? "student");
          activeTutorSessionIdRef.current = fallback.id;
          setActiveTutorSessionId(fallback.id);
          return [fallback];
        }
        if (activeTutorSessionIdRef.current === id) {
          activeTutorSessionIdRef.current = filtered[0].id;
          setActiveTutorSessionId(filtered[0].id);
        }
        return filtered;
      });
      if (auth.currentUser) {
        void deleteTutorSessionCloud(id).catch((err) => console.error("Cloud tutor delete:", err));
      }
    },
    []
  );

  const buildCourseContext = useCallback(
    (discipline: string, mode: TutorMode, codeSnippet?: string): CourseContextPayload => {
      const cur = stateRef.current;
      const role = cur.currentUser?.role ?? "guest";
      const groupKey = cur.currentUser?.group || cur.selectedGroup || "K-31";
      const groupCode = cur.groups.find((g) => g.key === groupKey)?.code ?? groupKey;

      let studentAvg: number | undefined;
      if (role === "student" || role === "parent") {
        const sid =
          role === "student" && typeof cur.currentUser?.id === "number"
            ? cur.currentUser.id
            : cur.currentUser?.studentId ?? 105;
        const st = Object.values(cur.studentsData)
          .flat()
          .find((s) => s.id === sid);
        if (st) studentAvg = computeStudentAverage(st).avg;
      }

      const recentTopics = cur.topics
        .filter((t) => !t.subject || t.subject === discipline)
        .slice(0, 5)
        .map((t) => `${t.title}${t.deadline ? ` (дедлайн ${t.deadline})` : ""}`);

      const upcomingEvents = cur.calendarEvents
        .slice(0, 4)
        .map((ev) => `${ev.date}: ${ev.title}`);

      return {
        role,
        lang: cur.lang,
        userName: cur.currentUser?.name || (cur.lang === "en" ? "College Guest" : "Гість коледжу"),
        groupCode,
        discipline,
        mode,
        activeTab: cur.activeTab,
        studentAvg,
        recentTopics,
        upcomingEvents,
        codeSnippet: codeSnippet ?? (tutorCodeContextRef.current || undefined),
      };
    },
    []
  );

  const sendTutorMessage = useCallback(
    async (
      text: string,
      opts?: {
        sessionId?: string;
        overrideSession?: TutorSessionItem;
        discipline?: string;
        mode?: TutorMode;
        useGrounding?: boolean;
        tone?: string;
        codeSnippet?: string;
        image?: TutorImageAttachment;
      }
    ): Promise<TutorMessageItem | null> => {
      const image = opts?.image;
      const trimmed =
        text.trim() ||
        (image ? "Проаналізуй це зображення: поясни помилку або умову завдання." : "");
      if (!trimmed && !image) return null;

      let targetSession =
        opts?.overrideSession ||
        tutorSessionsRef.current.find(
          (s) => s.id === (opts?.sessionId || activeTutorSessionIdRef.current)
        ) ||
        tutorSessionsRef.current[0];
      if (!targetSession) {
        targetSession = createNewTutorSession({
          discipline: opts?.discipline,
          mode: opts?.mode,
        });
      }

      const discipline = opts?.discipline || targetSession.discipline;
      const mode = opts?.mode || targetSession.mode;
      const userMsg: TutorMessageItem = {
        id: `tm_u_${Date.now()}`,
        role: "user",
        text: trimmed,
        createdAt: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
        attachmentPreview: image?.previewUrl,
        attachmentName: image?.fileName,
      };

      const nextTitle =
        targetSession.messages.length === 0
          ? trimmed.slice(0, 54) + (trimmed.length > 54 ? "…" : "")
          : targetSession.title;

      setTutorSessions((prev) =>
        prev.map((s) =>
          s.id === targetSession!.id
            ? {
                ...s,
                title: nextTitle,
                discipline,
                mode,
                updatedAt: userMsg.createdAt,
                messages: [...s.messages, userMsg],
              }
            : s
        )
      );

      setTutorSending(true);
      try {
        const cleanHistory = targetSession.messages
          .filter((m) => !m.id.startsWith("tm_err_") && m.text.trim().length > 0)
          .map((m) => ({ role: m.role, text: m.text }));

        const context = buildCourseContext(discipline, mode, opts?.codeSnippet);
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: cleanHistory,
            context,
            useGrounding: Boolean(opts?.useGrounding),
            tone: opts?.tone || "pedagogical",
            image: image
              ? {
                  mimeType: image.mimeType,
                  data: image.data,
                  fileName: image.fileName,
                }
              : undefined,
          }),
        });
        const data = await parseJsonResponse<{
          text?: string;
          sources?: Array<{ uri: string; title: string }>;
          error?: string;
        }>(res, "Не вдалося отримати відповідь від ШІ-тьютора");

        const replyText = String(data.text || "").trim();
        if (!replyText) {
          throw new Error("ШІ-тьютор повернув порожню відповідь. Спробуйте переформулювати запит.");
        }

        const modelMsg: TutorMessageItem = {
          id: `tm_m_${Date.now()}`,
          role: "model",
          text: replyText,
          createdAt: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
          sources: Array.isArray(data.sources) ? data.sources : [],
        };

        setTutorSessions((prev) =>
          prev.map((s) =>
            s.id === targetSession!.id
              ? {
                  ...s,
                  title: nextTitle,
                  discipline,
                  mode,
                  updatedAt: modelMsg.createdAt,
                  messages: [...s.messages, modelMsg],
                }
              : s
          )
        );

        if (auth.currentUser) {
          const userMsgForCloud: TutorMessageItem = {
            id: userMsg.id,
            role: "user",
            createdAt: userMsg.createdAt,
            text: image
              ? `[Додано зображення: ${image.fileName || "скріншот"}]\n${userMsg.text}`
              : userMsg.text,
          };
          void saveTutorTurnCloud(
            { ...targetSession, title: nextTitle, discipline, mode },
            userMsgForCloud,
            modelMsg
          ).catch((err) => console.error("Cloud tutor turn save failed:", err));
        }
        return modelMsg;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Помилка з’єднання з ШІ-тьютором";
        showToast(msg, "error");
        const errReply: TutorMessageItem = {
          id: `tm_err_${Date.now()}`,
          role: "model",
          text: msg,
          createdAt: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
        };
        setTutorSessions((prev) =>
          prev.map((s) =>
            s.id === targetSession!.id ? { ...s, messages: [...s.messages, errReply] } : s
          )
        );
        return null;
      } finally {
        setTutorSending(false);
      }
    },
    [buildCourseContext, createNewTutorSession, showToast]
  );

  const openTutorWithPrompt = useCallback(
    (opts: OpenTutorOptions) => {
      const role = stateRef.current.currentUser?.role ?? "guest";
      const mode: TutorMode =
        opts.mode ??
        (role === "teacher" ? "teacher_method" : role === "parent" ? "parent_guide" : "student_tutor");
      const disc = opts.discipline || "WEB-технології та WEB-дизайн";
      const sess = createNewTutorSession({
        discipline: disc,
        mode,
        title: opts.initialPrompt ? opts.initialPrompt.slice(0, 48) : `Консультація · ${disc}`,
      });
      if (opts.codeSnippet !== undefined) {
        tutorCodeContextRef.current = opts.codeSnippet;
        setTutorCodeContext(opts.codeSnippet);
      }
      if (opts.initialPrompt) setTutorDraftPrompt(opts.initialPrompt);
      if (opts.openDrawer !== false) {
        setTutorDrawerOpen(true);
      } else {
        setActiveTab("ai-assistant");
      }
      if (opts.initialPrompt && sess) {
        void sendTutorMessage(opts.initialPrompt, {
          sessionId: sess.id,
          overrideSession: sess,
          discipline: disc,
          mode,
          codeSnippet: opts.codeSnippet,
        });
        setTutorDraftPrompt("");
      }
    },
    [createNewTutorSession, sendTutorMessage, setActiveTab]
  );

  const exportBackupJson = useCallback(() => {
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement("a");
    a.href = dataStr;
    a.download = `stryi_portal_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast("Резервну копію JSON завантажено", "success");
  }, [state, showToast]);

  const importBackupJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(String(ev.target?.result || "{}"));
          if (imported && typeof imported === "object") {
            setState((prev) => ({ ...prev, ...imported }));
            showToast("Дані успішно відновлено з JSON", "success");
          }
        } catch {
          showToast("Некоректний формат JSON файлу", "error");
        }
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    showToast("Усі дані скинуто до початкового стану", "info");
  }, [showToast]);

  // Discover & rank browser Web Speech voices (prioritizing natural Ukrainian voices)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const refresh = () => {
      setAvailableVoices(listRankedSpeechVoices(stateRef.current.lang));
    };
    refresh();
    window.speechSynthesis.addEventListener?.("voiceschanged", refresh);
    // Chrome/Edge sometimes populate voices shortly after initial mount
    const t = window.setTimeout(refresh, 400);
    return () => {
      window.clearTimeout(t);
      window.speechSynthesis.removeEventListener?.("voiceschanged", refresh);
    };
  }, [state.lang]);

  const splitSpeechChunks = useCallback((text: string, maxLen = 750): string[] => {
    const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
    const chunks: string[] = [];
    let current = "";
    for (const sentence of sentences) {
      const s = sentence.trim();
      if (!s) continue;
      if ((current + " " + s).trim().length > maxLen && current) {
        chunks.push(current.trim());
        current = s;
      } else {
        current = current ? `${current} ${s}` : s;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  }, []);

  const stopSpeech = useCallback(() => {
    speechSessionIdRef.current += 1;
    ttsPausedRef.current = false;
    if (speechPauseTimerRef.current !== null) {
      window.clearTimeout(speechPauseTimerRef.current);
      speechPauseTimerRef.current = null;
    }
    if (speechAbortRef.current) {
      speechAbortRef.current.abort();
      speechAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      if (audioRef.current.src.startsWith("blob:")) {
        URL.revokeObjectURL(audioRef.current.src);
      }
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsLoading(false);
    setTtsPaused(false);
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = state.ttsRate || 1;
    }
  }, [state.ttsRate]);

  const togglePauseSpeech = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      if (audio.paused) {
        void audio.play();
        ttsPausedRef.current = false;
        setTtsPaused(false);
      } else {
        audio.pause();
        ttsPausedRef.current = true;
        setTtsPaused(true);
      }
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (ttsPausedRef.current || window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        ttsPausedRef.current = false;
        setTtsPaused(false);
      } else {
        window.speechSynthesis.pause();
        ttsPausedRef.current = true;
        setTtsPaused(true);
      }
    }
  }, []);

  const waitSpeechPauseGap = useCallback(
    (ms: number, sessionId: number) =>
      new Promise<void>((resolve) => {
        const waitCycle = (remainingMs: number) => {
          if (speechSessionIdRef.current !== sessionId) {
            resolve();
            return;
          }
          if (ttsPausedRef.current) {
            speechPauseTimerRef.current = window.setTimeout(() => waitCycle(remainingMs), 80);
            return;
          }
          if (remainingMs <= 0) {
            resolve();
            return;
          }
          const step = Math.min(remainingMs, 60);
          speechPauseTimerRef.current = window.setTimeout(
            () => waitCycle(remainingMs - step),
            step
          );
        };
        waitCycle(ms);
      }),
    []
  );

  const speakWithProsodicWebSpeech = useCallback(
    async (
      cleaned: string,
      lang: "ua" | "en",
      voice: SpeechSynthesisVoice,
      sessionId: number
    ): Promise<boolean> => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
      window.speechSynthesis.cancel();

      const phrases = segmentProsodicPhrases(cleaned, 185);
      if (phrases.length === 0) return false;

      setActiveVoiceLabel(`${voice.name} · ${voice.lang}`);
      setTtsLoading(false);
      setIsSpeaking(true);
      setTtsPaused(false);
      ttsPausedRef.current = false;

      for (let i = 0; i < phrases.length; i++) {
        if (speechSessionIdRef.current !== sessionId) return true;
        while (ttsPausedRef.current && speechSessionIdRef.current === sessionId) {
          await new Promise((r) => window.setTimeout(r, 80));
        }
        if (speechSessionIdRef.current !== sessionId) return true;

        const phrase = phrases[i];
        const baseRate = stateRef.current.ttsRate || 1;
        const basePitch = stateRef.current.ttsPitch ?? 1;
        const { rate, pitch } = computeProsodicTuning(phrase, baseRate, basePitch);

        const ok = await new Promise<boolean>((resolve) => {
          const u = new SpeechSynthesisUtterance(phrase.text);
          u.voice = voice;
          u.lang = voice.lang || (lang === "en" ? "en-US" : "uk-UA");
          u.rate = rate;
          u.pitch = pitch;

          let settled = false;
          const finish = (success: boolean) => {
            if (settled) return;
            settled = true;
            window.clearInterval(keepAlive);
            resolve(success);
          };

          // Prevent Chrome's ~15s speechSynthesis pause bug on longer clauses
          const keepAlive = window.setInterval(() => {
            if (speechSessionIdRef.current !== sessionId) {
              finish(true);
              return;
            }
            if (!ttsPausedRef.current && window.speechSynthesis.speaking) {
              window.speechSynthesis.resume();
            }
          }, 4000);

          u.onend = () => finish(true);
          u.onerror = (ev) => {
            if (ev.error === "interrupted" || ev.error === "canceled") finish(true);
            else finish(false);
          };

          window.speechSynthesis.speak(u);
        });

        if (!ok) {
          window.speechSynthesis.cancel();
          return false;
        }

        if (i < phrases.length - 1 && speechSessionIdRef.current === sessionId) {
          const basePause = stateRef.current.ttsPauseMs ?? 280;
          const pauseMs = Math.max(40, Math.round(basePause * phrase.pauseFactor));
          await waitSpeechPauseGap(pauseMs, sessionId);
        }
      }

      if (speechSessionIdRef.current === sessionId) {
        setIsSpeaking(false);
        setTtsPaused(false);
        ttsPausedRef.current = false;
      }
      return true;
    },
    [waitSpeechPauseGap]
  );

  const speakText = useCallback(
    async (text: string) => {
      stopSpeech();
      const lang = stateRef.current.lang === "en" ? "en" : "ua";
      const prepared = prepareTextForSpeech(text, lang);
      if (!prepared) {
        showToast(
          lang === "en" ? "No readable text found on this section" : "Немає тексту для озвучення",
          "info"
        );
        return;
      }

      const sessionId = speechSessionIdRef.current;
      const preferredUri = stateRef.current.ttsVoiceUri || "auto";
      const browserVoice =
        preferredUri === "gemini-ai" ? null : pickBestBrowserVoice(lang, preferredUri);

      // 1. Primary optimized Web Speech API when a matching natural Ukrainian (or English) voice is available
      if (browserVoice) {
        const webSpeechOk = await speakWithProsodicWebSpeech(
          prepared,
          lang,
          browserVoice,
          sessionId
        );
        if (webSpeechOk || speechSessionIdRef.current !== sessionId) {
          return;
        }
      }

      // 2. Seamless natural cloud TTS fallback when no local uk-UA voice exists or Cloud Voice selected
      const chunks = splitSpeechChunks(prepared, 750);
      const abortCtrl = new AbortController();
      speechAbortRef.current = abortCtrl;
      setActiveVoiceLabel(
        lang === "en" ? "Cloud Natural Voice · en-US" : "Хмарний природний голос · uk-UA"
      );
      setTtsLoading(true);
      setTtsPaused(false);
      ttsPausedRef.current = false;
      setIsSpeaking(true);

      const fetchChunkAudio = async (chunkText: string) => {
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortCtrl.signal,
          body: JSON.stringify({ text: chunkText, lang }),
        });
        const data = await parseJsonResponse<{
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        }>(
          res,
          lang === "en" ? "Voice synthesis unavailable" : "Помилка синтезу мовлення"
        );
        if (!data.audioBase64) throw new Error("Empty audio payload");
        return { audioBase64: data.audioBase64, mimeType: data.mimeType || "audio/wav" };
      };

      try {
        let nextPromise: Promise<{ audioBase64: string; mimeType: string }> | null =
          fetchChunkAudio(chunks[0]);

        for (let i = 0; i < chunks.length; i++) {
          if (speechSessionIdRef.current !== sessionId || abortCtrl.signal.aborted) return;
          const payload = await nextPromise!;
          if (i + 1 < chunks.length) {
            nextPromise = fetchChunkAudio(chunks[i + 1]).catch(() => null as never);
          } else {
            nextPromise = null;
          }

          if (speechSessionIdRef.current !== sessionId || abortCtrl.signal.aborted) return;
          setTtsLoading(false);

          const binary = atob(payload.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let j = 0; j < binary.length; j++) bytes[j] = binary.charCodeAt(j);
          const blobUrl = URL.createObjectURL(new Blob([bytes], { type: payload.mimeType }));

          await new Promise<void>((resolve, reject) => {
            const audio = new Audio(blobUrl);
            audio.playbackRate = stateRef.current.ttsRate || 1;
            audioRef.current = audio;
            audio.onended = () => {
              URL.revokeObjectURL(blobUrl);
              if (audioRef.current === audio) audioRef.current = null;
              resolve();
            };
            audio.onerror = () => {
              URL.revokeObjectURL(blobUrl);
              if (audioRef.current === audio) audioRef.current = null;
              reject(new Error("Audio playback error"));
            };
            audio.play().catch(reject);
          });

          if (i < chunks.length - 1 && speechSessionIdRef.current === sessionId) {
            const pauseMs = Math.max(80, stateRef.current.ttsPauseMs ?? 280);
            await waitSpeechPauseGap(pauseMs, sessionId);
          }
        }

        if (speechSessionIdRef.current === sessionId) {
          setIsSpeaking(false);
          setTtsPaused(false);
          ttsPausedRef.current = false;
          setTtsLoading(false);
        }
      } catch (err) {
        if (abortCtrl.signal.aborted || speechSessionIdRef.current !== sessionId) return;
        setTtsLoading(false);
        setIsSpeaking(false);
        setTtsPaused(false);
        ttsPausedRef.current = false;
        showToast(
          err instanceof Error
            ? err.message
            : lang === "en"
              ? "Natural voice reading could not start"
              : "Не вдалося запустити озвучення тексту",
          "error"
        );
      }
    },
    [showToast, speakWithProsodicWebSpeech, splitSpeechChunks, stopSpeech, waitSpeechPauseGap]
  );

  const testVoiceSample = useCallback(() => {
    const lang = stateRef.current.lang === "en" ? "en" : "ua";
    const sample =
      lang === "en"
        ? "Welcome to the digital academic space! How do the intonation, speed, and pauses of this voice sound? Everything is crisp and natural."
        : "Вітаю у цифровому освітньому просторі коледжу! Як звучать інтонація, темп та паузи обраного голосу? Усе чітко й природно.";
    void speakText(sample);
  }, [speakText]);

  // Voice Commands (SpeechRecognition)
  const toggleVoiceListening = useCallback(() => {
    const lang = stateRef.current.lang === "en" ? "en" : "ua";
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        start: () => void;
        stop: () => void;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        start: () => void;
        stop: () => void;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      showToast(
        lang === "en"
          ? "Voice control is supported in Chrome or Edge"
          : "Голосове керування підтримується в Chrome або Edge",
        "error"
      );
      return;
    }
    const rec = new SR();
    rec.lang = lang === "en" ? "en-US" : "uk-UA";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const cmd = e.results[0]?.[0]?.transcript?.toLowerCase() ?? "";
      showToast(lang === "en" ? `Voice command: “${cmd}”` : `Голосова команда: «${cmd}»`, "info");
      if (cmd.includes("журнал") || cmd.includes("journal") || cmd.includes("gradebook"))
        setActiveTab("journal");
      else if (cmd.includes("матеріал") || cmd.includes("material")) setActiveTab("materials");
      else if (cmd.includes("розклад") || cmd.includes("schedule") || cmd.includes("timetable"))
        setActiveTab("timetable");
      else if (
        cmd.includes("календар") ||
        cmd.includes("поді") ||
        cmd.includes("дедлайн") ||
        cmd.includes("calendar") ||
        cmd.includes("deadline")
      )
        setActiveTab("calendar");
      else if (
        cmd.includes("тьютор") ||
        cmd.includes("помічник") ||
        cmd.includes("tutor") ||
        cmd.includes("assistant")
      )
        setActiveTab("ai-assistant");
      else if (cmd.includes("пісочниц") || cmd.includes("код") || cmd.includes("sandbox"))
        setActiveTab("sandbox");
      else if (cmd.includes("тест") || cmd.includes("quiz") || cmd.includes("test"))
        setActiveTab(state.currentUser?.role === "teacher" ? "tests" : "student-tests");
      else if (cmd.includes("відвідуван") || cmd.includes("attendance")) setActiveTab("attendance");
      else if (cmd.includes("доступн") || cmd.includes("accessibility")) setA11yModalOpen(true);
      else if (cmd.includes("пошук") || cmd.includes("search")) setCmdPaletteOpen(true);
      else if (cmd.includes("прочитай") || cmd.includes("озвуч") || cmd.includes("read")) {
        const main = document.getElementById("main-content");
        if (main) void speakText(main.innerText);
      } else if (cmd.includes("стоп") || cmd.includes("stop")) stopSpeech();
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
    showToast(lang === "en" ? "Listening for voice command…" : "Слухаю голосову команду…", "info");
  }, [isListening, setActiveTab, showToast, speakText, state.currentUser?.role, stopSpeech]);

  return (
    <PortalContext.Provider
      value={{
        state,
        toasts,
        showToast,
        setActiveTab,
        quickLogin,
        loginAs,
        logout,
        registerUser,
        updateState,
        updateStudentScore,
        batchGradeGroup,
        addTopic,
        deleteTopic,
        addGroup,
        addStudents,
        addJournal,
        cycleAttendance,
        addAttendanceSession,
        reviewSubmission,
        batchReviewSubmissions,
        reportPreset,
        setReportPreset,
        openReportForTarget,
        submitSandboxWork,
        submitLinkWork,
        createTest,
        assignTestToGroup,
        deleteTest,
        submitTestAttempt,
        toggleChecklistItem,
        addCalendarEvent,
        deleteCalendarEvent,
        sendConsultationRequest,
        sendParentMessage,
        saveTeacherProfile,
        selectTeacherProfile,
        exportBackupJson,
        importBackupJson,
        resetAllData,
        speakText,
        stopSpeech,
        togglePauseSpeech,
        testVoiceSample,
        availableVoices,
        activeVoiceLabel,
        isSpeaking,
        ttsLoading,
        ttsPaused,
        isListening,
        toggleVoiceListening,
        authModalOpen,
        setAuthModalOpen,
        registerModalOpen,
        setRegisterModalOpen,
        a11yModalOpen,
        setA11yModalOpen,
        a11yModalTab,
        setA11yModalTab,
        cmdPaletteOpen,
        setCmdPaletteOpen,
        consultModalOpen,
        setConsultModalOpen,
        firebaseUid,
        authReady,
        cloudConnected,
        cloudBusy,
        signInWithGoogle,
        syncCloudNow,
        seedCloudData,
        updateCloudProfileDetails,
        tutorSessions,
        activeTutorSessionId,
        setActiveTutorSessionId,
        tutorDrawerOpen,
        setTutorDrawerOpen,
        tutorDraftPrompt,
        setTutorDraftPrompt,
        tutorCodeContext,
        setTutorCodeContext,
        tutorSending,
        createNewTutorSession,
        deleteTutorSession,
        sendTutorMessage,
        openTutorWithPrompt,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used within PortalProvider");
  return ctx;
}
