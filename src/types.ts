export type UserRole = "teacher" | "student" | "parent" | "guest";
export type PortalLang = "ua" | "en";

export type TabId =
  | "materials"
  | "lecture-polls"
  | "my-grades"
  | "student-tests"
  | "sandbox"
  | "web-labs"
  | "homework"
  | "timetable"
  | "calendar"
  | "attendance"
  | "capstone"
  | "flashcards"
  | "ai-assistant"
  | "certificates"
  | "parent-portal"
  | "dashboard"
  | "journal"
  | "tests"
  | "reports"
  | "plans"
  | "teacher-profile";

export type GradeValue = number | "Н/Б";
export type GradeScale = "100" | "5";
export type MaterialType = "lecture" | "lab" | "exam";
export type AttendanceCode = "П" | "ПП" | "Н";

export interface UserAccount {
  id: string | number;
  uid?: string;
  email: string;
  name: string;
  role: Exclude<UserRole, "guest">;
  roleLabel: string;
  avatar: string;
  photoUrl?: string;
  password?: string;
  group?: string;
  book?: string;
  studentId?: number;
  studentName?: string;
  department?: string;
}

export interface TeacherProfile {
  id: string;
  ownerUid?: string;
  name: string;
  position: string;
  photoUrl?: string;
  email: string;
  department: string;
  location: string;
  bio: string;
  education: string;
  disciplines: string[];
  consultationHours: string;
  updatedAt?: string;
}

export type TutorMode = "student_tutor" | "teacher_method" | "parent_guide";

export interface TutorImageAttachment {
  mimeType: string;
  data: string; // base64 without data: prefix
  previewUrl: string; // data URL for client display
  fileName?: string;
}

export interface TutorMessageItem {
  id: string;
  role: "user" | "model";
  text: string;
  createdAt: string;
  sources?: Array<{ uri: string; title: string }>;
  attachmentPreview?: string;
  attachmentName?: string;
}

export interface TutorSessionItem {
  id: string;
  title: string;
  discipline: string;
  mode: TutorMode;
  updatedAt: string;
  messages: TutorMessageItem[];
}

export interface RubricCriterion {
  name: string;
  score: number;
  maxScore: number;
  comment: string;
}

export interface RubricEvaluation {
  criteria: RubricCriterion[];
  totalScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
}

export interface StudyRecommendationItem {
  topic: string;
  currentScore: string;
  priority: "high" | "medium" | "low";
  reason: string;
  actionSteps: string[];
  recommendedTool: "tutor" | "sandbox" | "tests" | "flashcards" | "materials";
}

export interface StudyRecommendationsPlan {
  focusSummary: string;
  targetGain: string;
  recommendations: StudyRecommendationItem[];
}

export interface CourseContextPayload {
  role: UserRole;
  lang?: PortalLang;
  userName: string;
  groupCode?: string;
  discipline: string;
  mode: TutorMode;
  activeTab?: TabId;
  studentAvg?: number;
  upcomingEvents?: string[];
  recentTopics?: string[];
  codeSnippet?: string;
}

export interface StudentRecord {
  id: number;
  name: string;
  book: string;
  scores: Record<string, GradeValue>;
}

export interface GroupInfo {
  key: string;
  code: string;
  name: string;
}

export interface JournalInfo {
  id: string;
  subject: string;
  group: string;
}

export interface TopicItem {
  id: string;
  title: string;
  type: MaterialType;
  date: string;
  desc?: string;
  url?: string;
  journalId?: string;
  subject?: string;
  deadline?: string;
}

export interface AttendanceSession {
  id: string;
  date: string;
  label: string;
  group: string;
  records: Record<number, AttendanceCode>;
}

export interface SubmissionItem {
  id: string;
  kind?: "sandbox" | "github";
  studentId: number;
  studentName: string;
  topicId: string | null;
  topicTitle: string;
  url: string | null;
  date: string;
  status: "pending" | "approved" | "revision";
  score: number | null;
  feedback: string;
  code?: {
    html: string;
    css: string;
    js: string;
  };
}

