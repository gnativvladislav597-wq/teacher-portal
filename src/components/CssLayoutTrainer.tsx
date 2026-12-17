import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Copy,
  Grid2X2,
  LayoutGrid,
  Minus,
  Monitor,
  Plus,
  RotateCcw,
  Rows3,
  Smartphone,
  Tablet,
  Target,
} from "lucide-react";
import type { PortalLang } from "../types";

type LayoutMode = "flexbox" | "grid";
type StageViewport = "360px" | "620px" | "100%";
type GridTemplatePreset = "equal" | "auto-fit" | "asymmetric" | "sidebar";

interface FlexContainerState {
  direction: "row" | "row-reverse" | "column" | "column-reverse";
  justifyContent: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
  alignItems: "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
  flexWrap: "nowrap" | "wrap" | "wrap-reverse";
  gap: number;
}

interface GridContainerState {
  columns: number;
  templatePreset: GridTemplatePreset;
  rowHeight: number;
  justifyItems: "stretch" | "start" | "center" | "end";
  alignItems: "stretch" | "start" | "center" | "end";
  gap: number;
}

interface TrainerBoxItem {
  id: number;
  labelUa: string;
  labelEn: string;
  flexGrow: number;
  flexShrink: number;
  flexBasis: "auto" | "120px" | "180px" | "45%";
  flexOrder: number;
  alignSelf: "auto" | "flex-start" | "start" | "center" | "end" | "flex-end" | "stretch";
  colSpan: number;
  rowSpan: number;
  justifySelf: "stretch" | "start" | "center" | "end";
}

interface LayoutChallenge {
  id: string;
  mode: LayoutMode;
  titleUa: string;
  titleEn: string;
  goalUa: string;
  goalEn: string;
  check: (ctx: {
    mode: LayoutMode;
    flex: FlexContainerState;
    grid: GridContainerState;
    items: TrainerBoxItem[];
  }) => boolean;
}

interface CssLayoutTrainerProps {
  lang: PortalLang;
  onApplyToSandbox: (payload: { title: string; html: string; css: string }) => void;
  onNotify: (msg: string, type?: "info" | "success" | "error") => void;
}

const STORAGE_KEY_COMPLETED = "lnup_css_trainer_completed_v1";

const DEFAULT_FLEX: FlexContainerState = {
  direction: "row",
  justifyContent: "flex-start",
  alignItems: "stretch",
  flexWrap: "wrap",
  gap: 12,
};

const DEFAULT_GRID: GridContainerState = {
  columns: 3,
  templatePreset: "equal",
  rowHeight: 96,
  justifyItems: "stretch",
  alignItems: "stretch",
  gap: 12,
};

function createDefaultItems(count = 5): TrainerBoxItem[] {
  const namesUa = ["Навігація", "Картка А", "Картка Б", "Аналітика", "Підсумок", "Медіа", "Форма", "Футер"];
  const namesEn = ["Header", "Card A", "Card B", "Analytics", "Summary", "Media", "Form", "Footer"];
  return Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    labelUa: namesUa[idx % namesUa.length],
    labelEn: namesEn[idx % namesEn.length],
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: "auto",
    flexOrder: 0,
    alignSelf: "auto",
    colSpan: 1,
    rowSpan: 1,
    justifySelf: "stretch",
  }));
}

