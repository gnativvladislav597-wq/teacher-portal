import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, FileCheck2, Search, Sparkles, User, X } from "lucide-react";
import { GLOSSARY_TERMS, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { TabId } from "../types";

export function CommandPaletteModal() {
  const {
    state,
    cmdPaletteOpen,
    setCmdPaletteOpen,
    setActiveTab,
    updateState,
    setA11yModalOpen,
    setTutorDrawerOpen,
    setConsultModalOpen,
  } = usePortal();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cmdPaletteOpen) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [cmdPaletteOpen]);

  useEffect(() => {
    if (!cmdPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCmdPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cmdPaletteOpen, setCmdPaletteOpen]);

  const isEn = state.lang === "en";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const role = state.currentUser?.role ?? "guest";

    const activeTeacher = resolveActiveTeacherProfile(state);
    const shortTeacher = getShortTeacherName(activeTeacher.name);

    const navTargets: Array<{ label: string; tab: TabId; hint: string }> = [
      { label: isEn ? "Materials & SQL Trainer" : "Навчальні матеріали та SQL-тренажер", tab: "materials", hint: isEn ? "Section" : "Розділ" },
      { label: isEn ? "Academic Calendar: Events & Deadlines" : "Академічний календар подій, дедлайнів та консультацій", tab: "calendar", hint: isEn ? "Calendar" : "Календар" },
      { label: isEn ? "AI Tutor & Methodologist (Gemini)" : "ШІ-тьютор і методист (Gemini)", tab: "ai-assistant", hint: isEn ? "AI" : "ШІ" },
      { label: isEn ? "AI Lecture Polls & Reflections" : "ШІ-опитування та рефлексії за лекціями", tab: "lecture-polls", hint: isEn ? "AI" : "ШІ" },
      { label: isEn ? "Web Design Labs (HTML / CSS Validator)" : "Лабораторні WEB (валідатор HTML / CSS)", tab: "web-labs", hint: isEn ? "Practice" : "Практика" },
      { label: isEn ? "Web Design Testing & Analytics" : "Модуль тестування WEB та аналітика", tab: role === "teacher" ? "tests" : "student-tests", hint: isEn ? "Testing" : "Тестування" },
      { label: "Code Sandbox (HTML / CSS / JS)", tab: "sandbox", hint: isEn ? "Practice" : "Практика" },
      { label: isEn ? "Class Schedule" : "Розклад пар", tab: "timetable", hint: isEn ? "Schedule" : "Розклад" },
      { label: isEn ? "Flashcards Trainer" : "Флеш-картки для самопідготовки", tab: "flashcards", hint: isEn ? "Training" : "Тренінг" },
      { label: isEn ? `Lecturer Profile (${shortTeacher})` : `Про викладача (${shortTeacher})`, tab: "teacher-profile", hint: isEn ? "Info" : "Інфо" },
    ];

    if (role === "teacher") {
      navTargets.unshift(
        { label: isEn ? "Electronic Gradebook" : "Електронний журнал оцінок", tab: "journal", hint: isEn ? "Lecturer" : "Викладач" },
        { label: isEn ? "Analytics & Control Dashboard" : "Аналітика та панель керування", tab: "dashboard", hint: isEn ? "Lecturer" : "Викладач" },
        { label: isEn ? "Homework Grading & Code Review" : "Перевірка робіт та код-рев’ю", tab: "homework", hint: isEn ? "Lecturer" : "Викладач" },
        { label: isEn ? "Attendance Matrix" : "Матриця відвідуваності", tab: "attendance", hint: isEn ? "Lecturer" : "Викладач" },
        { label: isEn ? "Quiz Builder" : "Конструктор тестів", tab: "tests", hint: isEn ? "Lecturer" : "Викладач" },
        { label: isEn ? "Report N-5.01 (PDF)" : "Відомість Н-5.01", tab: "reports", hint: isEn ? "Document" : "Документ" }
      );
    } else if (role === "student") {
      navTargets.unshift(
        { label: isEn ? "My Grades, XP & Simulator" : "Моя успішність, XP та симулятор балів", tab: "my-grades", hint: isEn ? "Student" : "Студент" },
        { label: isEn ? "Assigned Timed Quizzes" : "Призначені тести з таймером", tab: "student-tests", hint: isEn ? "Student" : "Студент" }
      );
    } else if (role === "parent") {
      navTargets.unshift({ label: isEn ? "Parent Portal" : "Батьківський кабінет", tab: "parent-portal", hint: isEn ? "Parent" : "Батьки" });
    }

    const filteredNav = navTargets.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.hint.toLowerCase().includes(q)
    );

    const matchedTopics = q
      ? state.topics
          .filter(
            (t) =>
              t.title.toLowerCase().includes(q) ||
              (t.desc ?? "").toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];

    const matchedStudents =
      q && role === "teacher"
        ? Object.entries(state.studentsData)
            .flatMap(([gKey, list]) =>
              list.map((st) => ({ ...st, groupKey: gKey }))
            )
            .filter(
              (st) =>
                st.name.toLowerCase().includes(q) || st.book.toLowerCase().includes(q)
            )
            .slice(0, 5)
        : [];

    const matchedGlossary = q
      ? GLOSSARY_TERMS.filter(
          (g) => g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)
        ).slice(0, 4)
      : [];

    const matchedTests = q
      ? state.tests.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 3)
      : [];

    const matchedEvents = q
      ? (state.calendarEvents ?? [])
          .filter(
            (ev) =>
              ev.title.toLowerCase().includes(q) ||
              (ev.description ?? "").toLowerCase().includes(q) ||
              (ev.group ?? "").toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];

    const quickActions = [
      {
        id: "act-tutor",
        label: isEn ? "Open AI Tutor Sidebar" : "Відкрити бокову панель ШІ-тьютора",
        hint: isEn ? "Action" : "Дія",
        run: () => setTutorDrawerOpen(true),
      },
      {
        id: "act-theme",
        label:
          state.colorTheme === "dark"
            ? isEn
              ? "Switch to Light Theme"
              : "Увімкнути світлу тему оформлення"
            : isEn
              ? "Switch to Dark Theme"
              : "Увімкнути темну тему оформлення",
        hint: isEn ? "Theme" : "Тема",
        run: () =>
          updateState((prev) => ({
            ...prev,
            colorTheme: prev.colorTheme === "dark" ? "default" : "dark",
          })),
      },
      {
        id: "act-lang",
        label: isEn ? "Switch Language to Ukrainian (UA)" : "Switch Language to English (EN)",
        hint: "UA / EN",
        run: () =>
          updateState((prev) => ({
            ...prev,
            lang: prev.lang === "en" ? "ua" : "en",
          })),
      },
      {
        id: "act-a11y",
        label: isEn ? "Accessibility Settings (WCAG AAA) & Backup" : "Налаштування доступності (WCAG AAA) і резервна копія",
        hint: "Alt+A",
        run: () => setA11yModalOpen(true),
      },
      {
        id: "act-consult",
        label: isEn ? `Book Consultation (${shortTeacher})` : `Записатися на консультацію (${shortTeacher})`,
        hint: isEn ? "Consult" : "Консультація",
        run: () => setConsultModalOpen(true),
      },
    ].filter((a) => !q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q));

    return {
      filteredNav,
      matchedTopics,
      matchedStudents,
      matchedGlossary,
      matchedTests,
      matchedEvents,
      quickActions,
    };
  }, [isEn, query, state, setA11yModalOpen, setConsultModalOpen, setTutorDrawerOpen, updateState]);

  const flatEnterActions = useMemo(() => {
    const actions: Array<() => void> = [];
    results.matchedStudents.forEach((st) =>
      actions.push(() => {
        updateState((prev) => ({ ...prev, selectedGroup: st.groupKey }));
        setActiveTab("journal");
        setCmdPaletteOpen(false);
      })
    );
    results.matchedTopics.forEach(() =>
      actions.push(() => {
        setActiveTab("materials");
        setCmdPaletteOpen(false);
      })
    );
    results.matchedTests.forEach(() =>
      actions.push(() => {
        setActiveTab(state.currentUser?.role === "teacher" ? "tests" : "student-tests");
        setCmdPaletteOpen(false);
      })
    );
    results.matchedEvents.forEach(() =>
      actions.push(() => {
        setActiveTab("calendar");
        setCmdPaletteOpen(false);
      })
    );
    results.matchedGlossary.forEach(() =>
      actions.push(() => {
        setActiveTab("materials");
        setCmdPaletteOpen(false);
        if (typeof window !== "undefined") {
          window.location.hash = "glossary-section";
        }
      })
    );
    results.quickActions.forEach((act) =>
      actions.push(() => {
        setCmdPaletteOpen(false);
        act.run();
      })
    );
    results.filteredNav.forEach((item) =>
      actions.push(() => {
        setActiveTab(item.tab);
        setCmdPaletteOpen(false);
      })
    );
    return actions;
  }, [results, state.currentUser?.role, setActiveTab, setCmdPaletteOpen, updateState]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!cmdPaletteOpen) return null;

  return (
    <div
      className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-16 px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCmdPaletteOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Quick portal search" : "Швидкий пошук по порталу"}
    >
      <div className="modal-fade-in bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && flatEnterActions.length > 0) {
                e.preventDefault();
                setActiveIdx((prev) => (prev + 1) % flatEnterActions.length);
              } else if (e.key === "ArrowUp" && flatEnterActions.length > 0) {
                e.preventDefault();
                setActiveIdx((prev) => (prev - 1 + flatEnterActions.length) % flatEnterActions.length);
              } else if (e.key === "Enter" && flatEnterActions[activeIdx]) {
                e.preventDefault();
                flatEnterActions[activeIdx]();
              }
            }}
            placeholder={
              isEn
                ? "Search sections, students, topics, terms, or actions…"
                : "Пошук розділів, студентів, тем, термінів або дій…"
            }
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCmdPaletteOpen(false)}
            aria-label={isEn ? "Close search" : "Закрити пошук"}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4 custom-scrollbar text-xs">
          {results.matchedStudents.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Students in Gradebook" : "Студенти в журналі"}
              </div>
              <div className="space-y-1">
                {results.matchedStudents.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      updateState((prev) => ({ ...prev, selectedGroup: st.groupKey }));
                      setActiveTab("journal");
                      setCmdPaletteOpen(false);
                    }}
                    className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <User className="w-3.5 h-3.5 text-blue-600" />
                      {st.name}
                    </span>
                    <span className="text-slate-400 font-mono">{st.book}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedTopics.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Course Topics & Materials" : "Навчальні теми та матеріали"}
              </div>
              <div className="space-y-1">
                {results.matchedTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab("materials");
                      setCmdPaletteOpen(false);
                    }}
                    className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                      {t.title}
                    </span>
                    <span className="text-slate-400">{t.date}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedTests.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Quizzes" : "Тести"}
              </div>
              <div className="space-y-1">
                {results.matchedTests.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(
                        state.currentUser?.role === "teacher" ? "tests" : "student-tests"
                      );
                      setCmdPaletteOpen(false);
                    }}
                    className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />
                      {t.title}
                    </span>
                    <span className="text-slate-400">
                      {t.duration} {isEn ? "min" : "хв"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedEvents.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Calendar Events & Consultations" : "Календар подій і консультацій"}
              </div>
              <div className="space-y-1">
                {results.matchedEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setActiveTab("calendar");
                      setCmdPaletteOpen(false);
                    }}
                    className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                      {ev.title}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {ev.date} · {ev.group || (isEn ? "All" : "Усі")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedGlossary.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Glossary Terms" : "Терміни глосарію"}
              </div>
              <div className="space-y-1">
                {results.matchedGlossary.map((g) => (
                  <button
                    key={g.term}
                    type="button"
                    onClick={() => {
                      setActiveTab("materials");
                      setCmdPaletteOpen(false);
                      if (typeof window !== "undefined") {
                        window.location.hash = "glossary-section";
                      }
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                      <span>{g.term}</span>
                      <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                        {isEn ? "Open Glossary →" : "Відкрити глосарій →"}
                      </span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">{g.def}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.quickActions.length > 0 && (
            <div>
              <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                {isEn ? "Quick Actions" : "Швидкі дії"}
              </div>
              <div className="space-y-1">
                {results.quickActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      setCmdPaletteOpen(false);
                      act.run();
                    }}
                    className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-amber-300" />
                      {act.label}
                    </span>
                    <span className="text-slate-400 font-mono">{act.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="px-2 pb-1 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
              {isEn ? "Quick Navigation" : "Швидкий перехід"}
            </div>
            <div className="space-y-1">
              {results.filteredNav.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.tab);
                    setCmdPaletteOpen(false);
                  }}
                  className="academic-row w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100/90 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <span>{item.hint}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="px-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {isEn
                ? "↑↓ navigate · Enter — open · Esc — close"
                : "↑↓ навігація · Enter — відкрити · Esc — закрити"}
            </span>
            {flatEnterActions.length > 0 && (
              <span className="tabular-nums">
                {isEn ? "Selected:" : "Обрано:"} {activeIdx + 1} / {flatEnterActions.length}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