export interface FlashcardItem {
  id: number;
  q: string;
  a: string;
  subject?: string;
  hint?: string;
}

export interface TimetableItem {
  id: string;
  day: string;
  time: string;
  num: number;
  subject: string;
  group: string;
  room: string;
  teacher: string;
  status: "completed" | "live" | "next";
  link: string;
}

export type CalendarEventType = "deadline" | "test" | "consultation" | "exam" | "event";

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  type: CalendarEventType;
  group?: string;
  subject?: string;
  location?: string;
  description?: string;
  author?: string;
}

export interface CapstoneItem {
  id: string;
  studentName: string;
  group: string;
  title: string;
  repo: string;
  demo: string;
  scores: { code: number; arch: number; ui: number; defense: number };
  total: number;
}

export interface TestQuestion {
  q: string;
  opts: string[];
  correct: number;
  explanation?: string;
}

export interface TestItem {
  id: string;
  title: string;
  discipline: string;
  duration: number;
  questions: TestQuestion[];
}

export interface TestAssignment {
  id: string;
  testId: string;
  targetType: "group" | "all";
  targetVal: string;
  deadline: string;
  doneCount: number;
  avgScore: number;
  completedBy?: Record<number, { score: number; completedAt: string }>;
}

export interface DocAttachment {
  id: string;
  name: string;
  kind: "file" | "link";
  mimeType?: string;
  sizeLabel: string;
  url?: string;
  storedInIdb?: boolean;
  addedAt: string;
}

export interface NormativeDoc {
  id: string;
  title: string;
  discipline: string;
  group: string;
  type: string;
  size: string;
  date: string;
  summary: string;
  author?: string;
  hoursTotal?: number;
  creditsEcts?: number;
  pinned?: boolean;
  attachments?: DocAttachment[];
}

export interface MediaItem {
  id: string;
  title: string;
  subject: string;
  kind: string;
  url?: string;
  file?: string;
  data?: string;
  topic?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  text: string;
  date: string;
  read?: boolean;
}

export interface ParentMessage {
  id: string;
  sender: string;
  text: string;
  date: string;
}

export interface DisciplineChecklist {
  id: string;
  title: string;
  topics: string[];
  practical: string;
  selfStudy: string;
}

export type ColorTheme = "default" | "dark" | "emerald" | "sepia";
export type VisualMode =
  | "normal"
  | "ultra-contrast"
  | "light-contrast"
  | "yellow-contrast"
  | "monochrome"
  | "invert";
export type ColorBlindMode = "none" | "protanopia" | "deuteranopia" | "tritanopia";

export interface PortalState {
  lang: "ua" | "en";
  colorTheme: ColorTheme;
  visualMode: VisualMode;
  colorBlindMode: ColorBlindMode;
  fontScale: "100" | "125" | "150";
  dyslexiaFont: boolean;
  reducedMotion: boolean;
  bigCursor: boolean;
  readingRuler: boolean;
  readingSpotlight: boolean;
  ttsRate: number;
  ttsPitch: number;
  ttsPauseMs: number;
  ttsVoiceUri: string;
  currentUser: UserAccount | null;
  registeredUsers: UserAccount[];
  activeTab: TabId;
  selectedGroup: string;
  gradeScale: GradeScale;
  groups: GroupInfo[];
  journals: JournalInfo[];
  activeJournalId: string;
  studentsData: Record<string, StudentRecord[]>;
  topics: TopicItem[];
  attendanceSessions: AttendanceSession[];
  submissions: SubmissionItem[];
  flashcards: FlashcardItem[];
  flashcardsMasteredIds: number[];
  timetable: TimetableItem[];
  calendarEvents: CalendarEventItem[];
  capstones: CapstoneItem[];
  tests: TestItem[];
  assignments: TestAssignment[];
  docs: NormativeDoc[];
  notifications: NotificationItem[];
  parentMessages: ParentMessage[];
  completedChecklistIds: string[];
  teacherProfiles: Record<string, TeacherProfile>;
  activeTeacherProfileId?: string;
  sandboxDraft: {
    tpl: string;
    title: string;
    html: string;
    css: string;
    js: string;
  };
}
