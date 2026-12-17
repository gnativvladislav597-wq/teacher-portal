import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Clock,
  Printer,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import type { StudyRecommendationItem, StudyRecommendationsPlan } from "../types";
import { parseJsonResponse, parseStudyRecommendationsPlan } from "../utils/aiClient";
import {
  computeStudentAverage,
  formatScoreValue,
  getEctsGrade,
  getScoreTone,
  toFiveScale,
} from "../utils/grades";
import { DashboardCalendarWidget } from "./AcademicCalendarView";

const STUDY_PLAN_STORAGE_PREFIX = "LNUP_STUDY_PLAN_V1_";

const TOOL_LABELS: Record<StudyRecommendationItem["recommendedTool"], string> = {
  tutor: "Розібрати з ШІ-тьютором",
  sandbox: "Відкрити Code Sandbox",
  tests: "Пройти онлайн-тест",
  flashcards: "Повторити флеш-картки",
  materials: "Переглянути матеріали",
};

const PRIORITY_META: Record<
  StudyRecommendationItem["priority"],
  { label: string; toneClass: string }
> = {
  high: {
    label: "Високий пріоритет",
    toneClass: "text-rose-700 dark:text-rose-400",
  },
  medium: {
    label: "Середній пріоритет",
    toneClass: "text-amber-700 dark:text-amber-400",
  },
  low: {
    label: "Для закріплення",
    toneClass: "text-emerald-700 dark:text-emerald-400",
  },
};

