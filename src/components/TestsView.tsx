import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  Layers,
  Pencil,
  Play,
  Plus,
  Printer,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { DISCIPLINES, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { TestAssignment, TestItem, TestQuestion } from "../types";
import { parseGeneratedTest, parseJsonResponse } from "../utils/aiClient";
import { getEctsGrade, toFiveScale } from "../utils/grades";
import { getOffsetIsoDate } from "./AcademicCalendarView";
import { RichText } from "./RichText";
import { WebDesignTestingModule } from "./WebDesignTestingModule";

type QuizDifficulty = "базовий" | "середній" | "профільний";

export function TestsView({ mode }: { mode: "teacher" | "student" }) {
  const {
    state,
    updateState,
    createTest,
    assignTestToGroup,
    deleteTest,
    submitTestAttempt,
    showToast,
    openTutorWithPrompt,
  } = usePortal();

  const activeTeacher = resolveActiveTeacherProfile(state);
  const isEn = state.lang === "en";

  const [viewTab, setViewTab] = useState<"default" | "web-module">(
    !state.currentUser ? "web-module" : "default"
  );

  // Shared Search & Discipline Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState("Усі");

  // Teacher Create / Edit Test Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [discipline, setDiscipline] = useState(DISCIPLINES[0].title);
  const [duration, setDuration] = useState(15);
  const [questions, setQuestions] = useState<TestQuestion[]>([
    { q: "", opts: ["", "", "", ""], correct: 0, explanation: "" },
  ]);

  // AI Generator Studio State (shared between Teacher Create Modal & Student Self-Practice)
  const [aiTopicId, setAiTopicId] = useState<string>("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiSourceNotes, setAiSourceNotes] = useState("");
  const [aiQCount, setAiQCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState<QuizDifficulty>("середній");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [studentPracticeOpen, setStudentPracticeOpen] = useState(false);
  const [practiceDiscipline, setPracticeDiscipline] = useState(DISCIPLINES[0].title);

  // Teacher Modals
  const [resultsTarget, setResultsTarget] = useState<{
    test: TestItem;
    assignment: TestAssignment;
  } | null>(null);
  const [previewTest, setPreviewTest] = useState<TestItem | null>(null);
  const [assignTargetTest, setAssignTargetTest] = useState<TestItem | null>(null);
  const [assignGroup, setAssignGroup] = useState(state.selectedGroup || "K-31");
  const [assignDeadline, setAssignDeadline] = useState(() => `${getOffsetIsoDate(7)} 23:59`);

  // Student Quiz Runner & Instant Assessment Review
  const [activeRun, setActiveRun] = useState<{
    assignment: TestAssignment | null; // null = self-practice AI quiz
    test: TestItem;
  } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [quizLayout, setQuizLayout] = useState<"step" | "list">("step");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [quizReview, setQuizReview] = useState<{
    test: TestItem;
    answers: Record<number, number>;
    pct: number;
    correctCount: number;
    completedAt: string;
    isPractice: boolean;
  } | null>(null);
  const [aiExplain, setAiExplain] = useState<string | null>(null);
  const [aiExplainLoading, setAiExplainLoading] = useState(false);

  // Print mode isolation
  const [printMode, setPrintMode] = useState<"none" | "quiz-review" | "group-results">("none");

  const disciplinesList = useMemo(() => {
    const set = new Set<string>(["Усі"]);
    DISCIPLINES.forEach((d) => set.add(d.title));
    state.tests.forEach((t) => {
      if (t.discipline) set.add(t.discipline);
    });
    return Array.from(set);
  }, [state.tests]);

  const topicsForSelectedDiscipline = useMemo(() => {
    const targetDisc = mode === "teacher" ? discipline : practiceDiscipline;
    return state.topics.filter(
      (t) => !t.subject || t.subject.toLowerCase() === targetDisc.toLowerCase()
    );
  }, [state.topics, mode, discipline, practiceDiscipline]);

  const exportTestToFlashcards = (test: TestItem, onlyIndices?: number[]) => {
    const targetQuestions =
      onlyIndices && onlyIndices.length > 0
        ? test.questions.filter((_, idx) => onlyIndices.includes(idx))
        : test.questions;

    if (targetQuestions.length === 0) return;

    const existingQuestions = new Set(state.flashcards.map((f) => f.q.trim().toLowerCase()));
    const subjShort = test.discipline.includes("баз даних")
      ? "БД"
      : test.discipline.includes("Інформатика")
        ? "Інформатика"
        : "WEB";

    const baseId = Date.now();
    const newCards = targetQuestions
      .filter((q) => !existingQuestions.has(q.q.trim().toLowerCase()))
      .map((q, idx) => ({
        id: baseId + idx,
        q: q.q.trim(),
        a: `${q.opts[q.correct]}${q.explanation ? ` — ${q.explanation}` : ""}`,
        subject: subjShort,
        hint: `Із тесту «${test.title}»`,
      }));

    if (newCards.length === 0) {
      showToast("Усі ці питання вже є у вашій колоді флеш-карток", "info");
      return;
    }

    updateState((prev) => ({
      ...prev,
      flashcards: [...prev.flashcards, ...newCards],
    }));
    showToast(`Додано флеш-карток до колоди: ${newCards.length}`, "success");
  };

  const triggerPrint = (target: "quiz-review" | "group-results") => {
    setPrintMode(target);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintMode("none"), 300);
    }, 60);
  };

  const startQuiz = (assignment: TestAssignment | null, test: TestItem) => {
    setAnswers({});
    setCurrentQIdx(0);
    setQuizReview(null);
    setAiExplain(null);
    setSecondsLeft(test.duration * 60);
    setActiveRun({ assignment, test });
  };

  const finishStudentQuiz = () => {
    if (!activeRun) return;
    const { assignment, test } = activeRun;
    let correctCount = 0;
    test.questions.forEach((q, idx) => {
      if (answers[idx] === q.correct) correctCount++;
    });
    const pct = Math.round((correctCount / Math.max(1, test.questions.length)) * 100);
    if (assignment) {
      submitTestAttempt(assignment.id, pct);
    } else {
      showToast(`Тренувальний тест завершено: ${pct}/100`, "success");
    }
    setQuizReview({
      test,
      answers: { ...answers },
      pct,
      correctCount,
      completedAt: new Date().toLocaleString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      isPractice: !assignment,
    });
    setActiveRun(null);
  };

  const finishQuizRef = useRef(finishStudentQuiz);
  finishQuizRef.current = finishStudentQuiz;

  useEffect(() => {
    if (!activeRun) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setTimeout(() => finishQuizRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeRun]);

  const explainMistakesWithAi = async () => {
    if (!quizReview) return;
    const wrong = quizReview.test.questions
      .map((q, idx) => ({ q, idx, chosen: quizReview.answers[idx] }))
      .filter((item) => item.chosen !== item.q.correct);

    const promptText =
      wrong.length === 0
        ? `Я склав(ла) тест «${quizReview.test.title}» на 100%! Дай 3 короткі поради, що поглибити далі з теми «${quizReview.test.discipline}».`
        : `Поясни лаконічно українською мовою помилки у тесті «${quizReview.test.title}» (${quizReview.test.discipline}):\n` +
          wrong
            .map(
              (w) =>
                `- Питання: ${w.q.q}\n  Моя відповідь: ${
                  w.chosen !== undefined ? w.q.opts[w.chosen] : "не обрано"
                }\n  Правильна відповідь: ${w.q.opts[w.q.correct]}`
            )
            .join("\n");

    setAiExplainLoading(true);
    setAiExplain(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "assistant",
          tone: "motivational",
          lang: state.lang,
          prompt: promptText,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        "Помилка ШІ-пояснення"
      );
      setAiExplain(String(data.text || ""));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Не вдалося отримати пояснення ШІ", "error");
    } finally {
      setAiExplainLoading(false);
    }
  };

  const openCreateNewTest = () => {
    setEditingTestId(null);
    setTitle("");
    setDiscipline(activeTeacher.disciplines[0] || DISCIPLINES[0].title);
    setDuration(15);
    setQuestions([{ q: "", opts: ["", "", "", ""], correct: 0, explanation: "" }]);
    setAiTopicId("");
    setAiTopic("");
    setAiSourceNotes("");
    setCreateOpen(true);
  };

  const openEditTest = (test: TestItem) => {
    setEditingTestId(test.id);
    setTitle(test.title);
    setDiscipline(test.discipline);
    setDuration(test.duration);
    setQuestions(
      test.questions.map((q) => ({
        q: q.q,
        opts: [...q.opts, "", "", "", ""].slice(0, 4),
        correct: q.correct,
        explanation: q.explanation || "",
      }))
    );
    setCreateOpen(true);
  };

  const handleSaveTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Вкажіть назву тесту", "error");
      return;
    }
    const validQuestions: TestQuestion[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const filled = q.opts.map((o) => o.trim()).filter(Boolean);
      if (!q.q.trim() || filled.length < 2) {
        showToast(`Питання ${i + 1}: заповніть текст і щонайменше 2 варіанти`, "error");
        return;
      }
      validQuestions.push({
        q: q.q.trim(),
        opts: filled,
        correct: Math.min(q.correct, filled.length - 1),
        ...(q.explanation?.trim() ? { explanation: q.explanation.trim() } : {}),
      });
    }

    if (editingTestId) {
      updateState((prev) => ({
        ...prev,
        tests: prev.tests.map((t) =>
          t.id === editingTestId
            ? {
                ...t,
                title: title.trim(),
                discipline,
                duration: Math.max(1, duration),
                questions: validQuestions,
              }
            : t
        ),
      }));
      showToast("Зміни у тесті збережено", "success");
    } else {
      createTest({
        id: `t-${Date.now()}`,
        title: title.trim(),
        discipline,
        duration: Math.max(1, duration),
        questions: validQuestions,
      });
    }

    setCreateOpen(false);
    setEditingTestId(null);
  };

  const generateTestWithAi = async (forStudentPractice: boolean) => {
    const targetDisc = forStudentPractice ? practiceDiscipline : discipline;
    const pickedTopic = state.topics.find((t) => t.id === aiTopicId);
    const topicText =
      aiTopic.trim() || pickedTopic?.title || (!forStudentPractice ? title.trim() : "") || targetDisc;
    const notesBlock = aiSourceNotes.trim()
      ? `\nОпорний конспект / матеріал для формування запитань:\n${aiSourceNotes.trim().slice(0, 2600)}`
      : pickedTopic?.desc
        ? `\nОпис теми з програми: ${pickedTopic.desc}`
        : "";

    setAiGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "test_json",
          lang: state.lang,
          prompt: `Створи тест з ${aiQCount} запитань рівня складності «${aiDifficulty}» для студентів коледжу з дисципліни «${targetDisc}» на тему «${topicText}». Кожне питання повинно мати 4 варіанти відповіді, індекс правильного (0–3) та пояснення (explanation).${notesBlock}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        "Помилка ШІ-генерації"
      );
      const parsed = parseGeneratedTest(String(data.text || ""));

      if (forStudentPractice) {
        const practiceTest: TestItem = {
          id: `practice-${Date.now()}`,
          title: parsed.title,
          discipline: targetDisc,
          duration: parsed.duration,
          questions: parsed.questions,
        };
        setStudentPracticeOpen(false);
        startQuiz(null, practiceTest);
        showToast(`Тренувальний тест готовий (${parsed.questions.length} питань)`, "success");
      } else {
        if (!title.trim()) {
          setTitle(parsed.title);
        }
        setDuration(parsed.duration);
        setQuestions(parsed.questions);
        showToast(`ШІ згенерував ${parsed.questions.length} запитань із поясненнями`, "success");
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Не вдалося згенерувати тест", "error");
    } finally {
      setAiGenerating(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Filtered Tests (Teacher)
  const filteredTeacherTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.tests.filter((t) => {
      if (disciplineFilter !== "Усі" && t.discipline !== disciplineFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.discipline.toLowerCase().includes(q) ||
        t.questions.some((item) => item.q.toLowerCase().includes(q))
      );
    });
  }, [state.tests, searchQuery, disciplineFilter]);

  // Teacher KPI Stats
  const teacherKpi = useMemo(() => {
    const totalTests = state.tests.length;
    const totalQuestions = state.tests.reduce((acc, t) => acc + t.questions.length, 0);
    const activeAssigns = state.assignments.length;
    const ratedAssigns = state.assignments.filter((a) => a.doneCount > 0 && a.avgScore > 0);
    const overallAvg =
      ratedAssigns.length > 0
        ? Math.round(ratedAssigns.reduce((s, a) => s + a.avgScore, 0) / ratedAssigns.length)
        : 0;
    return { totalTests, totalQuestions, activeAssigns, overallAvg };
  }, [state.tests, state.assignments]);

  // Student KPI & Assignments
  const studentGroup = state.currentUser?.group || "K-31";
  const studentId =
    state.currentUser && typeof state.currentUser.id === "number"
      ? state.currentUser.id
      : 105;

  const relevantAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.assignments.filter((a) => {
      if (a.targetVal !== studentGroup && a.targetType !== "all") return false;
      const test = state.tests.find((t) => t.id === a.testId);
      if (!test) return false;
      if (disciplineFilter !== "Усі" && test.discipline !== disciplineFilter) return false;
      if (!q) return true;
      return test.title.toLowerCase().includes(q) || test.discipline.toLowerCase().includes(q);
    });
  }, [state.assignments, state.tests, studentGroup, disciplineFilter, searchQuery]);

  const studentKpi = useMemo(() => {
    const total = state.assignments.filter(
      (a) => a.targetVal === studentGroup || a.targetType === "all"
    ).length;
    const completed = state.assignments.filter(
      (a) => (a.targetVal === studentGroup || a.targetType === "all") && a.completedBy?.[studentId]
    );
    const avg =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, a) => sum + (a.completedBy?.[studentId]?.score || 0), 0) /
              completed.length
          )
        : 0;
    return {
      total,
      done: completed.length,
      pending: Math.max(0, total - completed.length),
      avg,
    };
  }, [state.assignments, studentGroup, studentId]);

  const sectionSwitcher = (
    <div className="no-print flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setViewTab("default")}
          className={`academic-tab-btn px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
            viewTab === "default"
              ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>
            {mode === "teacher"
              ? isEn
                ? "Quiz Builder & Assignments"
                : "Конструктор і призначені тести"
              : isEn
                ? "Assigned Quizzes & AI Practice"
                : "Призначені тести та ШІ-самотест"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setViewTab("web-module")}
          className={`academic-tab-btn px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
            viewTab === "web-module"
              ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>
            {isEn
              ? "Web Design Testing & Analytics"
              : "Модуль тестування WEB та аналітика"}
          </span>
        </button>
      </div>
    </div>
  );

  if (viewTab === "web-module") {
    return (
      <div className="space-y-5">
        {sectionSwitcher}
        <WebDesignTestingModule mode={mode} />
      </div>
    );
  }

  if (mode === "teacher") {
    return (
      <div className="space-y-6">
        {sectionSwitcher}
        {/* Main Interactive View (hidden when printing group-results modal) */}
        <div className={printMode === "group-results" ? "no-print space-y-6" : "space-y-6"}>
          {/* Editorial Header */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Кафедральний банк тестових завдань
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                Конструктор тестів та оцінювання
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Генеруйте тести через ШІ з тем курсу, додавайте пояснення, конвертуйте у флеш-картки та друкуйте зведені результати.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openCreateNewTest}
                className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Новий тест / ШІ-генерація</span>
              </button>
            </div>
          </div>

          {/* Full-width 4-Column Editorial KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Усього тестів</div>
              <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                {teacherKpi.totalTests}
              </div>
            </div>
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Запитань у банку</div>
              <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
                {teacherKpi.totalQuestions}
              </div>
            </div>
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Видач групам</div>
              <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                {teacherKpi.activeAssigns}
              </div>
            </div>
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Середній результат</div>
              <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                {teacherKpi.overallAvg > 0 ? `${teacherKpi.overallAvg} / 100` : "—"}
              </div>
            </div>
          </div>

          {/* Search & Discipline Filter Bar */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Пошук за назвою тесту, дисципліною або питанням…"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                {disciplinesList.map((disc) => (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => setDisciplineFilter(disc)}
                    className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      disciplineFilter === disc
                        ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {disc.length > 22 ? `${disc.slice(0, 20)}…` : disc}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Test Cards Grid */}
          {filteredTeacherTests.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
              <FileCheck2 className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Тестів за вказаним фільтром не знайдено
              </div>
              <button
                type="button"
                onClick={openCreateNewTest}
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Створити або згенерувати тест</span>
              </button>
            </div>
          ) : (
            <div
              key={disciplineFilter}
              className="subtab-fade-in stagger-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {filteredTeacherTests.map((test) => {
                const assigned = state.assignments.filter((a) => a.testId === test.id);
                const explainedCount = test.questions.filter((q) => Boolean(q.explanation)).length;
                return (
                  <article
                    key={test.id}
                    className="editorial-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate font-medium">{test.discipline}</span>
                        <span className="font-mono tabular-nums shrink-0 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {test.duration} хв
                        </span>
                      </div>

                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                        {test.title}
                      </h3>

                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Питань: <strong className="text-slate-800 dark:text-slate-200">{test.questions.length}</strong>
                        {" · "}
                        Пояснень: <strong className="text-slate-800 dark:text-slate-200">{explainedCount}</strong>
                        {" · "}
                        Видач: <strong className="text-slate-800 dark:text-slate-200">{assigned.length}</strong>
                      </div>

                      {assigned.length > 0 && (
                        <div className="pt-2 border-t border-stone-100 dark:border-slate-800 space-y-1">
                          {assigned.map((a) => {
                            const gCode =
                              state.groups.find((g) => g.key === a.targetVal)?.code ?? a.targetVal;
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => setResultsTarget({ test, assignment: a })}
                                className="w-full text-left text-xs text-emerald-700 dark:text-emerald-400 hover:underline flex items-center justify-between gap-2 tabular-nums"
                              >
                                <span className="truncate">
                                  Група {gCode} · до {a.deadline}
                                </span>
                                <span className="font-mono font-bold shrink-0">
                                  здали {a.doneCount}
                                  {a.doneCount > 0 ? ` (${a.avgScore})` : ""} →
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewTest(test)}
                        aria-label="Переглянути питання"
                        title="Переглянути питання"
                        className="p-2 rounded-xl border border-stone-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTest(test)}
                        aria-label="Редагувати тест"
                        title="Редагувати тест"
                        className="p-2 rounded-xl border border-stone-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => exportTestToFlashcards(test)}
                        aria-label="Експортувати у флеш-картки"
                        title="Експортувати запитання у флеш-картки"
                        className="p-2 rounded-xl border border-stone-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                      >
                        <Layers className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAssignTargetTest(test);
                          setAssignGroup(state.selectedGroup);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Призначити</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTest(test.id)}
                        aria-label="Видалити тест"
                        title="Видалити тест"
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Teacher Question Preview Modal */}
        {previewTest && (
          <div
            className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setPreviewTest(null)}
          >
            <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-2xl w-full border border-stone-200 dark:border-slate-700 p-6 space-y-4 max-h-[88vh] flex flex-col text-xs shadow-2xl">
              <div className="flex justify-between items-start gap-4 border-b border-stone-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {previewTest.title}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {previewTest.discipline} · {previewTest.duration} хв · {previewTest.questions.length} питань
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportTestToFlashcards(previewTest)}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-bold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>У флеш-картки</span>
                  </button>
                  <button type="button" onClick={() => setPreviewTest(null)} aria-label="Закрити">
                    <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                {previewTest.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-800/70 border border-stone-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="font-bold text-sm">
                      {idx + 1}. {q.q}
                    </div>
                    <ul className="space-y-1">
                      {q.opts.map((o, oIdx) => (
                        <li
                          key={oIdx}
                          className={`px-2.5 py-1.5 rounded-lg ${
                            oIdx === q.correct
                              ? "bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-bold"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {oIdx === q.correct ? "✓ " : "• "}
                          {o}
                        </li>
                      ))}
                    </ul>
                    {q.explanation && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 border-t border-stone-200 dark:border-slate-700">
                        <strong>Пояснення:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Create / Edit Test + AI Studio Modal */}
        {createOpen && (
          <div
            className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setCreateOpen(false)}
          >
            <form
              onSubmit={handleSaveTest}
              className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-2xl w-full border border-stone-200 dark:border-slate-700 p-6 space-y-4 max-h-[92vh] flex flex-col text-xs shadow-2xl"
            >
              <div className="flex justify-between items-center border-b border-stone-200 dark:border-slate-800 pb-3">
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {editingTestId ? "Редагувати тест" : "Конструктор нового тесту"}
                </h3>
                <button type="button" onClick={() => setCreateOpen(false)} aria-label="Закрити">
                  <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-4 pr-1 flex-1 custom-scrollbar">
                {/* Basic Info */}
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Назва тесту
                    </label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Напр.: Тест 3. Семантика HTML5"
                      className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Дисципліна
                    </label>
                    <select
                      value={discipline}
                      onChange={(e) => {
                        setDiscipline(e.target.value);
                        setAiTopicId("");
                      }}
                      className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d.id} value={d.title}>
                          {d.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Хвилин
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                {/* Enhanced AI Generator Studio */}
                <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>ШІ-генератор запитань із тем та конспекту</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={aiDifficulty}
                        onChange={(e) => setAiDifficulty(e.target.value as QuizDifficulty)}
                        aria-label="Складність тесту"
                        className="px-2.5 py-1 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-[11px]"
                      >
                        <option value="базовий">Базовий</option>
                        <option value="середній">Середній</option>
                        <option value="профільний">Профільний</option>
                      </select>
                      <select
                        value={aiQCount}
                        onChange={(e) => setAiQCount(Number(e.target.value))}
                        aria-label="Кількість запитань для ШІ"
                        className="px-2.5 py-1 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-[11px] tabular-nums"
                      >
                        <option value={3}>3 питання</option>
                        <option value={5}>5 питань</option>
                        <option value={8}>8 питань</option>
                        <option value={10}>10 питань</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={aiTopicId}
                      onChange={(e) => {
                        setAiTopicId(e.target.value);
                        const found = state.topics.find((t) => t.id === e.target.value);
                        if (found) setAiTopic(found.title);
                      }}
                      className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl text-slate-900 dark:text-white"
                    >
                      <option value="">Обрати тему з навчального плану…</option>
                      {topicsForSelectedDiscipline.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={aiTopic}
                      onChange={(e) => setAiTopic(e.target.value)}
                      placeholder="Або власна тема (напр.: SQL JOIN, CSS Grid)…"
                      className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={aiSourceNotes}
                    onChange={(e) => setAiSourceNotes(e.target.value)}
                    placeholder="Опціонально: вставте фрагмент конспекту, лекції чи коду — ШІ складе запитання саме за цим матеріалом…"
                    className="w-full bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl text-slate-900 dark:text-white"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={() => void generateTestWithAi(false)}
                      className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{aiGenerating ? "Генерую питання…" : "Згенерувати питання з ШІ"}</span>
                    </button>
                  </div>
                </div>

                {/* Manual / Editable Question Cards */}
                {questions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-center justify-between font-bold text-blue-700 dark:text-blue-400">
                      <span className="tabular-nums">Питання {qIdx + 1}</span>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                          }
                          className="text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          Видалити
                        </button>
                      )}
                    </div>
                    <input
                      value={q.q}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIdx ? { ...item, q: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Текст запитання"
                      className="w-full bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 p-2 rounded-lg text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.opts.map((opt, oIdx) => (
                        <label key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`q-cor-${qIdx}`}
                            checked={q.correct === oIdx}
                            onChange={() =>
                              setQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === qIdx ? { ...item, correct: oIdx } : item
                                )
                              )
                            }
                            className="accent-emerald-600 shrink-0"
                          />
                          <input
                            value={opt}
                            onChange={(e) =>
                              setQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== qIdx) return item;
                                  const nextOpts = [...item.opts];
                                  nextOpts[oIdx] = e.target.value;
                                  return { ...item, opts: nextOpts };
                                })
                              )
                            }
                            placeholder={`Варіант ${oIdx + 1}`}
                            className="flex-1 bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 p-2 rounded-lg text-slate-900 dark:text-white"
                          />
                        </label>
                      ))}
                    </div>
                    <input
                      value={q.explanation || ""}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIdx ? { ...item, explanation: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Методичне пояснення правильної відповіді (опціонально)"
                      className="w-full bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 p-2 rounded-lg text-slate-700 dark:text-slate-300 text-[11px]"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      { q: "", opts: ["", "", "", ""], correct: 0, explanation: "" },
                    ])
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-stone-300 dark:border-slate-600 font-bold text-slate-600 dark:text-slate-300 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400"
                >
                  + Додати питання вручну
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 font-bold"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {editingTestId ? "Оновити тест" : "Зберегти тест"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Assign Test Modal */}
        {assignTargetTest && (
          <div
            className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setAssignTargetTest(null)}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                assignTestToGroup(assignTargetTest.id, assignGroup, assignDeadline);
                setAssignTargetTest(null);
              }}
              className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-sm w-full border border-stone-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
            >
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Призначити: {assignTargetTest.title}
              </h3>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Група
                </label>
                <select
                  value={assignGroup}
                  onChange={(e) => setAssignGroup(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  {state.groups.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дедлайн
                </label>
                <input
                  value={assignDeadline}
                  onChange={(e) => setAssignDeadline(e.target.value)}
                  className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignTargetTest(null)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 font-bold"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Видати групі
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Assignment Results Breakdown Modal + Printable PDF Protocol */}
        {resultsTarget && (
          <>
            <div
              className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
              onMouseDown={(e) => e.target === e.currentTarget && setResultsTarget(null)}
            >
              <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-xl w-full border border-stone-200 dark:border-slate-700 p-6 space-y-4 max-h-[88vh] flex flex-col text-xs shadow-2xl">
                <div className="flex justify-between items-start gap-3 border-b border-stone-200 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      Результати тесту: {resultsTarget.test.title}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      Група{" "}
                      {state.groups.find((g) => g.key === resultsTarget.assignment.targetVal)?.code ??
                        resultsTarget.assignment.targetVal}{" "}
                      · Дедлайн: {resultsTarget.assignment.deadline} · Середній бал:{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {resultsTarget.assignment.avgScore || "—"}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerPrint("group-results")}
                      className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Друк / PDF</span>
                    </button>
                    <button type="button" onClick={() => setResultsTarget(null)} aria-label="Закрити">
                      <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto space-y-2 custom-scrollbar pr-1">
                  {(state.studentsData[resultsTarget.assignment.targetVal] ?? []).map((st) => {
                    const attempt = resultsTarget.assignment.completedBy?.[st.id];
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/40"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{st.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{st.book}</div>
                        </div>
                        {attempt ? (
                          <div className="text-right">
                            <div className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {attempt.score} / 100 ({getEctsGrade(attempt.score).letter} · {toFiveScale(attempt.score)})
                            </div>
                            <div className="text-[10px] text-slate-400 tabular-nums">
                              {attempt.completedAt}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            Ще не складав
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {printMode === "group-results" && (
              <div className="hidden print:block printable-area bg-white text-slate-900 p-6 space-y-4">
                <div className="text-center border-b border-slate-300 pb-3">
                  <p className="text-xs font-bold uppercase text-slate-600">
                    ВСП «Стрийський фаховий коледж ЛНУП»
                  </p>
                  <h2 className="text-lg font-bold mt-1">
                    Протокол результатів онлайн-тестування
                  </h2>
                  <p className="text-xs text-slate-700 mt-1">
                    Тест: <strong>{resultsTarget.test.title}</strong> · Дисципліна:{" "}
                    <strong>{resultsTarget.test.discipline}</strong> · Група:{" "}
                    <strong>
                      {state.groups.find((g) => g.key === resultsTarget.assignment.targetVal)?.code ??
                        resultsTarget.assignment.targetVal}
                    </strong>
                  </p>
                </div>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-2 py-1.5 text-center">№</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-left">Студент</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center">Залікова</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center">Бал (100)</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center">5-бал / ECTS</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center">Дата здачі</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(state.studentsData[resultsTarget.assignment.targetVal] ?? []).map((st, idx) => {
                      const attempt = resultsTarget.assignment.completedBy?.[st.id];
                      return (
                        <tr key={st.id}>
                          <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-semibold">{st.name}</td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                            {st.book}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-bold tabular-nums">
                            {attempt ? attempt.score : "—"}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center">
                            {attempt ? `${toFiveScale(attempt.score)} (${getEctsGrade(attempt.score).letter})` : "Н/А"}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                            {attempt ? attempt.completedAt : "Не складено"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="pt-4 flex justify-between text-xs text-slate-600">
                  <span>Сформовано: {new Date().toLocaleDateString("uk-UA")}</span>
                  <span>Викладач: ______________________ {getShortTeacherName(activeTeacher.name)}</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // Student Tests & Self-Practice Mode
  return (
    <div className="space-y-6">
      {sectionSwitcher}
      <div className={printMode === "quiz-review" ? "no-print space-y-6" : "space-y-6"}>
        {/* Editorial Student Header */}
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Група {studentGroup} · Інтерактивне тестування
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
              Мої тести та тренування
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Складайте призначені контрольні роботи або запускайте персональний ШІ-тест за будь-якою темою з миттєвим розбором.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStudentPracticeOpen((v) => !v)}
            className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>ШІ-самотест за темою</span>
          </button>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Призначено тестів</div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {studentKpi.total}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Успішно пройдено</div>
            <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
              {studentKpi.done}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Очікують виконання</div>
            <div className="font-mono text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
              {studentKpi.pending}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Мій середній бал</div>
            <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
              {studentKpi.avg > 0 ? `${studentKpi.avg} / 100` : "—"}
            </div>
          </div>
        </div>

        {/* Student AI Practice Generator Drawer */}
        {studentPracticeOpen && (
          <div className="accordion-fade-in rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-slate-900 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>ШІ-генератор тренувального тесту (без впливу на журнал)</span>
              </div>
              <button
                type="button"
                onClick={() => setStudentPracticeOpen(false)}
                aria-label="Закрити панель тренування"
              >
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={practiceDiscipline}
                onChange={(e) => {
                  setPracticeDiscipline(e.target.value);
                  setAiTopicId("");
                }}
                className="bg-white dark:bg-slate-950 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d.id} value={d.title}>
                    {d.title}
                  </option>
                ))}
              </select>
              <select
                value={aiTopicId}
                onChange={(e) => {
                  setAiTopicId(e.target.value);
                  const found = state.topics.find((t) => t.id === e.target.value);
                  if (found) setAiTopic(found.title);
                }}
                className="bg-white dark:bg-slate-950 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl"
              >
                <option value="">Тема з курсу…</option>
                {topicsForSelectedDiscipline.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Або своя тема (напр.: CSS Flexbox, JOIN)…"
                className="bg-white dark:bg-slate-950 border border-stone-300 dark:border-slate-700 px-3 py-2 rounded-xl"
              />
              <div className="flex gap-2">
                <select
                  value={aiQCount}
                  onChange={(e) => setAiQCount(Number(e.target.value))}
                  aria-label="Кількість запитань"
                  className="bg-white dark:bg-slate-950 border border-stone-300 dark:border-slate-700 px-2.5 py-2 rounded-xl font-bold tabular-nums"
                >
                  <option value={3}>3 пит.</option>
                  <option value={5}>5 пит.</option>
                  <option value={8}>8 пит.</option>
                </select>
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={() => void generateTestWithAi(true)}
                  className="flex-1 px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-60 whitespace-nowrap"
                >
                  {aiGenerating ? "Готую…" : "Почати тест"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Знайти тест за назвою або дисципліною…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
            {disciplinesList.map((disc) => (
              <button
                key={disc}
                type="button"
                onClick={() => setDisciplineFilter(disc)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  disciplineFilter === disc
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {disc.length > 22 ? `${disc.slice(0, 20)}…` : disc}
              </button>
            ))}
          </div>
        </div>

        {/* Assigned Tests Grid */}
        <div
          key={disciplineFilter}
          className="subtab-fade-in stagger-grid grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {relevantAssignments.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3 text-xs text-slate-500">
              <p>Для вашої групи немає призначених тестів за цим фільтром.</p>
              <button
                type="button"
                onClick={() => setStudentPracticeOpen(true)}
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Запустити ШІ-самотест</span>
              </button>
            </div>
          ) : (
            relevantAssignments.map((assign) => {
              const test = state.tests.find((t) => t.id === assign.testId);
              if (!test) return null;
              const prevResult = assign.completedBy?.[studentId];
              return (
                <article
                  key={assign.id}
                  className="editorial-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate font-medium">{test.discipline}</span>
                      <span className="text-rose-700 dark:text-rose-400 font-semibold shrink-0 tabular-nums">
                        До {assign.deadline}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      {test.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Запитань: <strong className="text-slate-800 dark:text-slate-200">{test.questions.length}</strong>
                      {" · "}
                      Ліміт часу: <strong className="text-slate-800 dark:text-slate-200">{test.duration} хв</strong>
                    </p>
                    {prevResult && (
                      <div className="mt-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center justify-between gap-2 tabular-nums">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          Оцінка: {prevResult.score} / 100 ({getEctsGrade(prevResult.score).letter})
                        </span>
                        <span className="text-[11px] opacity-80">{prevResult.completedAt}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startQuiz(assign, test)}
                    className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{prevResult ? "Пройти повторно" : "Розпочати тестування"}</span>
                  </button>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Live Quiz Runner Modal (with Question Navigator + Step/List Toggle) */}
      {activeRun && (
        <div className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-3xl w-full border border-stone-200 dark:border-slate-700 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 bg-slate-950 text-white space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base sm:text-lg text-amber-400">
                    {activeRun.test.title}
                  </h3>
                  <p className="text-xs text-slate-300 tabular-nums">
                    {activeRun.test.discipline} · Відповідей: {Object.keys(answers).length} з{" "}
                    {activeRun.test.questions.length}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setQuizLayout("step")}
                      className={`academic-tab-btn px-2.5 py-1 rounded-md font-semibold ${
                        quizLayout === "step" ? "bg-slate-700 text-white" : "text-slate-400"
                      }`}
                    >
                      По одному
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizLayout("list")}
                      className={`academic-tab-btn px-2.5 py-1 rounded-md font-semibold ${
                        quizLayout === "list" ? "bg-slate-700 text-white" : "text-slate-400"
                      }`}
                    >
                      Списком
                    </button>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold tabular-nums flex items-center gap-1.5 ${
                      secondsLeft <= 60 ? "bg-rose-600 text-white" : "bg-slate-800 text-amber-300"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {formatTimer(secondsLeft)}
                  </span>
                  <button type="button" onClick={() => setActiveRun(null)} aria-label="Скасувати тест">
                    <X className="w-5 h-5 text-slate-400 hover:text-white" />
                  </button>
                </div>
              </div>

              {/* Numbered Question Navigator */}
              <div className="flex flex-wrap items-center gap-1.5">
                {activeRun.test.questions.map((_, idx) => {
                  const answered = answers[idx] !== undefined;
                  const isCur = quizLayout === "step" && currentQIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setQuizLayout("step");
                        setCurrentQIdx(idx);
                      }}
                      className={`w-7 h-7 rounded-lg font-mono text-xs font-bold tabular-nums transition-colors ${
                        isCur
                          ? "bg-amber-400 text-slate-950"
                          : answered
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              key={`${quizLayout}-${quizLayout === "step" ? currentQIdx : "all"}`}
              className="subtab-fade-in p-5 overflow-y-auto space-y-4 flex-1 custom-scrollbar text-xs"
            >
              {(quizLayout === "step"
                ? [
                    {
                      q: activeRun.test.questions[currentQIdx],
                      qIdx: currentQIdx,
                    },
                  ]
                : activeRun.test.questions.map((q, qIdx) => ({ q, qIdx }))
              ).map(({ q, qIdx }) => (
                <div
                  key={qIdx}
                  className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 space-y-3"
                >
                  <div className="font-bold text-sm sm:text-base leading-snug">
                    <span className="font-mono text-blue-700 dark:text-blue-400 mr-1.5">
                      {qIdx + 1}.
                    </span>
                    {q.q}
                  </div>
                  <div className="space-y-2">
                    {q.opts.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          answers[qIdx] === oIdx
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40"
                            : "border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz-q-${qIdx}`}
                          checked={answers[qIdx] === oIdx}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className="accent-blue-600 shrink-0"
                        />
                        <span className="text-xs sm:text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 bg-stone-50 dark:bg-slate-950 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              {quizLayout === "step" ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentQIdx === 0}
                    onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 font-bold flex items-center gap-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Назад
                  </button>
                  <button
                    type="button"
                    disabled={currentQIdx >= activeRun.test.questions.length - 1}
                    onClick={() =>
                      setCurrentQIdx((i) =>
                        Math.min(activeRun.test.questions.length - 1, i + 1)
                      )
                    }
                    className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 font-bold flex items-center gap-1 disabled:opacity-40"
                  >
                    Далі
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-slate-500">Перевірте відповіді перед завершенням</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveRun(null)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 font-bold"
                >
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={finishStudentQuiz}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Завершити та оцінити
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Instant Assessment Review & Printable PDF Result Card */}
      {quizReview && (
        <>
          <div
            className="backdrop-fade-in no-print fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setQuizReview(null)}
          >
            <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-3xl w-full border border-stone-200 dark:border-slate-700 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
              <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base sm:text-lg text-amber-400">
                    Миттєвий результат: {quizReview.test.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                    Оцінка: <strong className="text-white">{quizReview.pct} / 100</strong> · 5-бальна:{" "}
                    {toFiveScale(quizReview.pct)} · ECTS: {getEctsGrade(quizReview.pct).letter} · Правильних:{" "}
                    {quizReview.correctCount} з {quizReview.test.questions.length}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerPrint("quiz-review")}
                    className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Друк / PDF</span>
                  </button>
                  <button type="button" onClick={() => setQuizReview(null)} aria-label="Закрити">
                    <X className="w-5 h-5 text-slate-400 hover:text-white" />
                  </button>
                </div>
              </div>

              <div className="p-5 overflow-y-auto space-y-3 flex-1 custom-scrollbar text-xs">
                {quizReview.test.questions.map((q, qIdx) => {
                  const chosen = quizReview.answers[qIdx];
                  const isOk = chosen === q.correct;
                  return (
                    <div
                      key={qIdx}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        isOk
                          ? "border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/20"
                          : "border-rose-200 dark:border-rose-800/60 bg-rose-50/60 dark:bg-rose-950/20"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 font-bold text-sm">
                        <span>
                          {qIdx + 1}. {q.q}
                        </span>
                        {isOk ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        Ваша відповідь:{" "}
                        <strong>{chosen !== undefined ? q.opts[chosen] : "Не обрано"}</strong>
                      </div>
                      {!isOk && (
                        <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                          Правильна відповідь: {q.opts[q.correct]}
                        </div>
                      )}
                      {q.explanation && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 border-t border-black/10 dark:border-white/10">
                          <strong>Пояснення:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}

                {aiExplain && (
                  <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 border border-blue-200 dark:border-slate-700 space-y-2">
                    <div className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Детальне пояснення від ШІ-тьютора</span>
                    </div>
                    <RichText text={aiExplain} surface="light" />
                  </div>
                )}
              </div>

              <div className="px-5 py-3 bg-stone-50 dark:bg-slate-950 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={explainMistakesWithAi}
                    disabled={aiExplainLoading}
                    className="px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiExplainLoading ? "Готую…" : "Пояснити помилки з ШІ"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const wrongIndices = quizReview.test.questions
                        .map((q, idx) => (quizReview.answers[idx] !== q.correct ? idx : -1))
                        .filter((idx) => idx >= 0);
                      exportTestToFlashcards(
                        quizReview.test,
                        wrongIndices.length > 0 ? wrongIndices : undefined
                      );
                    }}
                    className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>У флеш-картки</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const wrongList = quizReview.test.questions
                        .map((q, idx) => ({ q, chosen: quizReview.answers[idx] }))
                        .filter((x) => x.chosen !== x.q.correct)
                        .map((x) => x.q.q);
                      const prompt = wrongList.length
                        ? `Я щойно склав(ла) тест «${quizReview.test.title}» на ${quizReview.pct}/100. Ось питання, де виникли помилки: ${wrongList.join("; ")}. Допоможи розібрати кожне з них у діалозі.`
                        : `Я склав(ла) тест «${quizReview.test.title}» на 100/100! Запропонуй наступну складнішу тему з дисципліни «${quizReview.test.discipline}».`;
                      setQuizReview(null);
                      openTutorWithPrompt({
                        discipline: quizReview.test.discipline,
                        mode: "student_tutor",
                        initialPrompt: prompt,
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold flex items-center gap-1.5"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>В ШІ-тьютор</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setQuizReview(null)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold"
                >
                  Готово
                </button>
              </div>
            </div>
          </div>

          {/* Printable Student Quiz PDF Result Sheet */}
          {printMode === "quiz-review" && (
            <div className="hidden print:block printable-area bg-white text-slate-900 p-6 space-y-4">
              <div className="text-center border-b border-slate-300 pb-3">
                <p className="text-xs font-bold uppercase text-slate-600">
                  ВСП «Стрийський фаховий коледж ЛНУП»
                </p>
                <h2 className="text-lg font-bold mt-1">
                  Сертифікований звіт результатів тестування
                </h2>
                <p className="text-xs text-slate-700 mt-1">
                  Студент: <strong>{state.currentUser?.name || "Студент ЛНУП"}</strong> · Група:{" "}
                  <strong>{studentGroup}</strong> · Дата: <strong>{quizReview.completedAt}</strong>
                </p>
                <p className="text-xs text-slate-700">
                  Тест: <strong>{quizReview.test.title}</strong> ({quizReview.test.discipline})
                  {quizReview.isPractice ? " · Тренувальний режим" : ""}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center border border-slate-300 rounded-lg p-3">
                <div>
                  <div className="text-[11px] text-slate-500">Бал (100-бальна)</div>
                  <div className="text-lg font-bold tabular-nums">{quizReview.pct} / 100</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Національна / ECTS</div>
                  <div className="text-lg font-bold">
                    {toFiveScale(quizReview.pct)} · {getEctsGrade(quizReview.pct).letter}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Правильних відповідей</div>
                  <div className="text-lg font-bold tabular-nums">
                    {quizReview.correctCount} / {quizReview.test.questions.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {quizReview.test.questions.map((q, idx) => {
                  const chosen = quizReview.answers[idx];
                  const isOk = chosen === q.correct;
                  return (
                    <div key={idx} className="border border-slate-300 rounded-lg p-2.5 space-y-1">
                      <div className="font-bold">
                        {idx + 1}. {q.q} [{isOk ? "Вірно" : "Помилка"}]
                      </div>
                      <div>
                        Обрано: {chosen !== undefined ? q.opts[chosen] : "Не обрано"} · Вірна відповідь:{" "}
                        <strong>{q.opts[q.correct]}</strong>
                      </div>
                      {q.explanation && (
                        <div className="text-slate-600">Пояснення: {q.explanation}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
