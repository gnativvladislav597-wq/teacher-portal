import React, { useMemo, useState } from "react";
import { Bot, ExternalLink, FolderGit2, GraduationCap, Plus, Trash2 } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { localizeGroupLabel } from "../i18n/translations";

export const CapstoneView: React.FC = () => {
  const { state, updateState, showToast, openTutorWithPrompt } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const isEn = state.lang === "en";

  const [groupFilter, setGroupFilter] = useState("Усі");
  const [showAdd, setShowAdd] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [group, setGroup] = useState("К-31");
  const [title, setTitle] = useState("");
  const [repo, setRepo] = useState("");
  const [demo, setDemo] = useState("");

  const groups = useMemo(() => {
    const s = new Set<string>(["Усі"]);
    state.capstones.forEach((c) => s.add(c.group));
    return Array.from(s);
  }, [state.capstones]);

  const filteredCapstones = useMemo(() => {
    if (groupFilter === "Усі") return state.capstones;
    return state.capstones.filter((c) => c.group === groupFilter);
  }, [state.capstones, groupFilter]);

  const stats = useMemo(() => {
    if (filteredCapstones.length === 0) {
      return { count: 0, avgScore: 0, topScore: 0 };
    }
    const totals = filteredCapstones.map((c) => c.total);
    return {
      count: filteredCapstones.length,
      avgScore: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
      topScore: Math.max(...totals),
    };
  }, [filteredCapstones]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !title.trim()) return;
    updateState((prev) => ({
      ...prev,
      capstones: [
        {
          id: `c-${Date.now()}`,
          studentName: studentName.trim(),
          group: group.trim() || "К-31",
          title: title.trim(),
          repo: repo.trim() || "https://github.com",
          demo: demo.trim() || "https://example.com",
          scores: { code: 22, arch: 22, ui: 22, defense: 22 },
          total: 88,
        },
        ...prev.capstones,
      ],
    }));
    setStudentName("");
    setTitle("");
    setRepo("");
    setDemo("");
    setShowAdd(false);
    showToast(
      isEn ? "Capstone project added to showcase" : "Курсовий проєкт додано до вітрини",
      "success"
    );
  };

  const updateCriterion = (
    id: string,
    key: "code" | "arch" | "ui" | "defense",
    val: number
  ) => {
    const clamped = Math.max(0, Math.min(25, val));
    updateState((prev) => ({
      ...prev,
      capstones: prev.capstones.map((c) => {
        if (c.id !== id) return c;
        const nextScores = { ...c.scores, [key]: clamped };
        const total = nextScores.code + nextScores.arch + nextScores.ui + nextScores.defense;
        return { ...c, scores: nextScores, total };
      }),
    }));
  };

  const deleteCapstone = (id: string) => {
    updateState((prev) => ({
      ...prev,
      capstones: prev.capstones.filter((c) => c.id !== id),
    }));
    showToast(
      isEn ? "Project removed from showcase" : "Проєкт вилучено з вітрини",
      "info"
    );
  };

  return (
    <div className="space-y-6">
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5 tracking-tight">
            <GraduationCap className="w-6 h-6 text-blue-700 dark:text-blue-400" />
            {isEn ? "Capstone & Course Projects Showcase" : "Вітрина курсових та дипломних проєктів"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEn
              ? "4-criteria rubric (up to 25 pts each): code quality, architecture, UI/UX, and defense."
              : "Оцінювання за 4 критеріями (до 25 балів кожен): якість коду, архітектура, UI/UX та захист."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg ${
                  groupFilter === g
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {localizeGroupLabel(g, state.lang)}
              </button>
            ))}
          </div>

          {isTeacher && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {isEn ? "Add Project" : "Додати проєкт"}
            </button>
          )}
        </div>
      </div>

      {/* 3-Metric Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Projects Shown" : "Проєктів у добірці"}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
            {stats.count}
          </div>
        </div>
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Average Defense Score" : "Середній бал захисту"}
          </div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
            {stats.avgScore} <span className="text-xs font-semibold text-slate-400">/ 100</span>
          </div>
        </div>
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Highest Score" : "Найвищий бал"}
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {stats.topScore} <span className="text-xs font-semibold text-slate-400">/ 100</span>
          </div>
        </div>
      </div>

      {showAdd && isTeacher && (
        <form
          onSubmit={handleAdd}
          className="accordion-fade-in academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder={isEn ? "Student full name" : "ПІБ студента"}
              required
              className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder={isEn ? "Group (e.g. K-31)" : "Група (напр. К-31)"}
              className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isEn ? "Capstone project title" : "Назва курсового проєкту"}
              required
              className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="url"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder={isEn ? "GitHub repository URL" : "URL репозиторію GitHub"}
              className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="url"
              value={demo}
              onChange={(e) => setDemo(e.target.value)}
              placeholder={isEn ? "Live demo URL" : "URL живого демо"}
              className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 text-xs font-bold text-slate-500"
            >
              {isEn ? "Cancel" : "Скасувати"}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-blue-700 text-white text-xs font-bold"
            >
              {isEn ? "Save Project" : "Зберегти проєкт"}
            </button>
          </div>
        </form>
      )}

      <div
        key={groupFilter}
        className="subtab-fade-in stagger-grid grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        {filteredCapstones.map((c) => {
          const criteria: Array<{ key: "code" | "arch" | "ui" | "defense"; label: string }> = [
            { key: "code", label: isEn ? "Code (0–25)" : "Код (0–25)" },
            { key: "arch", label: isEn ? "Architecture (0–25)" : "Архітектура (0–25)" },
            { key: "ui", label: isEn ? "UI / A11y (0–25)" : "UI / Доступність (0–25)" },
            { key: "defense", label: isEn ? "Defense (0–25)" : "Захист (0–25)" },
          ];
          return (
            <div
              key={c.id}
              className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-blue-700 dark:text-blue-400">
                      {c.studentName} ·{" "}
                      {isEn ? `Group ${localizeGroupLabel(c.group, "en")}` : `Група ${c.group}`}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
                      {c.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-center">
                      <div className="text-[10px] uppercase font-bold opacity-85">
                        {isEn ? "Total" : "Разом"}
                      </div>
                      <div className="text-lg font-extrabold tabular-nums leading-tight">{c.total}</div>
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => deleteCapstone(c.id)}
                        aria-label={isEn ? "Delete project" : "Видалити проєкт"}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-stone-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3 w-full h-1.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      c.total >= 90 ? "bg-emerald-600" : c.total >= 75 ? "bg-blue-600" : "bg-amber-500"
                    }`}
                    style={{ width: `${Math.min(100, c.total)}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
                  {criteria.map((cr) => (
                    <div
                      key={cr.key}
                      className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 p-2.5"
                    >
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {cr.label}
                      </div>
                      {isTeacher ? (
                        <input
                          type="number"
                          min={0}
                          max={25}
                          value={c.scores[cr.key]}
                          onChange={(e) => updateCriterion(c.id, cr.key, Number(e.target.value))}
                          className="mt-1 w-full rounded border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-sm font-bold tabular-nums text-slate-900 dark:text-white"
                        />
                      ) : (
                        <div className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {c.scores[cr.key]} / 25
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={c.repo}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    <FolderGit2 className="w-4 h-4" />
                    {isEn ? "GitHub Repository" : "Репозиторій GitHub"}
                  </a>
                  <a
                    href={c.demo}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {isEn ? "Live Demo" : "Живе демо"}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openTutorWithPrompt({
                      mode: isTeacher ? "teacher_method" : "student_tutor",
                      initialPrompt: isEn
                        ? `Formulate 4 insightful oral defense questions for the capstone project "${c.title}" (student: ${c.studentName}, group ${localizeGroupLabel(c.group, "en")}; current scores — code: ${c.scores.code}/25, architecture: ${c.scores.arch}/25, UI: ${c.scores.ui}/25). Include brief ideal-answer guidelines.`
                        : `Сформулюй 4 змістовні запитання для захисту курсового проєкту «${c.title}» (студент: ${c.studentName}, група ${c.group}; поточні бали — код: ${c.scores.code}/25, архітектура: ${c.scores.arch}/25, UI: ${c.scores.ui}/25). Додай короткі орієнтири ідеальної відповіді.`,
                      openDrawer: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:underline"
                >
                  <Bot className="w-4 h-4" />
                  <span>{isEn ? "AI Defense Questions" : "ШІ-питання до захисту"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