const CHALLENGES: LayoutChallenge[] = [
  {
    id: "flex-navbar",
    mode: "flexbox",
    titleUa: "01. Навігаційна панель",
    titleEn: "01. Navigation Bar",
    goalUa: "Розподіліть блоки по краях (space-between) і вирівняйте по центру поперечної осі (center).",
    goalEn: "Distribute items across edges (space-between) and center on the cross axis (center).",
    check: ({ mode, flex }) =>
      mode === "flexbox" &&
      flex.direction === "row" &&
      flex.justifyContent === "space-between" &&
      flex.alignItems === "center",
  },
  {
    id: "flex-wrap-cards",
    mode: "flexbox",
    titleUa: "02. Адаптивний ряд із переносом",
    titleEn: "02. Responsive Wrap Row",
    goalUa: "Увімкніть перенос (wrap), встановіть gap ≥ 16px і задайте будь-якому блоку flex-grow ≥ 1.",
    goalEn: "Enable wrap, set gap ≥ 16px, and give at least one item flex-grow ≥ 1.",
    check: ({ mode, flex, items }) =>
      mode === "flexbox" &&
      flex.flexWrap === "wrap" &&
      flex.gap >= 16 &&
      items.some((it) => it.flexGrow >= 1),
  },
  {
    id: "flex-column-stack",
    mode: "flexbox",
    titleUa: "03. Вертикальна колонка",
    titleEn: "03. Vertical Column Stack",
    goalUa: "Перемкніть вісь на column, вирівняйте елементи по центру (align-items: center) та додайте gap ≥ 12px.",
    goalEn: "Switch direction to column, align-items to center, and set gap ≥ 12px.",
    check: ({ mode, flex }) =>
      mode === "flexbox" &&
      flex.direction === "column" &&
      flex.alignItems === "center" &&
      flex.gap >= 12,
  },
  {
    id: "grid-3col-cards",
    mode: "grid",
    titleUa: "04. Класична сітка 3×N",
    titleEn: "04. Classic 3-Column Grid",
    goalUa: "Налаштуйте 3 рівні колонки (equal) із відступом gap ≥ 16px.",
    goalEn: "Configure 3 equal columns with gap ≥ 16px.",
    check: ({ mode, grid }) =>
      mode === "grid" &&
      grid.templatePreset === "equal" &&
      grid.columns === 3 &&
      grid.gap >= 16,
  },
  {
    id: "grid-bento-span",
    mode: "grid",
    titleUa: "05. Bento-макет зі span",
    titleEn: "05. Bento Span Layout",
    goalUa: "Увімкніть 3 або 4 колонки та розтягніть один із блоків на 2 колонки (colSpan = 2).",
    goalEn: "Use 3 or 4 columns and span at least one item across 2 columns (colSpan = 2).",
    check: ({ mode, grid, items }) =>
      mode === "grid" &&
      grid.columns >= 3 &&
      items.some((it) => it.colSpan >= 2),
  },
  {
    id: "grid-sidebar-app",
    mode: "grid",
    titleUa: "06. Макет із бічною панеллю",
    titleEn: "06. Sidebar Workspace Grid",
    goalUa: "Оберіть шаблон «Sidebar 200px 1fr» і встановіть висоту рядка ≥ 104px.",
    goalEn: "Select the “Sidebar 200px 1fr” preset and set row height ≥ 104px.",
    check: ({ mode, grid }) =>
      mode === "grid" &&
      grid.templatePreset === "sidebar" &&
      grid.rowHeight >= 104,
  },
];

function computeGridTemplateColumns(grid: GridContainerState): string {
  switch (grid.templatePreset) {
    case "auto-fit":
      return "repeat(auto-fit, minmax(140px, 1fr))";
    case "asymmetric":
      return grid.columns <= 2 ? "1fr 2fr" : "1fr 2fr 1fr";
    case "sidebar":
      return "200px 1fr";
    case "equal":
    default:
      return `repeat(${grid.columns}, minmax(0, 1fr))`;
  }
}

