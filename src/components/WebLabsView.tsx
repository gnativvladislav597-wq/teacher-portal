import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FlaskConical,
  Grid2X2,
  Monitor,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Tablet,
  WrapText,
  XCircle,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { WEB_LAB_ASSIGNMENTS, type WebLabAssignment } from "../data/webLabsData";
import {
  runLabValidation,
  type CodeValidationIssue,
  type DomLayoutMetrics,
} from "../utils/htmlCssValidator";
import { formatCodeSnippet } from "../utils/sandboxTests";
import { CodeEditorPane } from "./CodeEditorPane";

interface StoredLabProgress {
  html: string;
  css: string;
  submitted?: boolean;
  bestScore?: number;
}

type StoredLabsMap = Record<string, StoredLabProgress>;
type ValidatorTab = "all" | "html" | "css";

const STORAGE_KEY_LABS = "lnup_web_labs_drafts_v1";

function loadStoredLabs(): StoredLabsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LABS);
    return raw ? (JSON.parse(raw) as StoredLabsMap) : {};
  } catch {
    return {};
  }
}

function buildLabPreviewDoc(html: string, css: string, runId: number, isEn: boolean): string {
  const probeScript = `<script>(function(){
    var RUN=${runId};
    function measure(){
      try{
        var all=Array.from(document.querySelectorAll('*'));
        var hasFlex=false, hasGrid=false, flexBetweenCentered=false, gridCols=0;
        for(var i=0;i<all.length;i++){
          var st=getComputedStyle(all[i]);
          if(st.display==='flex'||st.display==='inline-flex'){
            hasFlex=true;
            if(st.justifyContent==='space-between'&&st.alignItems==='center'){
              flexBetweenCentered=true;
            }
          }
          if(st.display==='grid'||st.display==='inline-grid'){
            hasGrid=true;
            if(st.gridTemplateColumns&&st.gridTemplateColumns!=='none'){
              gridCols=Math.max(gridCols, st.gridTemplateColumns.split(' ').length);
            }
          }
        }
        parent.postMessage({
          weblab:1,
          run:RUN,
          metrics:{
            hasFlexContainer:hasFlex,
            hasGridContainer:hasGrid,
            gridColumnsCount:gridCols,
            flexBetweenAndCentered:flexBetweenCentered,
            navLinkCount:document.querySelectorAll('nav a').length,
            semanticLandmarksCount:document.querySelectorAll('header,nav,main,section,article,aside,footer').length,
            imagesWithoutAlt:document.querySelectorAll('img:not([alt]), img[alt=""]').length,
            inputsMissingLabel:0
          }
        },'*');
      }catch(e){}
    }
    if(document.readyState==='complete'){measure();}
    else{window.addEventListener('load',measure);}
    setTimeout(measure, 60);
  })();<\/script>`;

  return `<!DOCTYPE html><html lang="${isEn ? "en" : "uk"}"><head><meta charset="utf-8"><style>${css}</style></head><body>${html}${probeScript}</body></html>`;
}

