import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  ExternalLink,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import type { RubricEvaluation, SubmissionItem } from "../types";
import {
  formatRubricSummaryForFeedback,
  parseJsonResponse,
  parseRubricEvaluation,
} from "../utils/aiClient";
import { getEctsGrade } from "../utils/grades";
import {
  evaluateSubmissionLocally,
  FEEDBACK_QUICK_TEMPLATES,
  INSTANT_SCORE_PRESETS,
} from "../utils/instantGrading";
import { RubricMatrixCard } from "./RubricMatrixCard";

export function HomeworkReviewView() {
  const {
    state,
    reviewSubmission,
    batchReviewSubmissions,
    openReportForTarget,
    submitLinkWork,
    setActiveTab,
    showToast,
  } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const isEn = state.lang === "en";

  const [activeSub, setActiveSub] = useState<SubmissionItem | null>(null);
  const [scoreInput, setScoreInput] = useState("90");
  const [feedbackInput, setFeedbackInput] = useState("");
  const [targetTopicId, setTargetTopicId] = useState(state.topics[1]?.id || state.topics[0]?.id || "");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "revision">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [rubricLoading, setRubricLoading] = useState(false);
  const [rubricResult, setRubricResult] = useState<RubricEvaluation | null>(null);

  // Batch instant grading selection & settings
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchScore, setBatchScore] = useState("95");
  const [batchFeedback, setBatchFeedback] = useState(
    isEn
      ? FEEDBACK_QUICK_TEMPLATES[0].textEn
      : FEEDBACK_QUICK_TEMPLATES[0].textUa
  );
  const [batchTopicId, setBatchTopicId] = useState("");

  // Student GitHub / Link submission modal
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [subTitle, setSubTitle] = useState("");
  const [subUrl, setSubUrl] = useState("");
  const [subTopicId, setSubTopicId] = useState(state.topics[1]?.id || state.topics[0]?.id || "");

  const visibleBase = useMemo(() => {
    return state.submissions.filter((sub) => {
      if (!isTeacher && state.currentUser?.role === "student") {
        return sub.studentId === state.currentUser.id;
      }
      return true;
    });
  }, [state.submissions, isTeacher, state.currentUser]);

  const statusCounts = useMemo(
    () => ({
      all: visibleBase.length,
      pending: visibleBase.filter((s) => s.status === "pending").length,
      approved: visibleBase.filter((s) => s.status === "approved").length,
      revision: visibleBase.filter((s) => s.status === "revision").length,
    }),
    [visibleBase]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleBase.filter((sub) => {
      if (statusFilter !== "all" && sub.status !== statusFilter) return false;
      if (
        q &&
        !sub.studentName.toLowerCase().includes(q) &&
        !sub.topicTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleBase, statusFilter, searchQuery]);

  const pendingQueue = useMemo(
    () => visibleBase.filter((s) => s.status === "pending"),
    [visibleBase]
  );

  const openReview = (sub: SubmissionItem) => {
    setActiveSub(sub);
    setScoreInput(sub.score !== null ? String(sub.score) : "90");
    setFeedbackInput(sub.feedback || "");
    setTargetTopicId(sub.topicId || state.topics[1]?.id || state.topics[0]?.id || "");
    setRubricResult(null);
  };

  const handleInstantRowGrade = (sub: SubmissionItem, score: number | null, status: "approved" | "revision") => {
    const resolvedTopic = sub.topicId || batchTopicId || state.topics[1]?.id || state.topics[0]?.id || "";
    const defaultFeedback =
      status === "revision"
        ? isEn
          ? FEEDBACK_QUICK_TEMPLATES[3].textEn
          : FEEDBACK_QUICK_TEMPLATES[3].textUa
        : sub.feedback?.trim() ||
          (score && score >= 90
            ? isEn
              ? FEEDBACK_QUICK_TEMPLATES[0].textEn
              : FEEDBACK_QUICK_TEMPLATES[0].textUa
            : isEn
              ? FEEDBACK_QUICK_TEMPLATES[1].textEn
              : FEEDBACK_QUICK_TEMPLATES[1].textUa);

    reviewSubmission(sub.id, status, score, defaultFeedback, resolvedTopic || undefined);
    setSelectedIds((prev) => prev.filter((id) => id !== sub.id));
  };

  const handleSaveReview = (status: "approved" | "revision", advanceNext = false) => {
    if (!activeSub) return;
    const num = parseInt(scoreInput, 10);
    if (status === "approved" && (Number.isNaN(num) || num < 0 || num > 100)) {
      showToast(isEn ? "Enter a valid score from 0 to 100" : "Введіть коректний бал від 0 до 100", "error");
      return;
    }

    const currentId = activeSub.id;
    reviewSubmission(
      currentId,
      status,
      status === "approved" ? num : null,
      feedbackInput.trim(),
      targetTopicId
    );
    setSelectedIds((prev) => prev.filter((id) => id !== currentId));

    if (advanceNext) {
      const nextSub = pendingQueue.find((s) => s.id !== currentId);
      if (nextSub) {
        openReview(nextSub);
        return;
      }
      showToast(
        isEn ? "All pending submissions reviewed!" : "Усі роботи з черги перевірено!",
        "success"
      );
    }
    setActiveSub(null);
  };

  const handleInstantLocalRubric = () => {
    if (!activeSub) return;
    const evaluated = evaluateSubmissionLocally(activeSub, state.lang);
    setRubricResult(evaluated);
    setScoreInput(String(evaluated.totalScore));
    if (!feedbackInput.trim()) {
      setFeedbackInput(formatRubricSummaryForFeedback(evaluated));
    }
    showToast(
      isEn
        ? `Instant evaluation ready: ${evaluated.totalScore}/100`
        : `Миттєву оцінку сформовано: ${evaluated.totalScore}/100`,
      "success"
    );
  };

  const requestAiFeedback = async () => {
    if (!activeSub?.code) return;
    setAiReviewLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sandbox_review",
          lang: state.lang,
          prompt: `Назва роботи: ${activeSub.topicTitle}\nСтудент: ${activeSub.studentName}\n\nHTML:\n${activeSub.code.html}\n\nCSS:\n${activeSub.code.css}\n\nJS:\n${activeSub.code.js}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "AI analysis failed" : "Помилка ШІ-аналізу"
      );
      setFeedbackInput(String(data.text || "").trim());
      showToast(isEn ? "Review draft generated" : "Чернетку рецензії згенеровано", "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Помилка ШІ-запиту", "error");
    } finally {
      setAiReviewLoading(false);
    }
  };

  const requestAiRubric = async () => {
    if (!activeSub) return;
    setRubricLoading(true);
    try {
      const workPayload = activeSub.code
        ? `HTML:\n${activeSub.code.html}\n\nCSS:\n${activeSub.code.css}\n\nJS:\n${activeSub.code.js}`
        : `Посилання на роботу: ${activeSub.url || "не вказано"}. Оціни відповідність назві та сформуй орієнтовну методичну рубрику з коментарями для перевірки репозиторію.`;

      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "rubric_json",
          lang: state.lang,
          prompt: `Оціни роботу студента за 4 критеріями.\nНазва роботи: ${activeSub.topicTitle}\nСтудент: ${activeSub.studentName}\n\n${workPayload}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "AI rubric failed" : "Помилка ШІ-оцінювання за рубрикою"
      );
      const parsed = parseRubricEvaluation(String(data.text || ""));
      setRubricResult(parsed);
      showToast(
        isEn ? `AI rubric ready: ${parsed.totalScore}/100` : `ШІ-рубрика сформована: ${parsed.totalScore}/100`,
        "success"
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Не вдалося сформувати рубрику", "error");
    } finally {
      setRubricLoading(false);
    }
  };

  const handleCriterionScoreChange = (idx: number, nextScore: number) => {
    setRubricResult((prev) => {
      if (!prev) return prev;
      const nextCriteria = prev.criteria.map((c, i) =>
        i === idx ? { ...c, score: nextScore } : c
      );
      const totalScore = Math.max(
        0,
        Math.min(100, nextCriteria.reduce((acc, c) => acc + c.score, 0))
      );
      return { ...prev, criteria: nextCriteria, totalScore };
    });
  };

  const applyRubricToForm = () => {
    if (!rubricResult) return;
    setScoreInput(String(rubricResult.totalScore));
    setFeedbackInput(formatRubricSummaryForFeedback(rubricResult));
    showToast(
      isEn
        ? `Applied ${rubricResult.totalScore} pts and review to form`
        : `Застосовано ${rubricResult.totalScore} балів та рецензію у форму`,
      "success"
    );
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchGrade = (status: "approved" | "revision") => {
    if (selectedIds.length === 0) return;
    const num = parseInt(batchScore, 10);
    if (status === "approved" && (Number.isNaN(num) || num < 0 || num > 100)) {
      showToast(isEn ? "Enter a valid batch score (0–100)" : "Вкажіть коректний бал (0–100)", "error");
      return;
    }
    batchReviewSubmissions(
      selectedIds,
      status,
      status === "approved" ? num : null,
      batchFeedback.trim(),
      batchTopicId || undefined
    );
    setSelectedIds([]);
  };

  const handleStudentSubmitLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.currentUser) {
      showToast(
        isEn ? "Sign in as a student to submit work" : "Увійдіть у кабінет студента, щоб надіслати роботу",
        "error"
      );
      return;
    }
    if (!/^https?:\/\//i.test(subUrl.trim())) {
      showToast(isEn ? "Enter a valid URL starting with https://" : "Вкажіть коректне посилання з https://", "error");
      return;
    }
    submitLinkWork(subTitle.trim() || (isEn ? "Practical Assignment" : "Практична робота"), subUrl.trim(), subTopicId);
    setSubmitModalOpen(false);
    setSubTitle("");
    setSubUrl("");
  };

  const previewDoc = activeSub?.code
    ? `<!DOCTYPE html><html><head><style>${activeSub.code.css}</style></head><body>${activeSub.code.html}<script>${activeSub.code.js}<\/script></body></html>`
    : "";

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((sub) => selectedIds.includes(sub.id));

  return (
    <div className="space-y-5">
      {/* Editorial Header & Instant Controls */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {isTeacher
                ? isEn
                  ? "Instant Assessment Queue & Gradebook Sync"
                  : "Миттєве оцінювання робіт і синхронізація з журналом"
                : isEn
                  ? "Practical Works & Lecturer Reviews"
                  : "Практичні роботи та результати перевірки"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
              {isTeacher
                ? isEn
                  ? "Instant Grading & Code Review"
                  : "Перевірка робіт та миттєве оцінювання"
                : isEn
                  ? "My Submissions & Reviews"
                  : "Мої здані роботи та рецензії"}
            </h2>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2 tabular-nums">
              <span>
                {isEn ? `Total: ${statusCounts.all}` : `Усього: ${statusCounts.all}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                {isEn ? `Pending: ${statusCounts.pending}` : `Очікують: ${statusCounts.pending}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {isEn ? `Approved: ${statusCounts.approved}` : `Зараховано: ${statusCounts.approved}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isTeacher && (
              <>
                {pendingQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openReview(pendingQueue[0])}
                    className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      {isEn
                        ? `Grade Queue (${pendingQueue.length})`
                        : `Перевірити чергу (${pendingQueue.length})`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openReportForTarget({ kind: "submissions" })}
                  className="academic-btn px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  <span>{isEn ? "PDF Protocol" : "PDF-протокол оцінювання"}</span>
                </button>
              </>
            )}

            {!isTeacher && (
              <>
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(true)}
                  className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? "Submit GitHub / Link" : "Надіслати GitHub"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("sandbox")}
                  className="academic-btn px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold hover:bg-stone-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{isEn ? "Open Sandbox" : "У Sandbox"}</span>
                </button>
                {state.currentUser?.role === "student" && typeof state.currentUser.id === "number" && (
                  <button
                    type="button"
                    onClick={() =>
                      openReportForTarget({
                        kind: "student",
                        studentId: Number(state.currentUser!.id),
                      })
                    }
                    className="academic-btn px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold hover:bg-stone-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    <span>{isEn ? "My PDF Transcript" : "Моя PDF-виписка"}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1 bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 p-1 rounded-xl text-xs font-semibold">
            {[
              { id: "all" as const, label: isEn ? "All" : "Усі" },
              { id: "pending" as const, label: isEn ? "Pending" : "Очікують" },
              { id: "approved" as const, label: isEn ? "Approved" : "Зараховані" },
              { id: "revision" as const, label: isEn ? "Revision" : "Доопрацювання" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg tabular-nums whitespace-nowrap ${
                  statusFilter === f.id
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {f.label} ({statusCounts[f.id]})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isEn ? "Search student or topic…" : "Пошук студента або теми…"}
                className="pl-8 pr-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-xs w-56"
              />
            </div>

            {isTeacher && statusCounts.pending > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(pendingQueue.map((s) => s.id))}
                className="academic-btn px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 whitespace-nowrap"
              >
                {isEn
                  ? `Select pending (${pendingQueue.length})`
                  : `Обрати очікувані (${pendingQueue.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Batch Instant Grading Bar (appears when teacher selects 1+ rows) */}
        {isTeacher && selectedIds.length > 0 && (
          <div className="accordion-fade-in p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-blue-900 dark:text-blue-200 tabular-nums">
                {isEn
                  ? `Batch Instant Grading: ${selectedIds.length} selected`
                  : `Масове миттєве оцінювання: обрано ${selectedIds.length}`}
              </div>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold"
              >
                {isEn ? "Clear selection" : "Зняти виділення"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
              <div className="md:col-span-3 flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={batchScore}
                  onChange={(e) => setBatchScore(e.target.value)}
                  aria-label={isEn ? "Batch score" : "Бал для групи робіт"}
                  className="w-16 px-2.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold tabular-nums"
                />
                {INSTANT_SCORE_PRESETS.slice(0, 3).map((p) => (
                  <button
                    key={p.score}
                    type="button"
                    onClick={() => setBatchScore(String(p.score))}
                    className={`px-2 py-2 rounded-lg border font-bold tabular-nums ${
                      batchScore === String(p.score)
                        ? "border-blue-700 bg-blue-700 text-white"
                        : "border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {p.score}
                  </button>
                ))}
              </div>

              <select
                value={batchTopicId}
                onChange={(e) => setBatchTopicId(e.target.value)}
                aria-label={isEn ? "Override journal column" : "Колонка журналу"}
                className="md:col-span-3 px-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
              >
                <option value="">
                  {isEn ? "Use each work's own topic" : "За темою кожної роботи"}
                </option>
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={batchFeedback}
                onChange={(e) => setBatchFeedback(e.target.value)}
                placeholder={isEn ? "Quick feedback comment…" : "Швидкий коментар для журналу…"}
                className="md:col-span-4 px-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />

              <div className="md:col-span-2 flex gap-1.5 justify-end">
                <button
                  type="button"
                  onClick={() => handleBatchGrade("approved")}
                  className="academic-btn px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isEn ? "Grade All" : "Зарахувати"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleBatchGrade("revision")}
                  className="academic-btn px-2.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold whitespace-nowrap"
                >
                  {isEn ? "Revise" : "Доопр."}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Submissions Table with 1-Click Instant Grading */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-b border-stone-200 dark:border-slate-800">
                {isTeacher && (
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={() => {
                        if (allFilteredSelected) setSelectedIds([]);
                        else setSelectedIds(filtered.map((s) => s.id));
                      }}
                      aria-label={isEn ? "Select all visible submissions" : "Обрати всі видимі роботи"}
                      className="w-4 h-4 accent-blue-700"
                    />
                  </th>
                )}
                <th className="p-3 font-bold">{isEn ? "Student" : "Студент"}</th>
                <th className="p-3 font-bold">{isEn ? "Assignment & Review" : "Тема / рецензія"}</th>
                <th className="p-3 font-bold">{isEn ? "Format" : "Формат"}</th>
                <th className="p-3 font-bold">{isEn ? "Date" : "Дата"}</th>
                <th className="p-3 font-bold text-center">{isEn ? "Status" : "Статус"}</th>
                <th className="p-3 font-bold text-center">{isEn ? "Score" : "Оцінка"}</th>
                {isTeacher && (
                  <th className="p-3 font-bold text-center">
                    {isEn ? "1-Click Grade" : "Миттєва оцінка"}
                  </th>
                )}
                <th className="p-3 font-bold text-right">{isEn ? "Actions" : "Дії"}</th>
              </tr>
            </thead>
            <tbody
              key={statusFilter}
              className="subtab-fade-in divide-y divide-stone-200 dark:divide-slate-800"
            >
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isTeacher ? 9 : 7} className="p-8 text-center text-slate-500">
                    {isEn
                      ? "No submissions match the current filter."
                      : "Немає зданих робіт за вибраним фільтром. Надішліть код із розділу Code Sandbox."}
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => {
                  const isChecked = selectedIds.includes(sub.id);
                  const ects = sub.score !== null ? getEctsGrade(sub.score).letter : null;
                  return (
                    <tr
                      key={sub.id}
                      className={`academic-row hover:bg-stone-50 dark:hover:bg-slate-800/40 ${
                        isChecked ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                      }`}
                    >
                      {isTeacher && (
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectRow(sub.id)}
                            aria-label={`${isEn ? "Select" : "Обрати"} ${sub.studentName}`}
                            className="w-4 h-4 accent-blue-700"
                          />
                        </td>
                      )}
                      <td className="p-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {sub.studentName}
                      </td>
                      <td className="p-3 max-w-xs">
                        <div className="font-semibold text-blue-700 dark:text-blue-400">
                          {sub.topicTitle}
                        </div>
                        {sub.feedback && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-start gap-1">
                            <MessageSquare className="w-3 h-3 mt-0.5 shrink-0" />
                            <span className="line-clamp-2">{sub.feedback}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {sub.kind === "sandbox" ? (
                          <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-300">
                            <Code2 className="w-3.5 h-3.5" />
                            Sandbox
                          </span>
                        ) : (
                          <a
                            href={sub.url || "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            GitHub
                          </a>
                        )}
                      </td>
                      <td className="p-3 tabular-nums text-slate-500 whitespace-nowrap">{sub.date}</td>
                      <td className="p-3 text-center font-semibold whitespace-nowrap">
                        {sub.status === "pending" && (
                          <span className="text-amber-700 dark:text-amber-400">
                            {isEn ? "Pending" : "Очікує"}
                          </span>
                        )}
                        {sub.status === "approved" && (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {isEn ? "Approved" : "Зараховано"}
                          </span>
                        )}
                        {sub.status === "revision" && (
                          <span className="text-rose-700 dark:text-rose-400">
                            {isEn ? "Revision" : "Доопрацювання"}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center font-extrabold tabular-nums whitespace-nowrap">
                        {sub.score !== null ? (
                          <span>
                            {sub.score} <span className="text-slate-400 font-semibold">· {ects}</span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      {isTeacher && (
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1">
                            {[95, 85, 75].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleInstantRowGrade(sub, preset, "approved")}
                                title={
                                  isEn
                                    ? `Approve immediately with ${preset} pts`
                                    : `Миттєво зарахувати на ${preset} балів у журнал`
                                }
                                className={`px-2 py-1 rounded-md border font-mono text-[11px] font-bold tabular-nums transition-colors ${
                                  sub.status === "approved" && sub.score === preset
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400"
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleInstantRowGrade(sub, null, "revision")}
                              title={isEn ? "Return for revision" : "Повернути на доопрацювання"}
                              className={`px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                sub.status === "revision"
                                  ? "border-amber-600 bg-amber-500 text-slate-950"
                                  : "border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-700"
                              }`}
                            >
                              {isEn ? "Rev." : "Доопр."}
                            </button>
                          </div>
                        </td>
                      )}
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReview(sub)}
                            className="academic-btn px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 text-white font-semibold hover:opacity-90"
                          >
                            {isTeacher ? (isEn ? "Inspect" : "Перевірити") : isEn ? "Details" : "Деталі"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openReportForTarget({
                                kind: isTeacher ? "parent" : "student",
                                studentId: sub.studentId,
                                submissionId: sub.id,
                              })
                            }
                            title={
                              isEn
                                ? "Generate official PDF report for this student"
                                : "Сформувати офіційний PDF-звіт для викладача / батьків"
                            }
                            className="academic-btn p-1.5 rounded-lg border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-700 hover:text-blue-700"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review & Instant Rubric Modal */}
      {activeSub && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setActiveSub(null)}
        >
          <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-4xl w-full border border-stone-200 dark:border-slate-700 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base truncate">{activeSub.topicTitle}</h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  {activeSub.studentName} · {activeSub.date}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = activeSub.studentId;
                    setActiveSub(null);
                    openReportForTarget({
                      kind: isTeacher ? "parent" : "student",
                      studentId: targetId,
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{isEn ? "PDF Report" : "PDF-звіт"}</span>
                </button>
                <button type="button" onClick={() => setActiveSub(null)} aria-label={isEn ? "Close" : "Закрити"}>
                  <X className="w-5 h-5 text-slate-400 hover:text-white" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar flex-1">
              {activeSub.code ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-slate-950 text-slate-100 overflow-x-auto max-h-40">
                      <div className="text-amber-400 font-bold mb-1">HTML</div>
                      <pre className="whitespace-pre-wrap">{activeSub.code.html}</pre>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 text-slate-100 overflow-x-auto max-h-40">
                      <div className="text-blue-400 font-bold mb-1">CSS</div>
                      <pre className="whitespace-pre-wrap">{activeSub.code.css}</pre>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 text-slate-100 overflow-x-auto max-h-40">
                      <div className="text-yellow-300 font-bold mb-1">JavaScript</div>
                      <pre className="whitespace-pre-wrap">{activeSub.code.js}</pre>
                    </div>
                  </div>
                  <div className="border border-stone-200 dark:border-slate-700 rounded-xl overflow-hidden min-h-[260px] bg-white">
                    <div className="px-3 py-2 bg-stone-100 text-slate-700 text-xs font-bold border-b border-stone-200">
                      {isEn ? "Live Render Preview" : "Результат рендерингу"}
                    </div>
                    <iframe
                      title={isEn ? "Student submission preview" : "Перегляд роботи студента"}
                      sandbox="allow-scripts"
                      srcDoc={previewDoc}
                      className="w-full h-72 border-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
                  <span>{isEn ? "External repository / link:" : "Зовнішній репозиторій / посилання:"}</span>
                  <a
                    href={activeSub.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{activeSub.url}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}

              {isTeacher && (
                <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-500 mb-1">
                        {isEn ? "Journal Gradebook Column" : "Колонка журналу для оцінки"}
                      </label>
                      <select
                        value={targetTopicId}
                        onChange={(e) => setTargetTopicId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-semibold"
                      >
                        {state.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-500 mb-1">
                        {isEn ? "Score (0–100)" : "Бал (0–100)"}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={scoreInput}
                          onChange={(e) => setScoreInput(e.target.value)}
                          className="w-full sm:w-20 px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold tabular-nums"
                        />
                        <div className="flex flex-wrap items-center gap-1">
                          {["100", "95", "90", "82", "74", "60"].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setScoreInput(preset)}
                              className={`px-2.5 py-2 rounded-lg border font-bold tabular-nums transition-colors ${
                                scoreInput === preset
                                  ? "border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300"
                                  : "border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Feedback Templates + Instant Rubric + AI Tools */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-bold text-slate-500">
                        {isEn ? "Lecturer Feedback & Assessment" : "Коментар / зауваження викладача"}
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={handleInstantLocalRubric}
                          className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{isEn ? "Instant Code Audit (0ms)" : "Миттєва автооцінка коду"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={requestAiRubric}
                          disabled={rubricLoading}
                          className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 disabled:opacity-50"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>
                            {rubricLoading
                              ? isEn
                                ? "Scoring rubric…"
                                : "Формую рубрику…"
                              : isEn
                                ? "AI Rubric (4 criteria)"
                                : "ШІ-рубрика"}
                          </span>
                        </button>
                        {activeSub.code && (
                          <button
                            type="button"
                            onClick={requestAiFeedback}
                            disabled={aiReviewLoading}
                            className="text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1 disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {aiReviewLoading
                                ? isEn
                                  ? "Analyzing…"
                                  : "Аналізую…"
                                : isEn
                                  ? "AI Review Draft"
                                  : "ШІ-рецензія"}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 1-Click Feedback Templates */}
                    <div className="flex flex-wrap gap-1.5">
                      {FEEDBACK_QUICK_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            setFeedbackInput(isEn ? tpl.textEn : tpl.textUa)
                          }
                          className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-600 transition-colors"
                        >
                          {isEn ? tpl.labelEn : tpl.labelUa}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      value={feedbackInput}
                      onChange={(e) => setFeedbackInput(e.target.value)}
                      placeholder={
                        isEn
                          ? "Code strengths and recommended improvements…"
                          : "Сильні сторони коду та що варто покращити…"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  </div>

                  {rubricResult && (
                    <RubricMatrixCard
                      evaluation={rubricResult}
                      editable={true}
                      onChangeScore={handleCriterionScoreChange}
                      onApplyToReview={applyRubricToForm}
                    />
                  )}

                  <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSaveReview("revision", false)}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
                    >
                      {isEn ? "Return for Revision" : "На доопрацювання"}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {pendingQueue.some((s) => s.id !== activeSub.id) && (
                        <button
                          type="button"
                          onClick={() => handleSaveReview("approved", true)}
                          className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5"
                        >
                          <span>{isEn ? "Save & Next" : "Зарахувати і далі"}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSaveReview("approved", false)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isEn ? "Approve & Sync" : "Зарахувати в журнал"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!isTeacher && (
                <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {isEn ? "Lecturer Evaluation Result" : "Результат перевірки викладача"}
                    </span>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span
                        className={`font-bold ${
                          activeSub.status === "approved"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : activeSub.status === "revision"
                              ? "text-rose-700 dark:text-rose-400"
                              : "text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {activeSub.status === "approved"
                          ? isEn
                            ? "Approved"
                            : "Зараховано"
                          : activeSub.status === "revision"
                            ? isEn
                              ? "Needs Revision"
                              : "Потрібне доопрацювання"
                            : isEn
                              ? "Pending Review"
                              : "Очікує перевірки"}
                      </span>
                      {activeSub.score !== null && (
                        <span className="font-mono font-extrabold text-blue-700 dark:text-blue-400">
                          {activeSub.score}/100 ({getEctsGrade(activeSub.score).letter})
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeSub.feedback?.trim()
                      ? activeSub.feedback
                      : activeSub.status === "pending"
                        ? isEn
                          ? "Queued for review. Lecturer feedback and gradebook score will appear here."
                          : "Робота в черзі на перевірку. Після рецензування тут з’явиться коментар викладача та оцінка в журналі."
                        : isEn
                          ? "No lecturer feedback comment provided."
                          : "Коментар викладача не додано."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Student Submit GitHub / URL Modal */}
      {submitModalOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setSubmitModalOpen(false)}
        >
          <form
            onSubmit={handleStudentSubmitLink}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-stone-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-stone-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
                {isEn ? "Submit Assignment Link" : "Здати роботу через посилання"}
              </h3>
              <button type="button" onClick={() => setSubmitModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Gradebook Topic" : "Тема в журналі"}
              </label>
              <select
                value={subTopicId}
                onChange={(e) => setSubTopicId(e.target.value)}
                className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              >
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Assignment Title" : "Назва роботи"}
              </label>
              <input
                required
                value={subTitle}
                onChange={(e) => setSubTitle(e.target.value)}
                placeholder={isEn ? "e.g., Lab 1. Responsive Grid" : "Напр.: Лабораторна 1. Адаптивна сітка"}
                className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Repository or Google Drive URL" : "URL репозиторію або Google Диску"}
              </label>
              <input
                required
                type="url"
                value={subUrl}
                onChange={(e) => setSubUrl(e.target.value)}
                placeholder="https://github.com/username/project"
                className="w-full bg-stone-50 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 font-bold"
              >
                {isEn ? "Cancel" : "Скасувати"}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                {isEn ? "Send to Lecturer" : "Надіслати викладачу"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
