import React from "react";
import {
  Award,
  BookOpen,
  Bot,
  Calendar,
  CalendarDays,
  ClipboardCheck,
  Code2,
  FileCheck2,
  FileText,
  FlaskConical,
  FolderGit2,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquareHeart,
  PanelLeftClose,
  PanelLeftOpen,
  Table2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import type { PortalLang, TabId, UserRole } from "../types";

export interface SidebarNavItem {
  id: TabId;
  label: string;
  icon: React.ReactNode;
}

export interface SidebarNavSection {
  title: string;
  items: SidebarNavItem[];
}

export function getSidebarSections(role: UserRole, lang: PortalLang = "ua"): SidebarNavSection[] {
  const isEn = lang === "en";

  if (role === "guest") {
    return [
      {
        title: isEn ? "Overview & Learning" : "Огляд і навчання",
        items: [
          { id: "materials", label: isEn ? "Materials & SQL" : "Матеріали та SQL", icon: <BookOpen className="w-4 h-4 shrink-0" /> },
          { id: "calendar", label: isEn ? "Academic Calendar" : "Академічний календар", icon: <Calendar className="w-4 h-4 shrink-0" /> },
          { id: "timetable", label: isEn ? "Class Schedule" : "Розклад занять", icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
        ],
      },
      {
        title: isEn ? "Interactive Tools" : "Інтерактивні інструменти",
        items: [
          { id: "web-labs", label: isEn ? "Web Design Labs" : "Лабораторні WEB", icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
          { id: "student-tests", label: isEn ? "Web Tech Testing" : "Тестування WEB", icon: <FileCheck2 className="w-4 h-4 shrink-0" /> },
          { id: "sandbox", label: "Code Sandbox", icon: <Code2 className="w-4 h-4 shrink-0" /> },
          { id: "lecture-polls", label: isEn ? "AI Lecture Polls" : "Опитування лекцій (ШІ)", icon: <MessageSquareHeart className="w-4 h-4 shrink-0" /> },
          { id: "ai-assistant", label: isEn ? "AI Tutor" : "ШІ-тьютор", icon: <Bot className="w-4 h-4 shrink-0" /> },
          { id: "flashcards", label: isEn ? "Flashcards" : "Флеш-картки", icon: <Layers className="w-4 h-4 shrink-0" /> },
        ],
      },
      {
        title: isEn ? "Department" : "Кафедра",
        items: [
          { id: "teacher-profile", label: isEn ? "Lecturer Profile" : "Про викладача", icon: <UserCheck className="w-4 h-4 shrink-0" /> },
        ],
      },
    ];
  }

  if (role === "parent") {
    return [
      {
        title: isEn ? "Progress Monitoring" : "Моніторинг прогресу",
        items: [
          { id: "parent-portal", label: isEn ? "Parent Portal" : "Кабінет батьків", icon: <Users className="w-4 h-4 shrink-0" /> },
          { id: "attendance", label: isEn ? "Attendance" : "Відвідуваність", icon: <ClipboardCheck className="w-4 h-4 shrink-0" /> },
          { id: "calendar", label: isEn ? "Deadlines Calendar" : "Календар дедлайнів", icon: <Calendar className="w-4 h-4 shrink-0" /> },
          { id: "timetable", label: isEn ? "Class Schedule" : "Розклад пар", icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
        ],
      },
      {
        title: isEn ? "Support & Resources" : "Підтримка та ресурси",
        items: [
          { id: "ai-assistant", label: isEn ? "AI Parent Advisor" : "ШІ-порадник", icon: <Bot className="w-4 h-4 shrink-0" /> },
          { id: "materials", label: isEn ? "Course Materials" : "Матеріали курсу", icon: <BookOpen className="w-4 h-4 shrink-0" /> },
          { id: "teacher-profile", label: isEn ? "Lecturer Contacts" : "Контакти викладача", icon: <UserCheck className="w-4 h-4 shrink-0" /> },
        ],
      },
    ];
  }

  if (role === "student") {
    return [
      {
        title: isEn ? "Studies" : "Навчання",
        items: [
          { id: "my-grades", label: isEn ? "Grades & XP" : "Успішність та XP", icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
          { id: "materials", label: isEn ? "Materials & SQL" : "Матеріали та SQL", icon: <BookOpen className="w-4 h-4 shrink-0" /> },
          { id: "student-tests", label: isEn ? "My Quizzes" : "Мої тести", icon: <FileCheck2 className="w-4 h-4 shrink-0" /> },
          { id: "calendar", label: isEn ? "Calendar" : "Календар", icon: <Calendar className="w-4 h-4 shrink-0" /> },
          { id: "timetable", label: isEn ? "Class Schedule" : "Розклад пар", icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
        ],
      },
      {
        title: isEn ? "Practice & AI" : "Практика і ШІ",
        items: [
          { id: "ai-assistant", label: isEn ? "AI Tutor" : "ШІ-тьютор", icon: <Bot className="w-4 h-4 shrink-0" /> },
          { id: "lecture-polls", label: isEn ? "AI Lecture Polls" : "Опитування лекцій (ШІ)", icon: <MessageSquareHeart className="w-4 h-4 shrink-0" /> },
          { id: "web-labs", label: isEn ? "Web Design Labs" : "Лабораторні WEB", icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
          { id: "sandbox", label: "Code Sandbox", icon: <Code2 className="w-4 h-4 shrink-0" /> },
          { id: "homework", label: isEn ? "Submissions" : "Здані роботи", icon: <ListChecks className="w-4 h-4 shrink-0" /> },
          { id: "capstone", label: isEn ? "Capstone Projects" : "Курсові проєкти", icon: <FolderGit2 className="w-4 h-4 shrink-0" /> },
        ],
      },
      {
        title: isEn ? "Training & Profile" : "Тренінг і профіль",
        items: [
          { id: "flashcards", label: isEn ? "Flashcards" : "Флеш-картки", icon: <Layers className="w-4 h-4 shrink-0" /> },
          { id: "certificates", label: isEn ? "Certificate" : "Грамота", icon: <Award className="w-4 h-4 shrink-0" /> },
          { id: "teacher-profile", label: isEn ? "Lecturer Profile" : "Про викладача", icon: <UserCheck className="w-4 h-4 shrink-0" /> },
        ],
      },
    ];
  }

  // Teacher
  return [
    {
      title: isEn ? "Overview & Calendar" : "Огляд та календар",
      items: [
        { id: "dashboard", label: isEn ? "Dashboard" : "Панель викладача", icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
        { id: "calendar", label: isEn ? "Academic Calendar" : "Академічний календар", icon: <Calendar className="w-4 h-4 shrink-0" /> },
        { id: "ai-assistant", label: isEn ? "AI Methodologist" : "ШІ-методист", icon: <Bot className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: isEn ? "Academic Process" : "Навчальний процес",
      items: [
        { id: "journal", label: isEn ? "Gradebook" : "Електронний журнал", icon: <Table2 className="w-4 h-4 shrink-0" /> },
        { id: "attendance", label: isEn ? "Attendance" : "Відвідуваність", icon: <ClipboardCheck className="w-4 h-4 shrink-0" /> },
        { id: "tests", label: isEn ? "Quiz Builder" : "Конструктор тестів", icon: <FileCheck2 className="w-4 h-4 shrink-0" /> },
        { id: "lecture-polls", label: isEn ? "AI Lecture Polls" : "Опитування лекцій (ШІ)", icon: <MessageSquareHeart className="w-4 h-4 shrink-0" /> },
        { id: "timetable", label: isEn ? "Schedule & Deadlines" : "Розклад та дедлайни", icon: <CalendarDays className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: isEn ? "Grading & Code" : "Перевірка робіт та код",
        items: [
          { id: "homework", label: isEn ? "Review Queue" : "Перевірка робіт", icon: <ListChecks className="w-4 h-4 shrink-0" /> },
          { id: "web-labs", label: isEn ? "Web Design Labs" : "Лабораторні WEB", icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
          { id: "sandbox", label: "Code Sandbox", icon: <Code2 className="w-4 h-4 shrink-0" /> },
        { id: "capstone", label: isEn ? "Capstone Projects" : "Курсові проєкти", icon: <FolderGit2 className="w-4 h-4 shrink-0" /> },
      ],
    },
    {
      title: isEn ? "Materials & Docs" : "Матеріали і документи",
      items: [
        { id: "materials", label: isEn ? "Materials & SQL" : "Матеріали та SQL", icon: <BookOpen className="w-4 h-4 shrink-0" /> },
        { id: "flashcards", label: isEn ? "Flashcards" : "Флеш-картки", icon: <Layers className="w-4 h-4 shrink-0" /> },
        { id: "reports", label: isEn ? "PDF Reports & N-5.01" : "Звіти PDF та Н-5.01", icon: <FileText className="w-4 h-4 shrink-0" /> },
        { id: "certificates", label: isEn ? "Certificates" : "Грамоти", icon: <Award className="w-4 h-4 shrink-0" /> },
        { id: "plans", label: isEn ? "Syllabi & Docs" : "Нормативні документи", icon: <FileText className="w-4 h-4 shrink-0" /> },
        { id: "teacher-profile", label: isEn ? "Lecturer Profile" : "Про викладача", icon: <UserCheck className="w-4 h-4 shrink-0" /> },
      ],
    },
  ];
}

export function getActiveTabTitle(tab: TabId, role: UserRole, lang: PortalLang = "ua"): string {
  const sections = getSidebarSections(role, lang);
  for (const sec of sections) {
    const found = sec.items.find((i) => i.id === tab);
    if (found) return found.label;
  }
  return lang === "en" ? "Academic Space" : "Освітній простір";
}

interface SidebarNavProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function SidebarNav({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarNavProps) {
  const { state, setActiveTab, quickLogin } = usePortal();
  const isEn = state.lang === "en";
  const role: UserRole = state.currentUser?.role ?? "guest";
  const sections = getSidebarSections(role, state.lang);
  const pendingSubs = state.submissions.filter((s) => s.status === "pending").length;

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-950 border-r border-stone-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
      {/* Brand Header */}
      <div
        className={`h-16 px-4 border-b border-stone-200 dark:border-slate-800 flex items-center ${
          isCompact ? "justify-center" : "justify-between"
        } gap-2 shrink-0`}
      >
        {!isCompact && (
          <button
            type="button"
            onClick={() =>
              handleSelectTab(
                role === "teacher" ? "dashboard" : role === "parent" ? "parent-portal" : "materials"
              )
            }
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm leading-tight text-slate-900 dark:text-white truncate">
                {isEn ? "Academic Space" : "Освітній простір"}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isEn ? "LNUP College · Lab #58" : "Коледж ЛНУП · Каб. 58"}
              </div>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          title={
            isCompact
              ? isEn
                ? "Expand sidebar"
                : "Розгорнути панель"
              : isEn
                ? "Collapse sidebar"
                : "Згорнути панель"
          }
          aria-label={
            isCompact
              ? isEn
                ? "Expand navigation sidebar"
                : "Розгорнути панель навігації"
              : isEn
                ? "Collapse navigation sidebar"
                : "Згорнути панель навігації"
          }
          className="hidden lg:flex p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-900 transition-colors shrink-0"
        >
          {isCompact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={isEn ? "Close menu" : "Закрити меню"}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-stone-100 dark:hover:bg-slate-900"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav aria-label={isEn ? "Sidebar navigation" : "Бічна навігація"} className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!isCompact && (
              <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {section.title}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = state.activeTab === item.id;
                const showPendingCount =
                  role === "teacher" && item.id === "homework" && pendingSubs > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    title={isCompact ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`group academic-tab-btn w-full flex items-center ${
                      isCompact ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2"
                    } rounded-xl text-[13px] font-medium whitespace-nowrap ${
                      active
                        ? "bg-blue-50/90 dark:bg-blue-950/50 text-blue-800 dark:text-amber-300 font-semibold border border-blue-200/80 dark:border-amber-500/30 shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-stone-100/80 dark:hover:bg-slate-900 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`transition-transform duration-150 ${
                          active
                            ? "text-blue-700 dark:text-amber-300 scale-105"
                            : "text-slate-400 dark:text-slate-500 group-hover:text-blue-700 dark:group-hover:text-amber-300 group-hover:translate-x-0.5"
                        }`}
                      >
                        {item.icon}
                      </span>
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCompact && showPendingCount && (
                      <span className="text-xs font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                        {pendingSubs}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Compact Demo Role Switcher at Sidebar Footer */}
      {!isCompact && (
        <div className="p-3 border-t border-stone-200 dark:border-slate-800 space-y-2 shrink-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1">
            {isEn ? "Quick Role Switch" : "Швидкий перехід ролі"}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-[11px]">
            {(["teacher", "student", "parent"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  quickLogin(r);
                  onCloseMobile();
                }}
                className={`academic-tab-btn py-1.5 px-1.5 rounded-lg font-semibold whitespace-nowrap truncate ${
                  role === r
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs ring-1 ring-stone-900/5 dark:ring-white/10"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {r === "teacher"
                  ? isEn
                    ? "Lecturer"
                    : "Викладач"
                  : r === "student"
                    ? isEn
                      ? "Student"
                      : "Студент"
                    : isEn
                      ? "Parent"
                      : "Батьки"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="no-print backdrop-fade-in fixed inset-0 z-50 lg:hidden bg-slate-950/50 backdrop-blur-[2px] flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <div className="drawer-left-in w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
}