export function WebLabsView() {
  const { state, updateState, setActiveTab, submitSandboxWork, showToast, openTutorWithPrompt } =
    usePortal();
  const isEn = state.lang === "en";

  const [storedMap, setStoredMap] = useState<StoredLabsMap>(() => loadStoredLabs());
  const [selectedLabId, setSelectedLabId] = useState<string>(WEB_LAB_ASSIGNMENTS[0].id);
  const [activeCodeTab, setActiveCodeTab] = useState<"html" | "css">("html");
  const [validatorTab, setValidatorTab] = useState<ValidatorTab>("all");
  const [viewportWidth, setViewportWidth] = useState<"375px" | "768px" | "100%">("100%");
  const [showBlueprintGrid, setShowBlueprintGrid] = useState(true);
  const [domMetrics, setDomMetrics] = useState<DomLayoutMetrics | undefined>(undefined);

  const runIdRef = useRef(1);

  const activeLab: WebLabAssignment = useMemo(
    () => WEB_LAB_ASSIGNMENTS.find((l) => l.id === selectedLabId) ?? WEB_LAB_ASSIGNMENTS[0],
    [selectedLabId]
  );

  const currentDraft = storedMap[activeLab.id] ?? {
    html: activeLab.starterHtml,
    css: activeLab.starterCss,
    submitted: false,
    bestScore: 0,
  };

  const [html, setHtml] = useState(currentDraft.html);
  const [css, setCss] = useState(currentDraft.css);

  // Sync editor buffers when switching lab
  useEffect(() => {
    const entry = storedMap[activeLab.id];
    setHtml(entry?.html ?? activeLab.starterHtml);
    setCss(entry?.css ?? activeLab.starterCss);
    setDomMetrics(undefined);
    runIdRef.current += 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLab.id]);

  // Live validation report
  const report = useMemo(
    () =>
      runLabValidation({
        html,
        css,
        criteria: activeLab.criteria,
        domMetrics,
        lang: state.lang,
      }),
    [html, css, activeLab.criteria, domMetrics, state.lang]
  );

  // Persist draft edits & best score cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setStoredMap((prev) => {
        const existing = prev[activeLab.id];
        const nextBest = Math.max(existing?.bestScore ?? 0, report.score);
        const nextMap: StoredLabsMap = {
          ...prev,
          [activeLab.id]: {
            html,
            css,
            submitted: existing?.submitted ?? false,
            bestScore: nextBest,
          },
        };
        try {
          localStorage.setItem(STORAGE_KEY_LABS, JSON.stringify(nextMap));
        } catch {
          // ignore storage quota
        }
        return nextMap;
      });
    }, 280);
    return () => clearTimeout(timer);
  }, [html, css, activeLab.id, report.score]);

  // Listen to live iframe DOM computed-style metrics
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!e.data || e.data.weblab !== 1 || e.data.run !== runIdRef.current) return;
      if (e.data.metrics) {
        setDomMetrics(e.data.metrics as DomLayoutMetrics);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const previewSrcDoc = useMemo(() => {
    runIdRef.current += 1;
    return buildLabPreviewDoc(html, css, runIdRef.current, isEn);
  }, [html, css, isEn]);

  const completedCount = useMemo(() => {
    return WEB_LAB_ASSIGNMENTS.filter((lab) => {
      const entry = storedMap[lab.id];
      return (entry?.bestScore ?? 0) >= 85 || entry?.submitted;
    }).length;
  }, [storedMap]);

  const avgBestScore = useMemo(() => {
    const scores = WEB_LAB_ASSIGNMENTS.map((lab) => {
      if (lab.id === activeLab.id) return Math.max(storedMap[lab.id]?.bestScore ?? 0, report.score);
      return storedMap[lab.id]?.bestScore ?? 0;
    });
    const sum = scores.reduce((a, b) => a + b, 0);
    return Math.round(sum / WEB_LAB_ASSIGNMENTS.length);
  }, [storedMap, activeLab.id, report.score]);

  const handleFormat = () => {
    if (activeCodeTab === "html") {
      setHtml((prev) => formatCodeSnippet("html", prev));
    } else {
      setCss((prev) => formatCodeSnippet("css", prev));
    }
    showToast(isEn ? "Code formatted" : "Код відформатовано", "success");
  };

  const handleResetLab = () => {
    setHtml(activeLab.starterHtml);
    setCss(activeLab.starterCss);
    showToast(
      isEn ? "Lab reset to starter template" : "Скинуто до стартового шаблону ЛР",
      "info"
    );
  };

  const handleRunValidationToast = () => {
    if (report.errorCount === 0 && report.passedCriteriaCount === report.totalCriteriaCount) {
      showToast(
        isEn
          ? `Validation passed! Score: ${report.score}/100`
          : `Валідацію пройдено успішно! Результат: ${report.score}/100`,
        "success"
      );
    } else {
      showToast(
        isEn
          ? `Checked: ${report.passedCriteriaCount}/${report.totalCriteriaCount} criteria, ${report.errorCount} syntax error(s)`
          : `Перевірено: критеріїв ${report.passedCriteriaCount}/${report.totalCriteriaCount}, помилок ${report.errorCount}`,
        report.errorCount > 0 ? "error" : "info"
      );
    }
  };

  const handleOpenInSandbox = () => {
    const labTitle = isEn ? activeLab.titleEn : activeLab.titleUa;
    updateState((prev) => ({
      ...prev,
      sandboxDraft: {
        tpl: "blank",
        title: labTitle,
        html,
        css,
        js: "",
      },
    }));
    setActiveTab("sandbox");
    showToast(
      isEn ? "Opened lab code in Code Sandbox" : "Код лабораторної відкрито в Code Sandbox",
      "success"
    );
  };

  const handleSubmitLab = () => {
    if (!state.currentUser) {
      showToast(
        isEn ? "Sign in to submit your lab work" : "Увійдіть у кабінет, щоб здати лабораторну",
        "error"
      );
      return;
    }
    const labTitle = `${isEn ? activeLab.titleEn : activeLab.titleUa} (${report.score}/100)`;
    submitSandboxWork(labTitle, { html, css, js: "" }, activeLab.topicId);
    setStoredMap((prev) => {
      const nextMap: StoredLabsMap = {
        ...prev,
        [activeLab.id]: {
          html,
          css,
          submitted: true,
          bestScore: Math.max(prev[activeLab.id]?.bestScore ?? 0, report.score),
        },
      };
      try {
        localStorage.setItem(STORAGE_KEY_LABS, JSON.stringify(nextMap));
      } catch {
        // ignore
      }
      return nextMap;
    });
  };

  const displayedIssues: CodeValidationIssue[] = useMemo(() => {
    if (validatorTab === "html") return report.htmlIssues;
    if (validatorTab === "css") return report.cssIssues;
    return [...report.htmlIssues, ...report.cssIssues];
  }, [validatorTab, report.htmlIssues, report.cssIssues]);

  const htmlErrorCount = report.htmlIssues.filter((i) => i.severity === "error").length;
  const cssErrorCount = report.cssIssues.filter((i) => i.severity === "error").length;

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {isEn
              ? "Course: Web Technologies & Web Design · Specialty 121 SE"
              : "Дисципліна: WEB-технології та WEB-дизайн · Спеціальність 121 ПЗ"}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5 tracking-tight flex items-center gap-2.5">
            <FlaskConical className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>
              {isEn
                ? "Interactive HTML & CSS Labs"
                : "Лабораторні роботи з валідацією HTML / CSS"}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEn
              ? "Practice semantic HTML5, Flexbox, CSS Grid, and WCAG forms with instant built-in code validation."
              : "Практикум із семантики HTML5, Flexbox, CSS Grid і доступних форм із миттєвою вбудованою перевіркою коду."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {isEn ? "Completed:" : "Виконано:"}{" "}
              <strong className="text-slate-900 dark:text-white">
                {completedCount}/{WEB_LAB_ASSIGNMENTS.length}
              </strong>
            </span>
            <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span>
              {isEn ? "Avg:" : "Середній:"}{" "}
              <strong className="text-blue-700 dark:text-sky-400">{avgBestScore}/100</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleRunValidationToast}
            className="academic-btn px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isEn ? "Validate HTML/CSS" : "Перевірити HTML/CSS"}</span>
          </button>

          <button
            type="button"
            onClick={handleSubmitLab}
            className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEn ? "Submit Lab" : "Здати викладачу"}</span>
          </button>
        </div>
      </div>

      {/* 5-Lab Curriculum Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {WEB_LAB_ASSIGNMENTS.map((lab) => {
          const active = lab.id === activeLab.id;
          const saved = storedMap[lab.id];
          const labScore = active
            ? report.score
            : saved?.bestScore ?? 0;
          const isSubmitted = Boolean(saved?.submitted);
          const isPassed = labScore >= 85;

          return (
            <button
              key={lab.id}
              type="button"
              onClick={() => setSelectedLabId(lab.id)}
              className={`academic-card text-left rounded-2xl border p-4 transition-all ${
                active
                  ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/20"
                  : "border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {isEn ? `Lab #${lab.number}` : `ЛР №${lab.number}`} · {lab.estimatedMin}{" "}
                  {isEn ? "min" : "хв"}
                </span>
                <span
                  className={`font-mono font-bold ${
                    isPassed
                      ? "text-emerald-700 dark:text-emerald-400"
                      : labScore > 0
                        ? "text-blue-700 dark:text-sky-400"
                        : "text-slate-400"
                  }`}
                >
                  {labScore}/100
                </span>
              </div>
              <div className="font-bold text-xs text-slate-900 dark:text-white mt-1.5 leading-snug line-clamp-2">
                {isEn
                  ? lab.titleEn.replace(/^Lab #\d+\s*·\s*/, "")
                  : lab.titleUa.replace(/^ЛР №\d+\s*·\s*/, "")}
              </div>
              <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold">
                {isSubmitted ? (
                  <span className="text-blue-700 dark:text-sky-400 inline-flex items-center gap-1">
                    <ClipboardCheck className="w-3 h-3" />
                    {isEn ? "Submitted" : "Здано викладачу"}
                  </span>
                ) : isPassed ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {isEn ? "Validated" : "Валідацію пройдено"}
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    {isEn ? lab.difficultyEn : lab.difficultyUa}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Two-Zone Interactive Lab Workspace */}
      <div
        key={activeLab.id}
        className="subtab-fade-in grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left Zone (6 cols): Task Checklist + HTML5/CSS3 Code Editor */}
        <div className="lg:col-span-6 space-y-4">
          {/* Lab Brief & Real-time Acceptance Checklist */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isEn ? activeLab.titleEn : activeLab.titleUa}
              </h3>
              <span className="font-mono text-xs font-bold tabular-nums text-blue-700 dark:text-sky-400">
                {report.passedCriteriaCount}/{report.totalCriteriaCount}{" "}
                {isEn ? "criteria" : "вимог"}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isEn ? activeLab.goalEn : activeLab.goalUa}
            </p>

            <div className="divide-y divide-stone-100 dark:divide-slate-800 border-t border-stone-100 dark:border-slate-800 pt-2">
              {report.criteriaResults.map((cr) => (
                <div key={cr.id} className="py-2.5 flex items-start gap-2.5 text-xs">
                  {cr.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`font-semibold ${
                        cr.passed
                          ? "text-emerald-800 dark:text-emerald-300"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {cr.label}
                    </div>
                    {!cr.passed && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {cr.hint}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Syntax-Highlighted HTML5 / CSS3 Editor */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <div className="px-3 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-stone-200/60 dark:bg-slate-950 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveCodeTab("html")}
                  className={`academic-tab-btn px-3 py-1 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 ${
                    activeCodeTab === "html"
                      ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-sky-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span>HTML5</span>
                  {htmlErrorCount > 0 && (
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 tabular-nums">
                      ({htmlErrorCount})
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCodeTab("css")}
                  className={`academic-tab-btn px-3 py-1 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 ${
                    activeCodeTab === "css"
                      ? "bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span>CSS3</span>
                  {cssErrorCount > 0 && (
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 tabular-nums">
                      ({cssErrorCount})
                    </span>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={handleFormat}
                  className="academic-btn px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <WrapText className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                  <span>{isEn ? "Format" : "Форматувати"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetLab}
                  className="academic-btn px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? "Reset" : "Скинути"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenInSandbox}
                  className="academic-btn px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                >
                  <Code2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>{isEn ? "Sandbox" : "У Sandbox"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openTutorWithPrompt({
                      discipline: "WEB-технології та WEB-дизайн",
                      codeSnippet: `<!-- HTML -->\n${html}\n\n/* CSS */\n${css}`,
                      initialPrompt: isEn
                        ? `Help me fix HTML/CSS validation issues for "${activeLab.titleEn}". Current validation score: ${report.score}/100.`
                        : `Допоможи розібратися з валідацією HTML/CSS для «${activeLab.titleUa}». Поточний результат: ${report.score}/100.`,
                    })
                  }
                  className="academic-btn px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-blue-700 dark:text-sky-400 inline-flex items-center gap-1"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>{isEn ? "Hint" : "Підказка ШІ"}</span>
                </button>
              </div>
            </div>

            <div key={activeCodeTab} className="subtab-fade-in">
              <CodeEditorPane
                language={activeCodeTab}
                value={activeCodeTab === "html" ? html : css}
                onChange={(val) => (activeCodeTab === "html" ? setHtml(val) : setCss(val))}
                onRunShortcut={handleRunValidationToast}
                ariaLabel={`${activeCodeTab.toUpperCase()} editor`}
                minHeightClass="min-h-[380px]"
              />
            </div>
          </div>
        </div>

        {/* Right Zone (6 cols): Live Preview + HTML5/CSS3 Validation Report */}
        <div className="lg:col-span-6 space-y-4">
          {/* Live Preview Stage */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col h-[360px]">
            <div className="px-4 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  {isEn ? "Live Output Preview" : "Живий перегляд результату"}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {viewportWidth === "100%" ? "Desktop" : viewportWidth}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBlueprintGrid((v) => !v)}
                  title={isEn ? "Toggle alignment grid" : "Сітка вирівнювання"}
                  aria-label={isEn ? "Toggle alignment grid" : "Сітка вирівнювання"}
                  className={`p-1.5 rounded-lg border ${
                    showBlueprintGrid
                      ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-400"
                      : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  <Grid2X2 className="w-3.5 h-3.5" />
                </button>
                <div className="inline-flex rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
                  {([
                    { w: "375px" as const, icon: <Smartphone className="w-3.5 h-3.5" />, label: isEn ? "Phone" : "Телефон" },
                    { w: "768px" as const, icon: <Tablet className="w-3.5 h-3.5" />, label: isEn ? "Tablet" : "Планшет" },
                    { w: "100%" as const, icon: <Monitor className="w-3.5 h-3.5" />, label: isEn ? "Desktop" : "ПК" },
                  ]).map((vp) => (
                    <button
                      key={vp.w}
                      type="button"
                      onClick={() => setViewportWidth(vp.w)}
                      title={vp.label}
                      aria-label={vp.label}
                      className={`academic-tab-btn px-2 py-1 ${
                        viewportWidth === vp.w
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

            <div
              className="flex-1 p-2.5 overflow-auto bg-[#faf9f6] dark:bg-slate-950"
              style={
                showBlueprintGrid
                  ? {
                      backgroundImage:
                        "radial-gradient(rgba(100,116,139,0.22) 1px, transparent 1px)",
                      backgroundSize: "16px 16px",
                    }
                  : undefined
              }
            >
              <iframe
                title={isEn ? "Lab work live preview" : "Живий перегляд лабораторної роботи"}
                sandbox="allow-scripts"
                srcDoc={previewSrcDoc}
                style={{ width: viewportWidth }}
                className="h-full mx-auto block bg-white border border-stone-200 dark:border-slate-700 rounded-xl shadow-xs transition-[width] duration-200"
              />
            </div>
          </div>

          {/* HTML5 & CSS3 Validation Console */}
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 ${
                    report.errorCount === 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                />
                <span className="font-bold text-slate-900 dark:text-white">
                  {isEn ? "HTML5 & CSS3 Validator" : "Валідатор HTML5 та CSS3"}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-sky-400">
                  {report.score}/100
                </span>
              </div>

              <div className="flex items-center gap-1 bg-stone-200/60 dark:bg-slate-950 p-1 rounded-xl">
                {([
                  { id: "all" as const, label: isEn ? "All" : "Усі" },
                  { id: "html" as const, label: "HTML5" },
                  { id: "css" as const, label: "CSS3" },
                ]).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setValidatorTab(t.id)}
                    className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold ${
                      validatorTab === t.id
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Metrics Strip */}
            <div className="px-4 py-2 border-b border-stone-100 dark:border-slate-800 bg-[#fdfcfa] dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>
                {isEn ? "Errors:" : "Помилок:"}{" "}
                <strong
                  className={
                    report.errorCount > 0
                      ? "text-rose-700 dark:text-rose-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }
                >
                  {report.errorCount}
                </strong>
                {" · "}
                {isEn ? "Warnings:" : "Попереджень:"}{" "}
                <strong className="text-amber-700 dark:text-amber-400">
                  {report.warningCount}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleRunValidationToast}
                className="font-sans font-bold text-blue-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                <Play className="w-3 h-3" />
                <span>{isEn ? "Re-run Check" : "Повторна перевірка"}</span>
              </button>
            </div>

            {/* Issues List */}
            <div
              key={validatorTab}
              className="subtab-fade-in p-3 space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar text-xs"
            >
              {displayedIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-[#fdfcfa] dark:bg-slate-950 px-3 py-2.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {issue.severity === "pass" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : issue.severity === "warning" ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                        {issue.lang.toUpperCase()} · {issue.rule}
                        {issue.line
                          ? ` · ${isEn ? `Line ${issue.line}` : `Рядок ${issue.line}`}`
                          : ""}
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                        {issue.message}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold shrink-0 ${
                      issue.severity === "pass"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : issue.severity === "warning"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {issue.severity === "pass"
                      ? isEn
                        ? "PASS"
                        : "НОРМА"
                      : issue.severity === "warning"
                        ? isEn
                          ? "WARN"
                          : "УВАГА"
                        : isEn
                          ? "ERROR"
                          : "ПОМИЛКА"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