export const CssLayoutTrainer: React.FC<CssLayoutTrainerProps> = ({
  lang,
  onApplyToSandbox,
  onNotify,
}) => {
  const isEn = lang === "en";

  const [mode, setMode] = useState<LayoutMode>("flexbox");
  const [flex, setFlex] = useState<FlexContainerState>(DEFAULT_FLEX);
  const [grid, setGrid] = useState<GridContainerState>(DEFAULT_GRID);
  const [items, setItems] = useState<TrainerBoxItem[]>(() => createDefaultItems(5));
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [stageViewport, setStageViewport] = useState<StageViewport>("100%");
  const [showGuides, setShowGuides] = useState(true);
  const [activeChallengeId, setActiveChallengeId] = useState<string>(CHALLENGES[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_COMPLETED);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const safeSelectedIdx = Math.min(selectedIdx, Math.max(0, items.length - 1));
  const selectedItem = items[safeSelectedIdx];

  const activeChallenge = useMemo(
    () => CHALLENGES.find((c) => c.id === activeChallengeId) ?? CHALLENGES[0],
    [activeChallengeId]
  );

  // Live challenge evaluation
  useEffect(() => {
    const newlyPassed = CHALLENGES.filter((ch) =>
      ch.check({ mode, flex, grid, items })
    ).map((ch) => ch.id);

    if (newlyPassed.length === 0) return;

    setCompletedIds((prev) => {
      const merged = Array.from(new Set([...prev, ...newlyPassed]));
      if (merged.length !== prev.length) {
        try {
          localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(merged));
        } catch {
          // ignore storage quota errors
        }
      }
      return merged;
    });
  }, [mode, flex, grid, items]);

  const activeChallengePassed = useMemo(
    () => activeChallenge.check({ mode, flex, grid, items }),
    [activeChallenge, mode, flex, grid, items]
  );

  const selectChallenge = (ch: LayoutChallenge) => {
    setActiveChallengeId(ch.id);
    setMode(ch.mode);
  };

  const updateSelectedItem = (patch: Partial<TrainerBoxItem>) => {
    setItems((prev) =>
      prev.map((it, idx) => (idx === safeSelectedIdx ? { ...it, ...patch } : it))
    );
  };

  const addItem = () => {
    if (items.length >= 8) return;
    const nextId = items.reduce((m, it) => Math.max(m, it.id), 0) + 1;
    const namesUa = ["Секція", "Віджет", "Графік", "Нотатка", "Блок", "Панель", "Медіа", "Підвал"];
    const namesEn = ["Section", "Widget", "Chart", "Note", "Block", "Panel", "Media", "Footer"];
    setItems((prev) => [
      ...prev,
      {
        id: nextId,
        labelUa: `${namesUa[(nextId - 1) % namesUa.length]} ${nextId}`,
        labelEn: `${namesEn[(nextId - 1) % namesEn.length]} ${nextId}`,
        flexGrow: 0,
        flexShrink: 1,
        flexBasis: "auto",
        flexOrder: 0,
        alignSelf: "auto",
        colSpan: 1,
        rowSpan: 1,
        justifySelf: "stretch",
      },
    ]);
    setSelectedIdx(items.length);
  };

  const removeLastItem = () => {
    if (items.length <= 2) return;
    setItems((prev) => prev.slice(0, -1));
    setSelectedIdx((prev) => Math.min(prev, items.length - 2));
  };

  const resetTrainer = () => {
    setFlex(DEFAULT_FLEX);
    setGrid(DEFAULT_GRID);
    setItems(createDefaultItems(5));
    setSelectedIdx(0);
    onNotify(isEn ? "Layout trainer reset" : "Параметри тренажера скинуто", "info");
  };

  const gridTemplateColumns = computeGridTemplateColumns(grid);

  const generatedCss = useMemo(() => {
    const lines: string[] = [
      "* { box-sizing: border-box; }",
      "body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }",
      "",
    ];

    if (mode === "flexbox") {
      lines.push(".layout-container {");
      lines.push("  display: flex;");
      lines.push(`  flex-direction: ${flex.direction};`);
      lines.push(`  justify-content: ${flex.justifyContent};`);
      lines.push(`  align-items: ${flex.alignItems};`);
      lines.push(`  flex-wrap: ${flex.flexWrap};`);
      lines.push(`  gap: ${flex.gap}px;`);
      lines.push("  padding: 16px;");
      lines.push("  background: #ffffff;");
      lines.push("  border: 1px solid #e2e8f0;");
      lines.push("  border-radius: 14px;");
      lines.push("  min-height: 220px;");
      lines.push("}");
    } else {
      lines.push(".layout-container {");
      lines.push("  display: grid;");
      lines.push(`  grid-template-columns: ${gridTemplateColumns};`);
      lines.push(`  grid-auto-rows: minmax(${grid.rowHeight}px, auto);`);
      lines.push(`  justify-items: ${grid.justifyItems};`);
      lines.push(`  align-items: ${grid.alignItems};`);
      lines.push(`  gap: ${grid.gap}px;`);
      lines.push("  padding: 16px;");
      lines.push("  background: #ffffff;");
      lines.push("  border: 1px solid #e2e8f0;");
      lines.push("  border-radius: 14px;");
      lines.push("}");
    }

    lines.push("");
    lines.push(".layout-item {");
    lines.push("  padding: 14px 16px;");
    lines.push("  border-radius: 10px;");
    lines.push("  background: #eff6ff;");
    lines.push("  border: 1px solid #bfdbfe;");
    lines.push("  font-weight: 600;");
    lines.push("  color: #1e3a8a;");
    lines.push("}");

    items.forEach((it, idx) => {
      const overrides: string[] = [];
      if (mode === "flexbox") {
        if (it.flexGrow !== 0) overrides.push(`flex-grow: ${it.flexGrow};`);
        if (it.flexShrink !== 1) overrides.push(`flex-shrink: ${it.flexShrink};`);
        if (it.flexBasis !== "auto") overrides.push(`flex-basis: ${it.flexBasis};`);
        if (it.flexOrder !== 0) overrides.push(`order: ${it.flexOrder};`);
        if (it.alignSelf !== "auto") overrides.push(`align-self: ${it.alignSelf};`);
      } else {
        if (it.colSpan > 1) overrides.push(`grid-column: span ${it.colSpan};`);
        if (it.rowSpan > 1) overrides.push(`grid-row: span ${it.rowSpan};`);
        if (it.justifySelf !== "stretch") overrides.push(`justify-self: ${it.justifySelf};`);
        if (it.alignSelf !== "auto") overrides.push(`align-self: ${it.alignSelf};`);
      }
      if (overrides.length > 0) {
        lines.push(`.item-${idx + 1} { ${overrides.join(" ")} }`);
      }
    });

    return lines.join("\n");
  }, [mode, flex, grid, gridTemplateColumns, items]);

  const generatedHtml = useMemo(() => {
    const children = items
      .map(
        (it, idx) =>
          `  <div class="layout-item item-${idx + 1}">0${idx + 1} · ${isEn ? it.labelEn : it.labelUa}</div>`
      )
      .join("\n");
    return `<section class="layout-container">\n${children}\n</section>`;
  }, [items, isEn]);

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(generatedCss);
      onNotify(isEn ? "CSS copied to clipboard" : "CSS-код скопійовано", "success");
    } catch {
      onNotify(isEn ? "Could not copy CSS" : "Не вдалося скопіювати CSS", "error");
    }
  };

  const applyToSandbox = () => {
    onApplyToSandbox({
      title:
        mode === "flexbox"
          ? isEn
            ? "Flexbox Layout Practice"
            : "Практика CSS Flexbox"
          : isEn
            ? "CSS Grid Layout Practice"
            : "Практика CSS Grid",
      html: generatedHtml,
      css: generatedCss,
    });
  };

  const isColumnDirection = flex.direction === "column" || flex.direction === "column-reverse";

  return (
    <div className="space-y-4">
      {/* Mode Switcher + Guided Challenges Bar */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode("flexbox")}
              className={`academic-tab-btn px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                mode === "flexbox"
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" />
              <span>CSS Flexbox</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("grid")}
              className={`academic-tab-btn px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                mode === "grid"
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>CSS Grid</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold tabular-nums">
              {isEn ? "Completed tasks:" : "Виконано завдань:"}{" "}
              <strong className="text-slate-900 dark:text-white">
                {completedIds.length} / {CHALLENGES.length}
              </strong>
            </span>
            <button
              type="button"
              onClick={resetTrainer}
              className="academic-btn px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? "Reset" : "Скинути"}</span>
            </button>
            <button
              type="button"
              onClick={applyToSandbox}
              className="academic-btn px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{isEn ? "Open in Code Editor" : "Перенести у редактор"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Guided Practice Challenges */}
        <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {CHALLENGES.map((ch) => {
              const done = completedIds.includes(ch.id);
              const active = ch.id === activeChallengeId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChallenge(ch)}
                  className={`academic-tab-btn px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200"
                      : done
                        ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300"
                        : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Target className="w-3 h-3 opacity-60 shrink-0" />
                  )}
                  <span>{isEn ? ch.titleEn : ch.titleUa}</span>
                </button>
              );
            })}
          </div>

          <div
            key={activeChallenge.id}
            className="subtab-fade-in flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/80 dark:bg-slate-950/60"
          >
            <div className="text-slate-700 dark:text-slate-200">
              <span className="font-bold text-slate-900 dark:text-white mr-1.5">
                {isEn ? activeChallenge.titleEn : activeChallenge.titleUa}:
              </span>
              {isEn ? activeChallenge.goalEn : activeChallenge.goalUa}
            </div>
            <span
              className={`font-bold shrink-0 inline-flex items-center gap-1 ${
                activeChallengePassed
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {activeChallengePassed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isEn ? "Completed" : "Виконано"}</span>
                </>
              ) : (
                <span>{isEn ? "In Progress" : "У процесі"}</span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: Left/Top Interactive Stage (~60%) + Right Control Deck (~40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Zone (7 cols): Live Interactive Stage */}
        <div className="lg:col-span-7 academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
          {/* Stage Toolbar */}
          <div className="px-4 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-white">
                {isEn ? "Interactive Canvas" : "Інтерактивне полотно"}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {mode === "flexbox"
                  ? `${flex.direction} · ${flex.justifyContent} · gap ${flex.gap}px`
                  : `${gridTemplateColumns} · gap ${grid.gap}px`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 border border-stone-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={removeLastItem}
                  disabled={items.length <= 2}
                  title={isEn ? "Remove last block" : "Прибрати блок"}
                  aria-label={isEn ? "Remove last block" : "Прибрати блок"}
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-rose-600 disabled:opacity-40"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 tabular-nums px-1">
                  {items.length} {isEn ? "items" : "бл."}
                </span>
                <button
                  type="button"
                  onClick={addItem}
                  disabled={items.length >= 8}
                  title={isEn ? "Add block" : "Додати блок"}
                  aria-label={isEn ? "Add block" : "Додати блок"}
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-emerald-600 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                title={isEn ? "Toggle axis & grid guides" : "Показати напрямні осей"}
                aria-label={isEn ? "Toggle axis & grid guides" : "Показати напрямні осей"}
                className={`p-1.5 rounded-lg border transition-colors ${
                  showGuides
                    ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-400"
                    : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500"
                }`}
              >
                <Grid2X2 className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
                {([
                  { w: "360px" as const, icon: <Smartphone className="w-3.5 h-3.5" />, label: isEn ? "Mobile" : "Мобільний" },
                  { w: "620px" as const, icon: <Tablet className="w-3.5 h-3.5" />, label: isEn ? "Tablet" : "Планшет" },
                  { w: "100%" as const, icon: <Monitor className="w-3.5 h-3.5" />, label: isEn ? "Full" : "Повна" },
                ]).map((vp) => (
                  <button
                    key={vp.w}
                    type="button"
                    onClick={() => setStageViewport(vp.w)}
                    title={vp.label}
                    aria-label={vp.label}
                    className={`academic-tab-btn px-2 py-1 ${
                      stageViewport === vp.w
                        ? "bg-slate-900 dark:bg-blue-700 text-white"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {vp.icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Axis / Grid Visual Guide Strip */}
          {showGuides && (
            <div className="px-4 py-2 bg-[#fdfcfa] dark:bg-slate-950/70 border-b border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
              {mode === "flexbox" ? (
                <>
                  <span>
                    {isEn ? "Main Axis:" : "Головна вісь:"}{" "}
                    <strong className="text-blue-700 dark:text-sky-400">
                      {isColumnDirection ? "↓ vertical" : "→ horizontal"} ({flex.direction})
                    </strong>
                  </span>
                  <span>
                    {isEn ? "Cross Axis:" : "Поперечна вісь:"}{" "}
                    <strong className="text-indigo-700 dark:text-indigo-300">
                      {isColumnDirection ? "→ horizontal" : "↓ vertical"} ({flex.alignItems})
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    grid-template-columns:{" "}
                    <strong className="text-blue-700 dark:text-sky-400">{gridTemplateColumns}</strong>
                  </span>
                  <span>
                    grid-auto-rows:{" "}
                    <strong className="text-indigo-700 dark:text-indigo-300 tabular-nums">
                      minmax({grid.rowHeight}px, auto)
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}

          {/* Live CSS Playground Canvas */}
          <div
            className="p-4 sm:p-5 overflow-x-auto bg-[#faf9f6] dark:bg-slate-950 min-h-[340px]"
            style={
              showGuides
                ? {
                    backgroundImage:
                      "radial-gradient(rgba(100,116,139,0.22) 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }
                : undefined
            }
          >
            <div
              className="mx-auto bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-xl p-4 shadow-xs transition-[width] duration-200"
              style={{
                width: stageViewport,
                maxWidth: "100%",
                minHeight: "290px",
                display: mode === "flexbox" ? "flex" : "grid",
                ...(mode === "flexbox"
                  ? {
                      flexDirection: flex.direction,
                      justifyContent: flex.justifyContent,
                      alignItems: flex.alignItems,
                      flexWrap: flex.flexWrap,
                      gap: `${flex.gap}px`,
                    }
                  : {
                      gridTemplateColumns,
                      gridAutoRows: `minmax(${grid.rowHeight}px, auto)`,
                      justifyItems: grid.justifyItems,
                      alignItems: grid.alignItems,
                      gap: `${grid.gap}px`,
                    }),
              }}
            >
              {items.map((it, idx) => {
                const isSelected = idx === safeSelectedIdx;
                const hasCustomProps =
                  mode === "flexbox"
                    ? it.flexGrow !== 0 ||
                      it.flexShrink !== 1 ||
                      it.flexBasis !== "auto" ||
                      it.flexOrder !== 0 ||
                      it.alignSelf !== "auto"
                    : it.colSpan > 1 ||
                      it.rowSpan > 1 ||
                      it.justifySelf !== "stretch" ||
                      it.alignSelf !== "auto";

                const itemStyle: React.CSSProperties =
                  mode === "flexbox"
                    ? {
                        flexGrow: it.flexGrow,
                        flexShrink: it.flexShrink,
                        flexBasis: it.flexBasis,
                        order: it.flexOrder,
                        alignSelf: it.alignSelf,
                      }
                    : {
                        gridColumn: it.colSpan > 1 ? `span ${it.colSpan}` : undefined,
                        gridRow: it.rowSpan > 1 ? `span ${it.rowSpan}` : undefined,
                        justifySelf: it.justifySelf,
                        alignSelf: it.alignSelf,
                      };

                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    style={itemStyle}
                    className={`academic-card text-left rounded-xl border p-3.5 transition-all cursor-pointer select-none ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/90 dark:bg-blue-950/60 ring-2 ring-blue-500/25"
                        : "border-stone-200 dark:border-slate-700 bg-stone-50/90 dark:bg-slate-800/80 hover:border-blue-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      <span>0{idx + 1}</span>
                      {hasCustomProps && (
                        <span className="text-blue-700 dark:text-sky-400 font-bold">
                          {isEn ? "custom" : "змінено"}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                      {isEn ? it.labelEn : it.labelUa}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {mode === "flexbox"
                        ? `grow:${it.flexGrow} · ${it.flexBasis}`
                        : `col:${it.colSpan} · row:${it.rowSpan}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-2 bg-stone-50 dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>
              {isEn
                ? "Click any block on the canvas to customize its individual item properties."
                : "Натисніть на будь-який блок на полотні, щоб налаштувати його індивідуальні властивості."}
            </span>
            <span className="font-mono tabular-nums">
              {isEn ? `Selected: #0${safeSelectedIdx + 1}` : `Обрано: #0${safeSelectedIdx + 1}`}
            </span>
          </div>
        </div>

        {/* Right Zone (5 cols): Container & Item Control Deck */}
        <div className="lg:col-span-5 space-y-4">
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 text-xs">
            <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {mode === "flexbox"
                ? isEn
                  ? "Container Properties (.layout-container)"
                  : "Властивості контейнера (.layout-container)"
                : isEn
                  ? "Grid Container (.layout-container)"
                  : "Сітка контейнера (.layout-container)"}
            </div>

            {mode === "flexbox" ? (
              <div key="ctrl-flex" className="subtab-fade-in space-y-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    flex-direction
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["row", "row-reverse", "column", "column-reverse"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setFlex((p) => ({ ...p, direction: val }))}
                        className={`academic-tab-btn px-2.5 py-1.5 rounded-lg border font-mono text-[11px] font-semibold ${
                          flex.direction === val
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-sky-300"
                            : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      justify-content
                    </label>
                    <select
                      value={flex.justifyContent}
                      onChange={(e) =>
                        setFlex((p) => ({
                          ...p,
                          justifyContent: e.target.value as FlexContainerState["justifyContent"],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"].map(
                        (v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      align-items
                    </label>
                    <select
                      value={flex.alignItems}
                      onChange={(e) =>
                        setFlex((p) => ({
                          ...p,
                          alignItems: e.target.value as FlexContainerState["alignItems"],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["stretch", "flex-start", "center", "flex-end", "baseline"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    flex-wrap
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["nowrap", "wrap", "wrap-reverse"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setFlex((p) => ({ ...p, flexWrap: val }))}
                        className={`academic-tab-btn px-2 py-1.5 rounded-lg border font-mono text-[11px] font-semibold ${
                          flex.flexWrap === val
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-sky-300"
                            : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <label htmlFor="flex-gap-range">gap</label>
                    <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                      {flex.gap}px
                    </span>
                  </div>
                  <input
                    id="flex-gap-range"
                    type="range"
                    min={0}
                    max={32}
                    step={4}
                    value={flex.gap}
                    onChange={(e) => setFlex((p) => ({ ...p, gap: Number(e.target.value) }))}
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>
            ) : (
              <div key="ctrl-grid" className="subtab-fade-in space-y-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {isEn ? "Column Pattern (grid-template-columns)" : "Шаблон колонок (grid-template-columns)"}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: "equal" as const, ua: "Рівні (repeat 1fr)", en: "Equal (repeat 1fr)" },
                      { id: "auto-fit" as const, ua: "Auto-fit minmax", en: "Auto-fit minmax" },
                      { id: "asymmetric" as const, ua: "Асиметрична 1fr 2fr", en: "Asymmetric 1fr 2fr" },
                      { id: "sidebar" as const, ua: "Sidebar 200px 1fr", en: "Sidebar 200px 1fr" },
                    ]).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setGrid((p) => ({ ...p, templatePreset: preset.id }))}
                        className={`academic-tab-btn px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold text-left ${
                          grid.templatePreset === preset.id
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-sky-300"
                            : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {isEn ? preset.en : preset.ua}
                      </button>
                    ))}
                  </div>
                </div>

                {grid.templatePreset === "equal" && (
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="grid-cols-range">
                        {isEn ? "Columns count" : "Кількість колонок"}
                      </label>
                      <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                        {grid.columns}
                      </span>
                    </div>
                    <input
                      id="grid-cols-range"
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={grid.columns}
                      onChange={(e) => setGrid((p) => ({ ...p, columns: Number(e.target.value) }))}
                      className="w-full accent-blue-700"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      justify-items
                    </label>
                    <select
                      value={grid.justifyItems}
                      onChange={(e) =>
                        setGrid((p) => ({
                          ...p,
                          justifyItems: e.target.value as GridContainerState["justifyItems"],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["stretch", "start", "center", "end"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      align-items
                    </label>
                    <select
                      value={grid.alignItems}
                      onChange={(e) =>
                        setGrid((p) => ({
                          ...p,
                          alignItems: e.target.value as GridContainerState["alignItems"],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["stretch", "start", "center", "end"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="grid-rowh-range">
                        {isEn ? "Min row height" : "Мін. висота рядка"}
                      </label>
                      <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                        {grid.rowHeight}px
                      </span>
                    </div>
                    <input
                      id="grid-rowh-range"
                      type="range"
                      min={64}
                      max={144}
                      step={8}
                      value={grid.rowHeight}
                      onChange={(e) => setGrid((p) => ({ ...p, rowHeight: Number(e.target.value) }))}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="grid-gap-range">gap</label>
                      <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                        {grid.gap}px
                      </span>
                    </div>
                    <input
                      id="grid-gap-range"
                      type="range"
                      min={0}
                      max={32}
                      step={4}
                      value={grid.gap}
                      onChange={(e) => setGrid((p) => ({ ...p, gap: Number(e.target.value) }))}
                      className="w-full accent-blue-700"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Selected Child Item Inspector */}
          {selectedItem && (
            <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {isEn
                    ? `Item #0${safeSelectedIdx + 1} · ${selectedItem.labelEn}`
                    : `Блок #0${safeSelectedIdx + 1} · ${selectedItem.labelUa}`}
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  .item-{safeSelectedIdx + 1}
                </span>
              </div>

              {mode === "flexbox" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="item-grow">flex-grow</label>
                      <span className="font-mono tabular-nums">{selectedItem.flexGrow}</span>
                    </div>
                    <input
                      id="item-grow"
                      type="range"
                      min={0}
                      max={3}
                      step={1}
                      value={selectedItem.flexGrow}
                      onChange={(e) => updateSelectedItem({ flexGrow: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="item-order">order</label>
                      <span className="font-mono tabular-nums">{selectedItem.flexOrder}</span>
                    </div>
                    <input
                      id="item-order"
                      type="range"
                      min={-1}
                      max={3}
                      step={1}
                      value={selectedItem.flexOrder}
                      onChange={(e) => updateSelectedItem({ flexOrder: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      flex-basis
                    </label>
                    <select
                      value={selectedItem.flexBasis}
                      onChange={(e) =>
                        updateSelectedItem({
                          flexBasis: e.target.value as TrainerBoxItem["flexBasis"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["auto", "120px", "180px", "45%"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      align-self
                    </label>
                    <select
                      value={selectedItem.alignSelf}
                      onChange={(e) =>
                        updateSelectedItem({
                          alignSelf: e.target.value as TrainerBoxItem["alignSelf"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["auto", "flex-start", "center", "flex-end", "stretch"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="item-colspan">grid-column span</label>
                      <span className="font-mono tabular-nums">{selectedItem.colSpan}</span>
                    </div>
                    <input
                      id="item-colspan"
                      type="range"
                      min={1}
                      max={3}
                      step={1}
                      value={selectedItem.colSpan}
                      onChange={(e) => updateSelectedItem({ colSpan: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      <label htmlFor="item-rowspan">grid-row span</label>
                      <span className="font-mono tabular-nums">{selectedItem.rowSpan}</span>
                    </div>
                    <input
                      id="item-rowspan"
                      type="range"
                      min={1}
                      max={2}
                      step={1}
                      value={selectedItem.rowSpan}
                      onChange={(e) => updateSelectedItem({ rowSpan: Number(e.target.value) })}
                      className="w-full accent-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      justify-self
                    </label>
                    <select
                      value={selectedItem.justifySelf}
                      onChange={(e) =>
                        updateSelectedItem({
                          justifySelf: e.target.value as TrainerBoxItem["justifySelf"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["stretch", "start", "center", "end"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      align-self
                    </label>
                    <select
                      value={selectedItem.alignSelf}
                      onChange={(e) =>
                        updateSelectedItem({
                          alignSelf: e.target.value as TrainerBoxItem["alignSelf"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-900 dark:text-white"
                    >
                      {["auto", "start", "center", "end", "stretch"].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Generated CSS Output Bar */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-900 dark:text-white">
            {isEn ? "Generated CSS3 Code" : "Згенерований CSS3-код"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyCss}
              className="academic-btn px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isEn ? "Copy CSS" : "Копіювати CSS"}</span>
            </button>
            <button
              type="button"
              onClick={applyToSandbox}
              className="academic-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{isEn ? "Apply to Sandbox" : "Застосувати у Sandbox"}</span>
            </button>
          </div>
        </div>
        <pre className="p-4 bg-[#fdfcfa] dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
          <code>{generatedCss}</code>
        </pre>
      </div>
    </div>
  );
};