export const StudentGradesView: React.FC = () => {
  const { state, setActiveTab, openTutorWithPrompt, showToast } = usePortal();
  const activeTeacher = resolveActiveTeacherProfile(state);

  const targetStudentId =
    state.currentUser?.role === "student" && typeof state.currentUser.id === "number"
      ? state.currentUser.id
      : state.currentUser?.role === "parent" && state.currentUser.studentId
        ? state.currentUser.studentId
        : 105;

  const { student, groupKey } = useMemo(() => {
    for (const [gKey, list] of Object.entries(state.studentsData)) {
      const found = list.find((s) => s.id === targetStudentId);
      if (found) return { student: found, groupKey: gKey };
    }
    const fallbackGroup = state.selectedGroup || "K-31";
    const list = state.studentsData[fallbackGroup] ?? [];
    return { student: list[0], groupKey: fallbackGroup };
  }, [state.studentsData, state.selectedGroup, targetStudentId]);

  const groupLabel = state.groups.find((g) => g.key === groupKey)?.code ?? groupKey;
  const relevantTopics = useMemo(() => {
    const groupJournals = state.journals.filter((j) => j.group === groupKey).map((j) => j.id);
    const list = state.topics.filter((t) => !t.journalId || groupJournals.includes(t.journalId));
    return list.length > 0 ? list : state.topics;
  }, [state.journals, state.topics, groupKey]);

  const { avg, count } = useMemo(
    () => (student ? computeStudentAverage(student, relevantTopics.map((t) => t.id)) : { avg: 0, count: 0 }),
    [student, relevantTopics]
  );

  // Completed tests for this student
  const testResults = useMemo(() => {
    return state.assignments
      .filter((a) => a.completedBy?.[targetStudentId])
      .map((a) => {
        const t = state.tests.find((x) => x.id === a.testId);
        return {
          id: a.id,
          title: t?.title ?? "Онлайн-тест",
          discipline: t?.discipline ?? "",
          score: a.completedBy![targetStudentId].score,
          completedAt: a.completedBy![targetStudentId].completedAt,
        };
      });
  }, [state.assignments, state.tests, targetStudentId]);

  const studentSubmissions = useMemo(
    () => state.submissions.filter((s) => s.studentId === targetStudentId),
    [state.submissions, targetStudentId]
  );

  // Weak topics & low test scores for AI recommendations
  const weakTopics = useMemo(() => {
    if (!student) return [];
    return relevantTopics
      .filter((t) => {
        const sc = student.scores[t.id];
        return sc === "Н/Б" || (typeof sc === "number" && sc < 75);
      })
      .map((t) => ({
        id: t.id,
        title: t.title,
        subject: t.subject || "Загальний курс",
        score: student.scores[t.id],
      }));
  }, [student, relevantTopics]);

  const lowTests = useMemo(
    () => testResults.filter((r) => r.score < 75),
    [testResults]
  );

  // Personalized AI Study Plan state (cached in localStorage per student ID)
  const [studyPlan, setStudyPlan] = useState<StudyRecommendationsPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  useEffect(() => {
    if (!student) {
      setStudyPlan(null);
      return;
    }
    try {
      const raw = localStorage.getItem(`${STUDY_PLAN_STORAGE_PREFIX}${student.id}`);
      if (raw) {
        setStudyPlan(JSON.parse(raw) as StudyRecommendationsPlan);
      } else {
        setStudyPlan(null);
      }
    } catch {
      setStudyPlan(null);
    }
    setPlanError(null);
  }, [student?.id]);

  // What-if Exam Simulator state
  const [simScore, setSimScore] = useState<number>(92);
  const [simWeight, setSimWeight] = useState<number>(1);
  const simulatedAvg = useMemo(() => {
    if (!student) return simScore;
    let sum = 0;
    let c = 0;
    for (const t of relevantTopics) {
      const sc = student.scores[t.id];
      if (typeof sc === "number") {
        sum += sc;
        c++;
      }
    }
    return Math.round((sum + simScore * simWeight) / (c + simWeight));
  }, [student, relevantTopics, simScore, simWeight]);

  // XP & Gamification
  const xp = useMemo(() => {
    const gradeXp = count * 120 + avg * 3;
    const checklistXp = state.completedChecklistIds.length * 40;
    const flashcardXp = state.flashcardsMasteredIds.length * 35;
    const testXp = testResults.length * 100;
    return gradeXp + checklistXp + flashcardXp + testXp;
  }, [count, avg, state.completedChecklistIds.length, state.flashcardsMasteredIds.length, testResults.length]);

  const level = Math.max(1, Math.floor(xp / 250) + 1);
  const levelProgress = Math.round(((xp % 250) / 250) * 100);

  const ects = getEctsGrade(avg);
  const simEcts = getEctsGrade(simulatedAvg);
  const isAttested = count > 0 && avg >= 60;

  const disciplineBreakdown = useMemo(() => {
    if (!student) return [];
    const bySubj = new Map<string, { sum: number; rated: number; total: number }>();
    relevantTopics.forEach((t) => {
      const subj = t.subject?.trim() || "Загальний курс";
      const entry = bySubj.get(subj) ?? { sum: 0, rated: 0, total: 0 };
      entry.total++;
      const val = student.scores[t.id];
      if (typeof val === "number") {
        entry.sum += val;
        entry.rated++;
      }
      bySubj.set(subj, entry);
    });
    return Array.from(bySubj.entries()).map(([subject, data]) => {
      const subjAvg = data.rated > 0 ? Math.round(data.sum / data.rated) : 0;
      return {
        subject,
        avg: subjAvg,
        rated: data.rated,
        total: data.total,
        ects: data.rated > 0 ? getEctsGrade(subjAvg).letter : "—",
      };
    });
  }, [student, relevantTopics]);

  const handleGenerateStudyPlan = async () => {
    if (!student) return;
    setPlanLoading(true);
    setPlanError(null);
    try {
      const ratedSummary = relevantTopics
        .map((t) => {
          const val = student.scores[t.id];
          return `- ${t.title} (${t.subject || "курс"}): ${val === undefined ? "немає оцінки" : val}`;
        })
        .join("\n");

      const weakSummary = weakTopics.length
        ? weakTopics
            .map((w) => `• ${w.title} (${w.subject}) — ${w.score}`)
            .join("\n")
        : "Критики (<75) не виявлено; сфокусуйся на темах для підвищення рейтингу до рівня A (90+).";

      const lowTestsSummary = lowTests.length
        ? lowTests.map((t) => `• ${t.title}: ${t.score}/100`).join("\n")
        : "Усі пройдені тести >= 75.";

      const promptText = `Проаналізуй навчальний профіль студента та сформуй персональний ШІ-план на 3–4 пріоритетні рекомендації.

Студент: ${student.name} (група ${groupLabel})
Поточний середній бал: ${avg}/100 (ECTS: ${ects.letter})
Опановано тем чек-листа: ${state.completedChecklistIds.length}
Засвоєно флеш-карток: ${state.flashcardsMasteredIds.length} / ${state.flashcards.length}

Слабкі теми та "Н/Б":
${weakSummary}

Тести з низьким результатом:
${lowTestsSummary}

Повна картина оцінок за темами:
${ratedSummary}`;

      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "study_recommendations_json",
          lang: state.lang,
          prompt: promptText,
          context: {
            role: state.currentUser?.role ?? "student",
            lang: state.lang,
            userName: student.name,
            groupCode: groupLabel,
            discipline: disciplineBreakdown[0]?.subject ?? "Комп’ютерні науки",
            mode: "student_tutor",
            activeTab: "my-grades",
            studentAvg: avg,
            recentTopics: relevantTopics.slice(0, 5).map((t) => t.title),
          },
        }),
      });

      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        "Не вдалося сформувати персональний ШІ-план."
      );
      const parsedPlan = parseStudyRecommendationsPlan(String(data.text || ""));
      setStudyPlan(parsedPlan);
      try {
        localStorage.setItem(
          `${STUDY_PLAN_STORAGE_PREFIX}${student.id}`,
          JSON.stringify(parsedPlan)
        );
      } catch {
        // Ignore storage quota errors
      }
      showToast("Персональний ШІ-план оновлено", "success");
    } catch (err: unknown) {
      setPlanError(
        err instanceof Error ? err.message : "Не вдалося отримати ШІ-рекомендації."
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const handleRecommendationAction = (item: StudyRecommendationItem) => {
    if (item.recommendedTool === "tutor") {
      openTutorWithPrompt({
        mode: "student_tutor",
        initialPrompt: `Допоможи мені відпрацювати тему «${item.topic}» (поточний стан: ${item.currentScore}). Моя ціль: ${item.actionSteps.join("; ")}. Поясни ключові моменти й дай 2 тренувальні вправи.`,
      });
      return;
    }
    if (item.recommendedTool === "sandbox") {
      setActiveTab("sandbox");
      return;
    }
    if (item.recommendedTool === "tests") {
      setActiveTab("student-tests");
      return;
    }
    if (item.recommendedTool === "flashcards") {
      setActiveTab("flashcards");
      return;
    }
    setActiveTab("materials");
  };

  if (!student) {
    return (
      <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-slate-600 dark:text-slate-400">Дані студента не знайдено.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
      {/* Editorial Header Summary Card */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Електронна залікова книжка
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {student.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Група {groupLabel} · Залікова книжка {student.book} · Оцінено робіт: {count}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 px-4 py-3 text-center min-w-[115px]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Середній бал
              </div>
              <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-0.5">
                {avg}
                <span className="text-sm font-semibold text-slate-400"> / 100</span>
              </div>
            </div>

            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 px-4 py-3 text-center min-w-[115px]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ECTS · 5-бальна
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {ects.letter} · {toFiveScale(avg)}
              </div>
            </div>

            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 px-4 py-3 min-w-[150px]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Атестація
              </div>
              <div
                className={`text-sm font-bold mt-1 flex items-center gap-1.5 ${
                  isAttested ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {isAttested ? "Атестовано" : "Потребує балів"}
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="academic-btn px-4 py-3 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Друкувати виписку (PDF)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const weak = weakTopics.map((w) => w.title).slice(0, 3);
                openTutorWithPrompt({
                  mode: "student_tutor",
                  initialPrompt: weak.length
                    ? `Допоможи мені підтягнути такі теми з курсу: ${weak.join(", ")}. Мій поточний середній бал — ${avg}. Склади короткий план повторення та 3 перевірочні питання.`
                    : `Мій поточний середній бал — ${avg} (${ects.letter}). Запропонуй поглиблені завдання та поради для підготовки до семестрового контролю.`,
                });
              }}
              className="academic-btn px-4 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap"
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>Розібрати слабкі теми з ШІ-тьютором</span>
            </button>
          </div>
        </div>
      </div>

      {/* Personalized AI Study Plan Section */}
      <section className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>Персональні ШІ-рекомендації за слабкими темами</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {weakTopics.length > 0
                ? `Виявлено тем із балом < 75 або «Н/Б»: ${weakTopics.length}${
                    lowTests.length > 0 ? ` · тестів < 75: ${lowTests.length}` : ""
                  }`
                : "Критичних прогалин не виявлено — план допоможе підсилити результат до рівня A (90+)"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateStudyPlan()}
            disabled={planLoading}
            className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${planLoading ? "animate-spin" : ""}`} />
            <span>
              {planLoading
                ? "Формуємо план…"
                : studyPlan
                  ? "Оновити ШІ-план"
                  : "Сформувати персональний ШІ-план"}
            </span>
          </button>
        </div>

        {planError && (
          <div className="accordion-fade-in rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{planError}</span>
            </span>
            <button
              type="button"
              onClick={() => void handleGenerateStudyPlan()}
              className="font-bold underline whitespace-nowrap"
            >
              Спробувати ще раз
            </button>
          </div>
        )}

        {studyPlan ? (
          <div className="accordion-fade-in space-y-4">
            <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950/70 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Головний фокус плану
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {studyPlan.focusSummary}
                </p>
              </div>
              <div className="md:text-right shrink-0 border-t md:border-t-0 md:border-l border-stone-200 dark:border-slate-800 pt-2 md:pt-0 md:pl-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Орієнтир приросту</div>
                <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                  {studyPlan.targetGain}
                </div>
              </div>
            </div>

            <div className="stagger-grid grid grid-cols-1 md:grid-cols-2 gap-4">
              {studyPlan.recommendations.map((rec, idx) => {
                const prMeta = PRIORITY_META[rec.priority];
                return (
                  <article
                    key={`${rec.topic}-${idx}`}
                    className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-bold ${prMeta.toneClass}`}>{prMeta.label}</span>
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {rec.currentScore}
                        </span>
                      </div>
                      <h4 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                        {rec.topic}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {rec.reason}
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 pt-1">
                        {rec.actionSteps.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-2">
                            <span className="font-mono text-blue-700 dark:text-blue-400 font-bold tabular-nums">
                              {sIdx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRecommendationAction(rec)}
                        className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>{TOOL_LABELS[rec.recommendedTool]}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Натисніть «Сформувати персональний ШІ-план», щоб отримати покрокові рекомендації на основі ваших поточних оцінок, «Н/Б» та результатів тестувань.
            </span>
            {weakTopics.length > 0 && (
              <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                {weakTopics.slice(0, 2).map((w) => w.title).join(" · ")}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Gamification + What-If Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* XP & Badges */}
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Академічний прогрес та XP
              </h3>
            </div>
            <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              Рівень {level} · {xp} XP
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span>Прогрес до рівня {level + 1}</span>
              <span className="font-mono tabular-nums font-semibold">{levelProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-600 dark:bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 p-3 flex items-start gap-2.5">
              <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Відмінник коду
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {avg >= 85 ? "Отримано (бал ≥ 85)" : `Потрібно ще ${Math.max(0, 85 - avg)} б.`}
                </div>
              </div>
            </div>
            <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 p-3 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Майстер флеш-карток
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Засвоєно: {state.flashcardsMasteredIds.length} / {state.flashcards.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveTab("student-tests")}
              className="academic-btn px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Перейти до тестів →
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("flashcards")}
              className="academic-btn px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Повторити флеш-картки →
            </button>
          </div>
        </div>

        {/* What-If Simulator */}
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Симулятор «Що буде, якщо…»
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Прогноз рейтингу</span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <span>Очікуваний бал за наступну роботу</span>
                <span className="font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                  {simScore} / 100
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={simScore}
                onChange={(e) => setSimScore(Number(e.target.value))}
                className="w-full accent-blue-700"
                aria-label="Очікуваний бал"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Кількість майбутніх оцінок:
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSimWeight(w)}
                    className={`academic-tab-btn px-2.5 py-1 rounded-md font-mono font-bold ${
                      simWeight === w
                        ? "bg-blue-700 text-white"
                        : "bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Прогнозований підсумок:
            </span>
            <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {simulatedAvg} · {simEcts.letter} ({toFiveScale(simulatedAvg)})
            </span>
          </div>
        </div>
      </div>

      {/* Discipline Breakdown Strip */}
      {disciplineBreakdown.length > 0 && (
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Успішність за дисциплінами
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Розподіл балів по предметах
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {disciplineBreakdown.map((d) => (
              <div
                key={d.subject}
                className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                    {d.subject}
                  </div>
                  <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                    {d.rated > 0 ? `${d.avg} (${d.ects})` : "—"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      d.avg >= 82
                        ? "bg-emerald-600"
                        : d.avg >= 60
                          ? "bg-blue-700"
                          : "bg-amber-600"
                    }`}
                    style={{ width: `${d.rated > 0 ? d.avg : 0}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Оцінено робіт: {d.rated} з {d.total}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Academic Calendar Widget */}
      <DashboardCalendarWidget
        title={`Календар дедлайнів, тестів і консультацій (${groupLabel})`}
        defaultGroupCode={groupLabel}
      />

      {/* Topic-by-topic Grades Table */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Оцінки за темами та практичними
          </h3>
          <button
            type="button"
            onClick={() => setActiveTab("sandbox")}
            className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            Виконати практичну у Sandbox →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 dark:bg-slate-950 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Дата</th>
                <th className="px-6 py-3">Тема / Робота</th>
                <th className="px-6 py-3">Дисципліна</th>
                <th className="px-6 py-3 text-right">Оцінка (100 / 5)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
              {relevantTopics.map((t) => {
                const raw = student.scores[t.id];
                const tone = getScoreTone(raw);
                return (
                  <tr key={t.id} className="academic-row hover:bg-stone-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {t.date}
                    </td>
                    <td className="px-6 py-3 font-semibold text-slate-900 dark:text-white">{t.title}</td>
                    <td className="px-6 py-3 text-slate-500 dark:text-slate-400">{t.subject ?? "—"}</td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md font-mono text-xs font-bold tabular-nums ${tone}`}
                      >
                        {formatScoreValue(raw, "100")}
                        {typeof raw === "number" ? ` (${toFiveScale(raw)})` : ""}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Test Results & Teacher Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
            Результати онлайн-тестів
          </h3>
          {testResults.length === 0 ? (
            <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
              <span>Ви ще не проходили призначені тести в цій сесії.</span>
              <button
                type="button"
                onClick={() => setActiveTab("student-tests")}
                className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Перейти до тестів
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {testResults.map((r) => (
                <div
                  key={r.id}
                  className="academic-row flex items-center justify-between rounded-xl border border-stone-200 dark:border-slate-800 px-4 py-2.5"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {r.discipline} · {r.completedAt}
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {r.score} / 100
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
            Надіслані роботи та рецензії
          </h3>
          {studentSubmissions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Немає надісланих робіт зі Sandbox або GitHub.
            </p>
          ) : (
            <div className="space-y-3">
              {studentSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="academic-row rounded-xl border border-stone-200 dark:border-slate-800 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {sub.topicTitle}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5" />
                      {sub.status === "approved"
                        ? `Зараховано · ${sub.score ?? "—"} б.`
                        : sub.status === "revision"
                          ? "На доопрацювання"
                          : "Очікує перевірки"}
                    </span>
                  </div>
                  {sub.feedback && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Коментар викладача: {sub.feedback}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Printable Official Student Academic Transcript */}
      <div className="hidden print:block printable-area bg-white text-slate-900 p-6 space-y-5">
        <div className="text-center border-b border-slate-300 pb-4 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            ВСП «Стрийський фаховий коледж ЛНУП»
          </p>
          <h2 className="text-xl font-bold uppercase">
            Академічна картка успішності студента
          </h2>
          <p className="text-sm text-slate-700">
            Студент: <strong>{student.name}</strong> · Група: <strong>{groupLabel}</strong> · Залікова:{" "}
            <strong className="font-mono">{student.book}</strong>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center border border-slate-300 rounded-lg p-3">
          <div>
            <div className="text-xs text-slate-500">Середній бал</div>
            <div className="font-mono text-lg font-bold tabular-nums">{avg} / 100</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Національна · ECTS</div>
            <div className="font-mono text-lg font-bold">
              {toFiveScale(avg)} · {ects.letter}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Статус</div>
            <div className="text-lg font-bold">{isAttested ? "Атестовано" : "Потребує балів"}</div>
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-center">Дата</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Тема / Робота</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Дисципліна</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Оцінка (100 / 5)</th>
            </tr>
          </thead>
          <tbody>
            {relevantTopics.map((t) => {
              const raw = student.scores[t.id];
              return (
                <tr key={t.id}>
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">{t.date}</td>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold">{t.title}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{t.subject ?? "—"}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold">
                    {formatScoreValue(raw, "100")}
                    {typeof raw === "number" ? ` (${toFiveScale(raw)})` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {testResults.length > 0 && (
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold">Складені онлайн-тести</h3>
            <table className="w-full text-xs border-collapse border border-slate-300">
              <tbody>
                {testResults.map((r) => (
                  <tr key={r.id}>
                    <td className="border border-slate-300 px-2 py-1.5 font-semibold">{r.title}</td>
                    <td className="border border-slate-300 px-2 py-1.5">{r.discipline}</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold">
                      {r.score} / 100 ({getEctsGrade(r.score).letter})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pt-4 flex justify-between text-xs text-slate-600">
          <span>Сформовано: {new Date().toLocaleDateString("uk-UA")}</span>
          <span>Викладач: ______________________ {getShortTeacherName(activeTeacher.name)}</span>
        </div>
      </div>
    </div>
  );
};

