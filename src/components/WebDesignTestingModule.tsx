import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import {
  WEB_BANK_QUESTIONS,
  WEB_TESTING_MODULES,
  WEB_TOPIC_META,
  type WebBankQuestion,
  type WebTopicKey,
} from "../data/webTestingBank";
import { getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { getEctsGrade, toFiveScale } from "../utils/grades";

const STORAGE_KEY = "lnup_web_testing_attempts_v1";
const TOPIC_KEYS: WebTopicKey[] = ["html5", "css-layout", "js-dom", "responsive-a11y"];

export interface WebTestingAttempt {
  id: string;
  moduleId: string;
  moduleTitleUa: string;
  moduleTitleEn: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  elapsedSec: number;
  topicBreakdown: Record<WebTopicKey, { correct: number; total: number }>;
  wrongQuestionIds: string[];
}

interface ActiveTestSession {
  moduleId: string;
  titleUa: string;
  titleEn: string;
  questions: WebBankQuestion[];
  answers: Record<string, number>;
  currentIndex: number;
  instantFeedback: boolean;
  startedAtMs: number;
}

function loadAttempts(): WebTestingAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WebTestingAttempt[]) : [];
  } catch {
    return [];
  }
}

function saveAttempts(list: WebTestingAttempt[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDuration(sec: number, isEn: boolean): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `${s}${isEn ? "s" : "с"}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function WebDesignTestingModule({ mode }: { mode: "teacher" | "student" }) {
  const { state, updateState, showToast, openTutorWithPrompt } = usePortal();
  const isEn = state.lang === "en";
  const activeTeacher = resolveActiveTeacherProfile(state);

  const [subTab, setSubTab] = useState<"testing" | "analytics">("testing");
  const [instantMode, setInstantMode] = useState(true);
  const [attempts, setAttempts] = useState<WebTestingAttempt[]>(() => loadAttempts());
  const [activeSession, setActiveSession] = useState<ActiveTestSession | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completedReview, setCompletedReview] = useState<{
    attempt: WebTestingAttempt;
    questions: WebBankQuestion[];
    answers: Record<string, number>;
  } | null>(null);
  const [printProtocol, setPrintProtocol] = useState(false);

  // Teacher group selector for class analytics
  const [analyticsGroupKey, setAnalyticsGroupKey] = useState<string>(state.selectedGroup || "K-31");

  useEffect(() => {
    saveAttempts(attempts);
  }, [attempts]);

  // Live elapsed timer during active test session
  useEffect(() => {
    if (!activeSession) return;
    setElapsedSec(0);
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - activeSession.startedAtMs) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSession?.startedAtMs]);

  // Aggregate personal analytics across attempts
  const analyticsSummary = useMemo(() => {
    const topicTotals: Record<WebTopicKey, { correct: number; total: number }> = {
      html5: { correct: 0, total: 0 },
      "css-layout": { correct: 0, total: 0 },
      "js-dom": { correct: 0, total: 0 },
      "responsive-a11y": { correct: 0, total: 0 },
    };
    const wrongIdSet = new Set<string>();
    let totalQ = 0;
    let totalCorrect = 0;
    let bestScore = 0;

    for (const att of attempts) {
      totalQ += att.totalQuestions;
      totalCorrect += att.correctCount;
      if (att.scorePct > bestScore) bestScore = att.scorePct;
      for (const key of TOPIC_KEYS) {
        const part = att.topicBreakdown?.[key];
        if (part) {
          topicTotals[key].correct += part.correct;
          topicTotals[key].total += part.total;
        }
      }
      for (const wid of att.wrongQuestionIds ?? []) {
        wrongIdSet.add(wid);
      }
    }

    const avgScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.scorePct, 0) / attempts.length)
        : 0;
    const accuracyPct = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;

    const topicList = TOPIC_KEYS.map((key) => {
      const stats = topicTotals[key];
      const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null;
      return {
        key,
        meta: WEB_TOPIC_META[key],
        correct: stats.correct,
        total: stats.total,
        pct,
      };
    });

    const weakestTopic =
      topicList
        .filter((t) => t.pct !== null && t.pct < 80)
        .sort((a, b) => (a.pct ?? 100) - (b.pct ?? 100))[0] ?? null;

    return {
      attemptsCount: attempts.length,
      avgScore,
      bestScore,
      accuracyPct,
      totalQ,
      totalCorrect,
      topicList,
      weakestTopic,
      missedQuestionIds: Array.from(wrongIdSet),
    };
  }, [attempts]);

  // Teacher / group analytics from gradebook studentsData for Web Technologies
  const groupAnalytics = useMemo(() => {
    const students = state.studentsData[analyticsGroupKey] ?? [];
    const webTopics = [
      { id: "top_1", labelUa: "HTML5 & Семантика", labelEn: "HTML5 & Semantics" },
      { id: "top_2", labelUa: "CSS Flexbox Layout", labelEn: "CSS Flexbox Layout" },
      { id: "top_3", labelUa: "CSS Grid & Responsive", labelEn: "CSS Grid & Responsive" },
    ];

    const studentAverages = students.map((st) => {
      const vals = webTopics
        .map((t) => st.scores[t.id])
        .filter((v): v is number => typeof v === "number" && v > 0);
      const avg = vals.length > 0 ? Math.round(vals.reduce((s, n) => s + n, 0) / vals.length) : 0;
      return { student: st, avg };
    });

    const activeAvgs = studentAverages.filter((s) => s.avg > 0).map((s) => s.avg);
    const groupAvg =
      activeAvgs.length > 0
        ? Math.round(activeAvgs.reduce((s, n) => s + n, 0) / activeAvgs.length)
        : 0;
    const passedCount = activeAvgs.filter((v) => v >= 60).length;
    const passRate = activeAvgs.length > 0 ? Math.round((passedCount / activeAvgs.length) * 100) : 0;
    const atRisk = studentAverages.filter((s) => s.avg > 0 && s.avg < 65);

    const ectsBuckets = { A: 0, BC: 0, DE: 0, FX: 0 };
    for (const v of activeAvgs) {
      if (v >= 90) ectsBuckets.A++;
      else if (v >= 74) ectsBuckets.BC++;
      else if (v >= 60) ectsBuckets.DE++;
      else ectsBuckets.FX++;
    }

    const topicBreakdown = webTopics.map((t) => {
      const vals = students
        .map((st) => st.scores[t.id])
        .filter((v): v is number => typeof v === "number" && v > 0);
      const avg = vals.length > 0 ? Math.round(vals.reduce((s, n) => s + n, 0) / vals.length) : null;
      return { ...t, avg, count: vals.length };
    });

    return {
      totalStudents: students.length,
      groupAvg,
      passRate,
      atRisk,
      ectsBuckets,
      topicBreakdown,
    };
  }, [state.studentsData, analyticsGroupKey]);

  const startModuleTest = (moduleId: string) => {
    const mod = WEB_TESTING_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    const pool =
      mod.topicFilter === "all"
        ? WEB_BANK_QUESTIONS
        : WEB_BANK_QUESTIONS.filter((q) => q.topic === mod.topicFilter);

    setCompletedReview(null);
    setSubTab("testing");
    setActiveSession({
      moduleId: mod.id,
      titleUa: mod.titleUa,
      titleEn: mod.titleEn,
      questions: pool,
      answers: {},
      currentIndex: 0,
      instantFeedback: instantMode,
      startedAtMs: Date.now(),
    });
  };

  const startMistakesDrill = () => {
    const missedSet = new Set(analyticsSummary.missedQuestionIds);
    let pool = WEB_BANK_QUESTIONS.filter((q) => missedSet.has(q.id));
    if (pool.length === 0 && analyticsSummary.weakestTopic) {
      pool = WEB_BANK_QUESTIONS.filter((q) => q.topic === analyticsSummary.weakestTopic!.key);
    }
    if (pool.length === 0) {
      showToast(
        isEn ? "No weak items detected yet — great work!" : "Поки що немає слабких питань — чудовий результат!",
        "info"
      );
      return;
    }
    setCompletedReview(null);
    setSubTab("testing");
    setActiveSession({
      moduleId: "drill-mistakes",
      titleUa: "Адаптивне відпрацювання помилок",
      titleEn: "Adaptive Weak-Topic & Mistakes Drill",
      questions: pool,
      answers: {},
      currentIndex: 0,
      instantFeedback: true,
      startedAtMs: Date.now(),
    });
  };

  const selectOption = (questionId: string, optionIdx: number) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      // In instant feedback mode, lock first choice for honest self-assessment
      if (prev.instantFeedback && prev.answers[questionId] !== undefined) {
        return prev;
      }
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: optionIdx,
        },
      };
    });
  };

  const finishActiveSession = () => {
    if (!activeSession) return;
    const topicBreakdown: Record<WebTopicKey, { correct: number; total: number }> = {
      html5: { correct: 0, total: 0 },
      "css-layout": { correct: 0, total: 0 },
      "js-dom": { correct: 0, total: 0 },
      "responsive-a11y": { correct: 0, total: 0 },
    };
    const wrongQuestionIds: string[] = [];
    let correctCount = 0;

    for (const q of activeSession.questions) {
      topicBreakdown[q.topic].total += 1;
      const chosen = activeSession.answers[q.id];
      if (chosen === q.correct) {
        correctCount += 1;
        topicBreakdown[q.topic].correct += 1;
      } else {
        wrongQuestionIds.push(q.id);
      }
    }

    const totalQuestions = Math.max(1, activeSession.questions.length);
    const scorePct = Math.round((correctCount / totalQuestions) * 100);
    const elapsed = Math.max(1, Math.floor((Date.now() - activeSession.startedAtMs) / 1000));

    const newAttempt: WebTestingAttempt = {
      id: `watt-${Date.now()}`,
      moduleId: activeSession.moduleId,
      moduleTitleUa: activeSession.titleUa,
      moduleTitleEn: activeSession.titleEn,
      completedAt: new Date().toLocaleString(isEn ? "en-GB" : "uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      totalQuestions,
      correctCount,
      scorePct,
      elapsedSec: elapsed,
      topicBreakdown,
      wrongQuestionIds,
    };

    setAttempts((prev) => [newAttempt, ...prev]);
    setCompletedReview({
      attempt: newAttempt,
      questions: activeSession.questions,
      answers: activeSession.answers,
    });
    setActiveSession(null);
    showToast(
      isEn
        ? `Assessment scored: ${scorePct}/100 (${getEctsGrade(scorePct).letter})`
        : `Тест оцінено: ${scorePct}/100 (ECTS ${getEctsGrade(scorePct).letter})`,
      scorePct >= 60 ? "success" : "info"
    );
  };

  const exportWrongToFlashcards = (questions: WebBankQuestion[], wrongIds: string[]) => {
    const target =
      wrongIds.length > 0 ? questions.filter((q) => wrongIds.includes(q.id)) : questions;
    if (target.length === 0) return;

    const existing = new Set(state.flashcards.map((f) => f.q.trim().toLowerCase()));
    const baseId = Date.now();
    const cards = target
      .filter((q) => !existing.has((isEn ? q.qEn : q.qUa).trim().toLowerCase()))
      .map((q, idx) => ({
        id: baseId + idx,
        q: (isEn ? q.qEn : q.qUa).trim(),
        a: `${(isEn ? q.optsEn : q.optsUa)[q.correct]} — ${isEn ? q.explanationEn : q.explanationUa}`,
        subject: "WEB",
        hint: isEn ? WEB_TOPIC_META[q.topic].labelEn : WEB_TOPIC_META[q.topic].labelUa,
      }));

    if (cards.length === 0) {
      showToast(
        isEn ? "All these items are already in your flashcard deck" : "Ці питання вже додані до вашої колоди флеш-карток",
        "info"
      );
      return;
    }

    updateState((prev) => ({
      ...prev,
      flashcards: [...prev.flashcards, ...cards],
    }));
    showToast(
      isEn ? `Added ${cards.length} flashcards to deck` : `Додано флеш-карток до колоди: ${cards.length}`,
      "success"
    );
  };

  const handlePrintAttempt = () => {
    setPrintProtocol(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintProtocol(false), 300);
    }, 60);
  };

  // Live running score metrics during activeSession
  const liveScoreStats = useMemo(() => {
    if (!activeSession) return null;
    const total = activeSession.questions.length;
    let answeredCount = 0;
    let correctSoFar = 0;
    for (const q of activeSession.questions) {
      const ans = activeSession.answers[q.id];
      if (ans !== undefined) {
        answeredCount += 1;
        if (ans === q.correct) correctSoFar += 1;
      }
    }
    const projectedScore = Math.round((correctSoFar / Math.max(1, total)) * 100);
    const accuracySoFar =
      answeredCount > 0 ? Math.round((correctSoFar / answeredCount) * 100) : 0;
    return {
      total,
      answeredCount,
      correctSoFar,
      projectedScore,
      accuracySoFar,
      fiveScale: toFiveScale(projectedScore),
      ects: getEctsGrade(projectedScore),
    };
  }, [activeSession]);

  return (
    <div className="space-y-6">
      {/* Main Interactive Workspace */}
      <div className={printProtocol ? "no-print space-y-6" : "space-y-6"}>
        {/* Discipline Module Banner + Testing / Analytics Switch */}
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {isEn
                ? "Discipline · Web Technologies & Web Design"
                : "Дисципліна «WEB-технології та WEB-дизайн»"}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {isEn
                ? "Interactive Assessment & Competency Analytics"
                : "Інтерактивний модуль тестування та аналітики знань"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {isEn
                ? "Instant 100-point / 5-point / ECTS scoring, immediate explanations, and competency mastery charts."
                : "Миттєвий розрахунок балів за 100-бальною, 5-бальною та ECTS шкалами, пояснення відповідей і діаграми опанування тем."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSubTab("testing")}
                className={`academic-tab-btn px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                  subTab === "testing"
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                <span>{isEn ? "Testing Modules" : "Тестування"}</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab("analytics")}
                className={`academic-tab-btn px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                  subTab === "analytics"
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{isEn ? "Analytics & Mastery" : "Аналітика знань"}</span>
                {attempts.length > 0 && (
                  <span className="font-mono text-[11px] font-bold tabular-nums opacity-75">
                    ({attempts.length})
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* SUB-TAB 1: TESTING */}
        {subTab === "testing" && (
          <div key="testing-pane" className="subtab-fade-in space-y-5">
            {/* Active Quiz Runner */}
            {activeSession && liveScoreStats ? (
              <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
                {/* Runner Header with Instant Score Counter */}
                <div className="px-5 py-4 bg-slate-950 text-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-medium text-amber-300/90">
                        {isEn ? "Web Technologies & Web Design" : "WEB-технології та WEB-дизайн"}
                        {" · "}
                        {activeSession.instantFeedback
                          ? isEn
                            ? "Instant Scoring Mode"
                            : "Режим миттєвого оцінювання"
                          : isEn
                            ? "Exam Control Mode"
                            : "Режим контрольного тесту"}
                      </div>
                      <h4 className="font-display font-bold text-base sm:text-lg text-white mt-0.5">
                        {isEn ? activeSession.titleEn : activeSession.titleUa}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeSession.instantFeedback && (
                        <div className="px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-xs font-mono font-bold tabular-nums text-emerald-300">
                          {isEn ? "Score:" : "Бал:"} {liveScoreStats.projectedScore} / 100 ·{" "}
                          {liveScoreStats.ects.letter}
                          {liveScoreStats.answeredCount > 0 && (
                            <span className="text-slate-300 font-normal ml-1.5">
                              ({liveScoreStats.accuracySoFar}%{" "}
                              {isEn ? "accuracy" : "точність"})
                            </span>
                          )}
                        </div>
                      )}
                      <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-amber-300 font-mono text-xs font-bold tabular-nums flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDuration(elapsedSec, isEn)}
                      </span>
                    </div>
                  </div>

                  {/* Progress & Question Navigator */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeSession.questions.map((q, idx) => {
                        const ans = activeSession.answers[q.id];
                        const isCurrent = idx === activeSession.currentIndex;
                        const isCorrect = ans !== undefined && ans === q.correct;
                        const isWrong = ans !== undefined && ans !== q.correct;

                        let pillCls = "bg-slate-800 text-slate-300 hover:bg-slate-700";
                        if (isCurrent) {
                          pillCls = "bg-amber-400 text-slate-950 ring-2 ring-amber-200/60";
                        } else if (activeSession.instantFeedback && isCorrect) {
                          pillCls = "bg-emerald-600 text-white";
                        } else if (activeSession.instantFeedback && isWrong) {
                          pillCls = "bg-rose-600 text-white";
                        } else if (ans !== undefined) {
                          pillCls = "bg-blue-600 text-white";
                        }

                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() =>
                              setActiveSession((prev) =>
                                prev ? { ...prev, currentIndex: idx } : prev
                              )
                            }
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-bold tabular-nums transition-colors ${pillCls}`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-xs text-slate-300 tabular-nums">
                      {isEn ? "Answered:" : "Відповідей:"}{" "}
                      <strong className="text-white">
                        {liveScoreStats.answeredCount} / {liveScoreStats.total}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Active Question Card */}
                {(() => {
                  const q = activeSession.questions[activeSession.currentIndex];
                  const chosen = activeSession.answers[q.id];
                  const revealed = activeSession.instantFeedback && chosen !== undefined;
                  const topicLabel = isEn
                    ? WEB_TOPIC_META[q.topic].labelEn
                    : WEB_TOPIC_META[q.topic].labelUa;
                  const diffLabel =
                    isEn
                      ? q.difficulty === "базовий"
                        ? "Basic"
                        : q.difficulty === "середній"
                          ? "Intermediate"
                          : "Advanced"
                      : q.difficulty;

                  return (
                    <div
                      key={q.id}
                      className="subtab-fade-in p-5 sm:p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {topicLabel} ·{" "}
                          <span className="capitalize">{diffLabel}</span>
                        </span>
                        <span className="font-mono tabular-nums">
                          {isEn ? "Question" : "Питання"} {activeSession.currentIndex + 1} /{" "}
                          {activeSession.questions.length}
                        </span>
                      </div>

                      <h4 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-snug">
                        {isEn ? q.qEn : q.qUa}
                      </h4>

                      <div className="space-y-2.5">
                        {(isEn ? q.optsEn : q.optsUa).map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrectOpt = oIdx === q.correct;

                          let btnStyle =
                            "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200";
                          if (revealed) {
                            if (isCorrectOpt) {
                              btnStyle =
                                "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 font-semibold";
                            } else if (isSelected && !isCorrectOpt) {
                              btnStyle =
                                "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-200";
                            } else {
                              btnStyle =
                                "border-stone-200 dark:border-slate-800 bg-stone-50/60 dark:bg-slate-950/50 text-slate-500 dark:text-slate-500";
                            }
                          } else if (isSelected) {
                            btnStyle =
                              "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200 font-semibold";
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => selectOption(q.id, oIdx)}
                              className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${btnStyle}`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-6 h-6 rounded-md border border-current/25 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span className="text-xs sm:text-sm">{opt}</span>
                              </div>
                              {revealed && isCorrectOpt && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              )}
                              {revealed && isSelected && !isCorrectOpt && (
                                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {revealed && (
                        <div
                          className={`accordion-fade-in p-4 rounded-xl border text-xs sm:text-sm space-y-1 ${
                            chosen === q.correct
                              ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                              : "border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200"
                          }`}
                        >
                          <div className="font-bold">
                            {chosen === q.correct
                              ? isEn
                                ? "Correct! Instant score updated."
                                : "Вірно! Поточний бал оновлено."
                              : isEn
                                ? "Explanation of the correct answer:"
                                : "Розбір правильної відповіді:"}
                          </div>
                          <p className="leading-relaxed">
                            {isEn ? q.explanationEn : q.explanationUa}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Footer Controls */}
                <div className="px-5 py-3.5 bg-stone-50 dark:bg-slate-950 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={activeSession.currentIndex === 0}
                      onClick={() =>
                        setActiveSession((prev) =>
                          prev
                            ? { ...prev, currentIndex: Math.max(0, prev.currentIndex - 1) }
                            : prev
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>{isEn ? "Previous" : "Назад"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={activeSession.currentIndex >= activeSession.questions.length - 1}
                      onClick={() =>
                        setActiveSession((prev) =>
                          prev
                            ? {
                                ...prev,
                                currentIndex: Math.min(
                                  prev.questions.length - 1,
                                  prev.currentIndex + 1
                                ),
                              }
                            : prev
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <span>{isEn ? "Next" : "Далі"}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSession(null)}
                      className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300"
                    >
                      {isEn ? "Exit" : "Вийти"}
                    </button>
                    <button
                      type="button"
                      onClick={finishActiveSession}
                      className="academic-btn px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isEn ? "Finish & Score" : "Завершити та зафіксувати"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : completedReview ? (
              /* Instant Assessment Summary Scorecard */
              <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
                  <div>
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {isEn ? "Assessment Completed" : "Оцінювання завершено"} ·{" "}
                      {completedReview.attempt.completedAt}
                    </div>
                    <h4 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                      {isEn
                        ? completedReview.attempt.moduleTitleEn
                        : completedReview.attempt.moduleTitleUa}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrintAttempt}
                      className="academic-btn px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isEn ? "Print Protocol (PDF)" : "Друк протоколу (PDF)"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab("analytics")}
                      className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{isEn ? "Open Analytics →" : "До аналітики знань →"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompletedReview(null)}
                      className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold"
                    >
                      {isEn ? "All Modules" : "Усі модулі"}
                    </button>
                  </div>
                </div>

                {/* 4-Column Result KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950 p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isEn ? "100-Point Score" : "Підсумковий бал"}
                    </div>
                    <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
                      {completedReview.attempt.scorePct} / 100
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950 p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isEn ? "National / ECTS" : "5-бальна / ECTS"}
                    </div>
                    <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                      {toFiveScale(completedReview.attempt.scorePct)} ·{" "}
                      {getEctsGrade(completedReview.attempt.scorePct).letter}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {getEctsGrade(completedReview.attempt.scorePct).label}
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950 p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isEn ? "Correct Answers" : "Правильних відповідей"}
                    </div>
                    <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                      {completedReview.attempt.correctCount} /{" "}
                      {completedReview.attempt.totalQuestions}
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950 p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isEn ? "Time Elapsed" : "Витрачений час"}
                    </div>
                    <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                      {formatDuration(completedReview.attempt.elapsedSec, isEn)}
                    </div>
                  </div>
                </div>

                {/* Per-Topic Mastery Breakdown for This Attempt */}
                <div className="rounded-xl border border-stone-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {isEn ? "Topic Breakdown for This Attempt" : "Розподіл балів за темами спроби"}
                    </h5>
                    <div className="flex flex-wrap items-center gap-2">
                      {completedReview.attempt.wrongQuestionIds.length > 0 && (
                        <button
                          type="button"
                          onClick={startMistakesDrill}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>
                            {isEn
                              ? `Drill Mistakes (${completedReview.attempt.wrongQuestionIds.length})`
                              : `Відпрацювати помилки (${completedReview.attempt.wrongQuestionIds.length})`}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          exportWrongToFlashcards(
                            completedReview.questions,
                            completedReview.attempt.wrongQuestionIds
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Layers className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        <span>{isEn ? "Save to Flashcards" : "Помилки у флеш-картки"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const wrongQs = completedReview.questions
                            .filter((q) => completedReview.answers[q.id] !== q.correct)
                            .map((q) => (isEn ? q.qEn : q.qUa));
                          openTutorWithPrompt({
                            discipline: "WEB-технології та WEB-дизайн",
                            mode: "student_tutor",
                            initialPrompt:
                              wrongQs.length > 0
                                ? `Я склав(ла) модуль «${completedReview.attempt.moduleTitleUa}» на ${completedReview.attempt.scorePct}/100. Поясни мені помилки у питаннях: ${wrongQs.join(" | ")}`
                                : `Я склав(ла) модуль «${completedReview.attempt.moduleTitleUa}» на 100/100! Запропонуй поглиблене практичне завдання з Web-дизайну.`,
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isEn ? "Ask AI Tutor" : "Розібрати з ШІ-тьютором"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {TOPIC_KEYS.map((key) => {
                      const entry = completedReview.attempt.topicBreakdown[key];
                      if (!entry || entry.total === 0) return null;
                      const pct = Math.round((entry.correct / entry.total) * 100);
                      const barColor =
                        pct >= 85
                          ? "bg-emerald-600"
                          : pct >= 60
                            ? "bg-blue-600"
                            : "bg-rose-600";
                      return (
                        <div
                          key={key}
                          className="p-3 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {isEn ? WEB_TOPIC_META[key].labelEn : WEB_TOPIC_META[key].labelUa}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                              {entry.correct}/{entry.total} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Question-by-Question Review */}
                <div className="space-y-2.5">
                  {completedReview.questions.map((q, idx) => {
                    const chosen = completedReview.answers[q.id];
                    const isOk = chosen === q.correct;
                    const opts = isEn ? q.optsEn : q.optsUa;
                    return (
                      <div
                        key={q.id}
                        className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                          isOk
                            ? "border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20"
                            : "border-rose-200 dark:border-rose-800/60 bg-rose-50/50 dark:bg-rose-950/20"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 font-bold text-sm text-slate-900 dark:text-white">
                          <span>
                            {idx + 1}. {isEn ? q.qEn : q.qUa}
                          </span>
                          {isOk ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          {isEn ? "Your answer:" : "Ваша відповідь:"}{" "}
                          <strong>
                            {chosen !== undefined
                              ? opts[chosen]
                              : isEn
                                ? "Not selected"
                                : "Не обрано"}
                          </strong>
                        </div>
                        {!isOk && (
                          <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                            {isEn ? "Correct answer:" : "Правильна відповідь:"}{" "}
                            {opts[q.correct]}
                          </div>
                        )}
                        <div className="text-slate-600 dark:text-slate-300 pt-1 border-t border-black/10 dark:border-white/10">
                          <strong>{isEn ? "Explanation:" : "Пояснення:"}</strong>{" "}
                          {isEn ? q.explanationEn : q.explanationUa}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Module Selector & Instant Mode Controls */
              <div className="space-y-5">
                <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={instantMode}
                      onChange={(e) => setInstantMode(e.target.checked)}
                      className="w-4 h-4 accent-blue-700 rounded"
                    />
                    <span>
                      {isEn
                        ? "Instant scoring & per-question explanations (updates score after each click)"
                        : "Миттєвий розрахунок балу та пояснення одразу після кожного запитання"}
                    </span>
                  </label>

                  {analyticsSummary.attemptsCount > 0 && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {isEn ? "Average:" : "Середній бал:"}{" "}
                      <strong className="text-slate-900 dark:text-white">
                        {analyticsSummary.avgScore} / 100
                      </strong>
                      {" · "}
                      {isEn ? "Best:" : "Максимум:"}{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {analyticsSummary.bestScore}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Adaptive Weak-Topic Drill Banner (when mistakes exist) */}
                {(analyticsSummary.missedQuestionIds.length > 0 ||
                  analyticsSummary.weakestTopic) && (
                  <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>
                          {isEn
                            ? "Adaptive Weak-Topic Drill Recommended"
                            : "Рекомендовано адаптивне відпрацювання помилок"}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        {analyticsSummary.missedQuestionIds.length > 0
                          ? isEn
                            ? `You have ${analyticsSummary.missedQuestionIds.length} previously missed question(s) ready for targeted practice.`
                            : `Зафіксовано ${analyticsSummary.missedQuestionIds.length} запит., де виникали помилки. Повторіть їх зараз для підвищення рейтингу.`
                          : isEn
                            ? `Focus topic: ${analyticsSummary.weakestTopic?.meta.labelEn}`
                            : `Слабка тема: ${analyticsSummary.weakestTopic?.meta.labelUa}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startMistakesDrill}
                      className="academic-btn px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isEn ? "Start Mistakes Drill" : "Відпрацювати помилки"}</span>
                    </button>
                  </div>
                )}

                {/* 5 Modules Grid */}
                <div className="stagger-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {WEB_TESTING_MODULES.map((mod) => {
                    const qCount =
                      mod.topicFilter === "all"
                        ? WEB_BANK_QUESTIONS.length
                        : WEB_BANK_QUESTIONS.filter((q) => q.topic === mod.topicFilter).length;
                    const modAttempts = attempts.filter((a) => a.moduleId === mod.id);
                    const bestModScore =
                      modAttempts.length > 0
                        ? Math.max(...modAttempts.map((a) => a.scorePct))
                        : null;
                    const isComprehensive = mod.topicFilter === "all";

                    return (
                      <article
                        key={mod.id}
                        className={`editorial-card rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                          isComprehensive
                            ? "border-blue-200 dark:border-blue-800/80 bg-blue-50/40 dark:bg-slate-900"
                            : "border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            <span className="font-medium text-blue-700 dark:text-blue-400">
                              {mod.topicFilter === "all"
                                ? isEn
                                  ? "Comprehensive Exam"
                                  : "Підсумковий контроль"
                                : isEn
                                  ? WEB_TOPIC_META[mod.topicFilter].shortEn
                                  : WEB_TOPIC_META[mod.topicFilter].shortUa}
                            </span>
                            <span>
                              {qCount} {isEn ? "q." : "пит."} · ~{mod.recommendedMinutes}{" "}
                              {isEn ? "min" : "хв"}
                            </span>
                          </div>

                          <h4 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                            {isEn ? mod.titleEn : mod.titleUa}
                          </h4>

                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {isEn ? mod.subtitleEn : mod.subtitleUa}
                          </p>

                          {bestModScore !== null && (
                            <div className="pt-2 border-t border-stone-100 dark:border-slate-800 text-xs flex items-center justify-between tabular-nums">
                              <span className="text-slate-500 dark:text-slate-400">
                                {isEn ? "Best score:" : "Найкращий результат:"}
                              </span>
                              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                {bestModScore} / 100 ({getEctsGrade(bestModScore).letter})
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => startModuleTest(mod.id)}
                          className={`academic-btn w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                            isComprehensive
                              ? "bg-blue-700 hover:bg-blue-800 text-white"
                              : "bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-800 text-white"
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>
                            {bestModScore !== null
                              ? isEn
                                ? "Retake Module"
                                : "Пройти повторно"
                              : isEn
                                ? "Start Assessment"
                                : "Розпочати тестування"}
                          </span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: ANALYTICS */}
        {subTab === "analytics" && (
          <div key="analytics-pane" className="subtab-fade-in space-y-6">
            {/* 4-Column Personal KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? "Completed Attempts" : "Завершених спроб"}
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {analyticsSummary.attemptsCount}
                </div>
              </div>
              <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? "Average Score (100)" : "Середній бал (100)"}
                </div>
                <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
                  {analyticsSummary.attemptsCount > 0
                    ? `${analyticsSummary.avgScore} / 100`
                    : "—"}
                </div>
              </div>
              <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? "Best Result" : "Найкращий результат"}
                </div>
                <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                  {analyticsSummary.attemptsCount > 0
                    ? `${analyticsSummary.bestScore} · ${getEctsGrade(analyticsSummary.bestScore).letter}`
                    : "—"}
                </div>
              </div>
              <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isEn ? "Answer Accuracy" : "Загальна точність"}
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {analyticsSummary.totalQ > 0 ? `${analyticsSummary.accuracyPct}%` : "—"}
                </div>
              </div>
            </div>

            {/* Two-Column Visual Charts: Topic Competency Mastery + Score Progression SVG */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Competency Mastery Breakdown */}
              <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      <span>
                        {isEn
                          ? "Competency Mastery by Topic"
                          : "Опанування компетентностей за темами"}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isEn
                        ? "Passing benchmark: 60% · Honors threshold: 90%"
                        : "Поріг атестації: 60% · Рівень відмінника: 90%"}
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {analyticsSummary.topicList.map((item) => {
                    const pct = item.pct ?? 0;
                    const statusText =
                      item.pct === null
                        ? isEn
                          ? "Not tested"
                          : "Ще не складено"
                        : pct >= 85
                          ? isEn
                            ? "Mastered"
                            : "Опановано"
                          : pct >= 60
                            ? isEn
                              ? "Satisfactory"
                              : "Достатній рівень"
                            : isEn
                              ? "Needs focus"
                              : "Потребує уваги";
                    const barColor =
                      item.pct === null
                        ? "bg-stone-300 dark:bg-slate-700"
                        : pct >= 85
                          ? "bg-emerald-600"
                          : pct >= 60
                            ? "bg-blue-600"
                            : "bg-rose-600";

                    const moduleIdMap: Record<WebTopicKey, string> = {
                      html5: "mod-html5",
                      "css-layout": "mod-css-layout",
                      "js-dom": "mod-js-dom",
                      "responsive-a11y": "mod-a11y",
                    };

                    return (
                      <div key={item.key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {isEn ? item.meta.labelEn : item.meta.labelUa}
                          </span>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className="text-slate-500 dark:text-slate-400">
                              {statusText}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {item.pct !== null ? `${pct}% (${item.correct}/${item.total})` : "—"}
                            </span>
                            <button
                              type="button"
                              onClick={() => startModuleTest(moduleIdMap[item.key])}
                              className="text-blue-700 dark:text-blue-400 hover:underline font-semibold"
                            >
                              {isEn ? "Drill →" : "Тренувати →"}
                            </button>
                          </div>
                        </div>
                        <div className="relative h-2.5 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                          {/* 60% passing guide tick */}
                          <span
                            className="absolute top-0 bottom-0 w-px bg-stone-400/70 dark:bg-slate-500/70 z-10"
                            style={{ left: "60%" }}
                            aria-hidden="true"
                          />
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${item.pct !== null ? pct : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Score Progression SVG Chart */}
              <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div>
                  <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>
                      {isEn
                        ? "Score Progression Across Attempts"
                        : "Динаміка результатів тестування"}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isEn
                      ? "Chronological 100-point score trajectory across completed modules"
                      : "Хронологічна траєкторія балів (0–100) за завершеними спробами"}
                  </p>
                </div>

                {attempts.length === 0 ? (
                  <div className="flex-1 min-h-[180px] rounded-xl border border-dashed border-stone-300 dark:border-slate-700 flex flex-col items-center justify-center p-6 text-center gap-3">
                    <BookOpen className="w-7 h-7 text-slate-400" />
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                      {isEn
                        ? "Complete at least one testing module to visualize your score trend and topic analytics."
                        : "Пройдіть хоча б один модуль тестування, щоб побудувати графік прогресу та карту прогалин."}
                    </p>
                    <button
                      type="button"
                      onClick={() => startModuleTest("mod-html5")}
                      className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                    >
                      {isEn ? "Start Module 1" : "Розпочати Модуль 1"}
                    </button>
                  </div>
                ) : (
                  (() => {
                    const ordered = [...attempts].slice(0, 10).reverse();
                    const w = 460;
                    const h = 175;
                    const padL = 32;
                    const padR = 16;
                    const padT = 18;
                    const padB = 26;
                    const plotW = w - padL - padR;
                    const plotH = h - padT - padB;
                    const coords = ordered.map((a, idx) => {
                      const x =
                        ordered.length === 1
                          ? padL + plotW / 2
                          : padL + (idx / (ordered.length - 1)) * plotW;
                      const y = padT + (1 - a.scorePct / 100) * plotH;
                      return { x, y, score: a.scorePct, idx: idx + 1 };
                    });
                    const polyPoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
                    const passY = padT + (1 - 0.6) * plotH;

                    return (
                      <div className="w-full overflow-x-auto">
                        <svg
                          viewBox={`0 0 ${w} ${h}`}
                          className="w-full h-44 text-slate-500 dark:text-slate-400"
                          role="img"
                          aria-label={isEn ? "Score trend chart" : "Графік динаміки балів"}
                        >
                          {/* Horizontal grid lines */}
                          {[0, 50, 75, 100].map((val) => {
                            const y = padT + (1 - val / 100) * plotH;
                            return (
                              <g key={val}>
                                <line
                                  x1={padL}
                                  y1={y}
                                  x2={w - padR}
                                  y2={y}
                                  stroke="currentColor"
                                  strokeOpacity={0.14}
                                  strokeWidth={1}
                                />
                                <text
                                  x={padL - 6}
                                  y={y + 3}
                                  textAnchor="end"
                                  fontSize={9}
                                  fill="currentColor"
                                >
                                  {val}
                                </text>
                              </g>
                            );
                          })}
                          {/* 60% passing line */}
                          <line
                            x1={padL}
                            y1={passY}
                            x2={w - padR}
                            y2={passY}
                            stroke="#d97706"
                            strokeOpacity={0.55}
                            strokeDasharray="4 4"
                            strokeWidth={1.2}
                          />
                          {coords.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#1d4ed8"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={polyPoints}
                            />
                          )}
                          {coords.map((c) => (
                            <g key={c.idx}>
                              <circle
                                cx={c.x}
                                cy={c.y}
                                r={4.5}
                                fill={c.score >= 60 ? "#1d4ed8" : "#e11d48"}
                                stroke="#ffffff"
                                strokeWidth={1.5}
                              />
                              <text
                                x={c.x}
                                y={Math.max(11, c.y - 8)}
                                textAnchor="middle"
                                fontSize={10}
                                fontWeight={700}
                                fill="currentColor"
                              >
                                {c.score}
                              </text>
                              <text
                                x={c.x}
                                y={h - 6}
                                textAnchor="middle"
                                fontSize={9}
                                fill="currentColor"
                              >
                                #{c.idx}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Lecturer Group Analytics for WEB-технології та WEB-дизайн */}
            {mode === "teacher" && (
              <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-slate-800 pb-4">
                  <div>
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {isEn
                        ? "Group Performance Analytics · Web Technologies & Web Design"
                        : "Зведена аналітика академічної групи з курсу «WEB-технології та WEB-дизайн»"}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isEn
                        ? "Live aggregation from the electronic gradebook and group test topics"
                        : "Агрегація балів електронного журналу за модулями HTML5, CSS Flexbox та CSS Grid"}
                    </p>
                  </div>
                  <select
                    value={analyticsGroupKey}
                    onChange={(e) => setAnalyticsGroupKey(e.target.value)}
                    aria-label={isEn ? "Select group" : "Обрати групу"}
                    className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-xs font-bold"
                  >
                    {state.groups.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">
                      {isEn ? "Group Average" : "Середній бал групи"}
                    </div>
                    <div className="font-mono text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
                      {groupAnalytics.groupAvg > 0 ? `${groupAnalytics.groupAvg} / 100` : "—"}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">
                      {isEn ? "Attestation Rate" : "Рівень атестації (≥60)"}
                    </div>
                    <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                      {groupAnalytics.passRate}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">
                      {isEn ? "Students in Group" : "Студентів у групі"}
                    </div>
                    <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                      {groupAnalytics.totalStudents}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">
                      {isEn ? "Needs Support (<65)" : "Потребують уваги (<65)"}
                    </div>
                    <div className="font-mono text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
                      {groupAnalytics.atRisk.length}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Group Topic Averages */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isEn ? "Average by Course Topic" : "Середній бал за темами журналу"}
                    </div>
                    {groupAnalytics.topicBreakdown.map((tb) => (
                      <div key={tb.id} className="space-y-1 text-xs">
                        <div className="flex justify-between tabular-nums">
                          <span>{isEn ? tb.labelEn : tb.labelUa}</span>
                          <span className="font-mono font-bold">
                            {tb.avg !== null ? `${tb.avg} / 100` : "—"}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-700 transition-all duration-300"
                            style={{ width: `${tb.avg ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ECTS Distribution */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isEn ? "ECTS Grade Distribution" : "Розподіл успішності за шкалою ECTS"}
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                        <div className="font-bold text-emerald-800 dark:text-emerald-300">A (90+)</div>
                        <div className="font-mono text-lg font-bold mt-0.5">
                          {groupAnalytics.ectsBuckets.A}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                        <div className="font-bold text-blue-800 dark:text-blue-300">B–C</div>
                        <div className="font-mono text-lg font-bold mt-0.5">
                          {groupAnalytics.ectsBuckets.BC}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                        <div className="font-bold text-amber-800 dark:text-amber-300">D–E</div>
                        <div className="font-mono text-lg font-bold mt-0.5">
                          {groupAnalytics.ectsBuckets.DE}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                        <div className="font-bold text-rose-800 dark:text-rose-300">FX</div>
                        <div className="font-mono text-lg font-bold mt-0.5">
                          {groupAnalytics.ectsBuckets.FX}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Personal Attempt History Table */}
            <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {isEn ? "Attempt History" : "Журнал пройдених спроб"}
                </h4>
                {attempts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttempts([]);
                      showToast(
                        isEn ? "Testing history cleared" : "Історію тестування очищено",
                        "info"
                      );
                    }}
                    className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isEn ? "Clear History" : "Очистити історію"}</span>
                  </button>
                )}
              </div>

              {attempts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isEn
                    ? "No completed attempts yet."
                    : "Ви ще не завершили жодного тесту з модуля «WEB-технології та WEB-дизайн»."}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-stone-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3 font-semibold">{isEn ? "Module" : "Модуль"}</th>
                        <th className="px-4 py-3 font-semibold">{isEn ? "Date" : "Дата"}</th>
                        <th className="px-4 py-3 font-semibold text-center">
                          {isEn ? "Correct" : "Вірних"}
                        </th>
                        <th className="px-4 py-3 font-semibold text-center">
                          {isEn ? "Score / ECTS" : "Бал / ECTS"}
                        </th>
                        <th className="px-4 py-3 font-semibold text-center">
                          {isEn ? "Time" : "Час"}
                        </th>
                        <th className="px-4 py-3 font-semibold text-right">
                          {isEn ? "Action" : "Дія"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                      {attempts.map((a) => (
                        <tr
                          key={a.id}
                          className="academic-row hover:bg-stone-50/70 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {isEn ? a.moduleTitleEn : a.moduleTitleUa}
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums">
                            {a.completedAt}
                          </td>
                          <td className="px-4 py-3 text-center font-mono tabular-nums">
                            {a.correctCount} / {a.totalQuestions}
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-bold tabular-nums">
                            <span
                              className={
                                a.scorePct >= 60
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-rose-700 dark:text-rose-400"
                              }
                            >
                              {a.scorePct} ({getEctsGrade(a.scorePct).letter})
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center font-mono tabular-nums text-slate-500">
                            {formatDuration(a.elapsedSec, isEn)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {WEB_TESTING_MODULES.some((m) => m.id === a.moduleId) && (
                              <button
                                type="button"
                                onClick={() => startModuleTest(a.moduleId)}
                                className="text-blue-700 dark:text-blue-400 hover:underline font-semibold"
                              >
                                {isEn ? "Retake" : "Повторити"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Printable PDF Protocol Sheet */}
      {printProtocol && completedReview && (
        <div className="hidden print:block printable-area bg-white text-slate-900 p-6 space-y-4">
          <div className="text-center border-b border-slate-300 pb-3">
            <p className="text-xs font-bold uppercase text-slate-600">
              ВСП «Стрийський фаховий коледж ЛНУП»
            </p>
            <h2 className="text-lg font-bold mt-1">
              Протокол тестування з дисципліни «WEB-технології та WEB-дизайн»
            </h2>
            <p className="text-xs text-slate-700 mt-1">
              Студент / Учасник: <strong>{state.currentUser?.name || "Учасник порталу"}</strong> ·
              Дата: <strong>{completedReview.attempt.completedAt}</strong>
            </p>
            <p className="text-xs text-slate-700">
              Модуль: <strong>{completedReview.attempt.moduleTitleUa}</strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center border border-slate-300 rounded-lg p-3">
            <div>
              <div className="text-[11px] text-slate-500">Бал (100-бальна)</div>
              <div className="text-lg font-bold tabular-nums">
                {completedReview.attempt.scorePct} / 100
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Національна / ECTS</div>
              <div className="text-lg font-bold">
                {toFiveScale(completedReview.attempt.scorePct)} ·{" "}
                {getEctsGrade(completedReview.attempt.scorePct).letter}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Правильних відповідей</div>
              <div className="text-lg font-bold tabular-nums">
                {completedReview.attempt.correctCount} / {completedReview.attempt.totalQuestions}
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {completedReview.questions.map((q, idx) => {
              const chosen = completedReview.answers[q.id];
              const isOk = chosen === q.correct;
              return (
                <div key={q.id} className="border border-slate-300 rounded-lg p-2.5 space-y-1">
                  <div className="font-bold">
                    {idx + 1}. {q.qUa} [{isOk ? "Вірно" : "Помилка"}]
                  </div>
                  <div>
                    Обрано: {chosen !== undefined ? q.optsUa[chosen] : "Не обрано"} · Вірна
                    відповідь: <strong>{q.optsUa[q.correct]}</strong>
                  </div>
                  <div className="text-slate-600">Пояснення: {q.explanationUa}</div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex justify-between text-xs text-slate-600">
            <span>Сформовано автоматично в освітньому просторі ЛНУП</span>
            <span>Викладач: ______________________ {getShortTeacherName(activeTeacher.name)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
