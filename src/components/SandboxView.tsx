import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  FlaskConical,
  Grid2X2,
  GripVertical,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  Trash2,
  Wand2,
  WrapText,
  X,
  XCircle,
} from "lucide-react";
import { SANDBOX_TEMPLATES } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { RubricEvaluation } from "../types";
import { parseJsonResponse, parseRubricEvaluation } from "../utils/aiClient";
import {
  formatCodeSnippet,
  getPresetTestCases,
  runStaticQualityAudit,
  type SandboxTestCase,
  type SandboxTestResult,
} from "../utils/sandboxTests";
import { CodeEditorPane, type CodeLanguage } from "./CodeEditorPane";
import { CssLayoutTrainer } from "./CssLayoutTrainer";
import { RichText } from "./RichText";
import { RubricMatrixCard } from "./RubricMatrixCard";

interface ConsoleEntry {
  id: number;
  level: "log" | "warn" | "error" | "info" | "result" | "input";
  text: string;
  time: string;
}

type DiagnosticTab = "tests" | "audit" | "console";
type SplitPreset = "50-50" | "60-40" | "40-60";

const QUICK_SNIPPETS: Record<
  CodeLanguage,
  Array<{ labelUa: string; labelEn: string; code: string }>
> = {
  html: [
    {
      labelUa: "+ Секція",
      labelEn: "+ Section",
      code: `\n<section class="card">\n  <h2>Заголовок секції</h2>\n  <p>Опис практичного блоку.</p>\n</section>`,
    },
    {
      labelUa: "+ Форма",
      labelEn: "+ Form",
      code: `\n<form id="demoForm">\n  <label>Ім'я: <input type="text" required /></label>\n  <button type="submit">Надіслати</button>\n</form>`,
    },
  ],
  css: [
    {
      labelUa: "+ Flex-ряд",
      labelEn: "+ Flex Row",
      code: `\n.row {\n  display: flex;\n  gap: 1rem;\n  align-items: center;\n  flex-wrap: wrap;\n}`,
    },
    {
      labelUa: "+ Grid-сітка",
      labelEn: "+ Grid Layout",
      code: `\n.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  gap: 1rem;\n}`,
    },
  ],
  js: [
    {
      labelUa: "+ Обробник кліку",
      labelEn: "+ Click Handler",
      code: `\ndocument.querySelector("button")?.addEventListener("click", () => {\n  console.log("Клік опрацьовано успішно");\n});`,
    },
  ],
};

export function SandboxView() {
  const { state, updateState, submitSandboxWork, showToast, openTutorWithPrompt } = usePortal();
  const isEn = state.lang === "en";

  const [tpl, setTpl] = useState(state.sandboxDraft.tpl || "flexbox");
  const [title, setTitle] = useState(state.sandboxDraft.title || SANDBOX_TEMPLATES.flexbox.title);
  const [targetTopicId, setTargetTopicId] = useState(
    state.topics[1]?.id || state.topics[0]?.id || "top_2"
  );
  const [html, setHtml] = useState(state.sandboxDraft.html || SANDBOX_TEMPLATES.flexbox.html);
  const [css, setCss] = useState(state.sandboxDraft.css || SANDBOX_TEMPLATES.flexbox.css);
  const [js, setJs] = useState(state.sandboxDraft.js || SANDBOX_TEMPLATES.flexbox.js);

  // Studio layout & smooth fluid split grid
  const [workspaceMode, setWorkspaceMode] = useState<"code" | "layout-trainer">("code");
  const [editorMode, setEditorMode] = useState<"tabs" | "stack">("tabs");
  const [activeEdTab, setActiveEdTab] = useState<CodeLanguage>("html");
  const [splitPct, setSplitPct] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [showBlueprintGrid, setShowBlueprintGrid] = useState(true);
  const [autoRun, setAutoRun] = useState(true);
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<"375px" | "768px" | "100%">("100%");

  // Live preview & diagnostics
  const [srcDoc, setSrcDoc] = useState("");
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [previewStatus, setPreviewStatus] = useState<"ready" | "error">("ready");
  const [diagTab, setDiagTab] = useState<DiagnosticTab>("tests");
  const [replInput, setReplInput] = useState("");
  const [replHist, setReplHist] = useState<string[]>([]);
  const [replIdx, setReplIdx] = useState(0);

  // Instant Code Testing state
  const [customTests, setCustomTests] = useState<SandboxTestCase[]>([]);
  const [testResults, setTestResults] = useState<SandboxTestResult[]>([]);
  const [testsRunning, setTestsRunning] = useState(false);
  const [newTestOpen, setNewTestOpen] = useState(false);
  const [newTestName, setNewTestName] = useState("");
  const [newTestExpr, setNewTestExpr] = useState("");

  // AI & Rubric tools
  const [aiReview, setAiReview] = useState<string | null>(null);
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [rubricResult, setRubricResult] = useState<RubricEvaluation | null>(null);
  const [rubricLoading, setRubricLoading] = useState(false);
  const [aiGenOpen, setAiGenOpen] = useState(false);
  const [aiGenPrompt, setAiGenPrompt] = useState("");
  const [aiGenLoading, setAiGenLoading] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const runIdRef = useRef(0);
  const mountedRef = useRef(false);

  const allTests = useMemo(() => {
    return [...getPresetTestCases(tpl, state.lang), ...customTests];
  }, [tpl, state.lang, customTests]);

  const errorCount = useMemo(
    () => logs.filter((l) => l.level === "error").length,
    [logs]
  );

  const auditItems = useMemo(
    () =>
      runStaticQualityAudit({
        html,
        css,
        js,
        runtimeErrors: errorCount,
        lang: state.lang,
      }),
    [html, css, js, errorCount, state.lang]
  );

  const auditPassCount = useMemo(
    () => auditItems.filter((item) => item.status === "pass").length,
    [auditItems]
  );

  const testsPassCount = useMemo(
    () => testResults.filter((r) => r.passed).length,
    [testResults]
  );

  const buildPreviewDoc = (h: string, c: string, j: string, runId: number) => {
    const safeJs = j.replace(/<\/script/gi, "<\\/script");
    const boot = `<script>(function(){
      var RUN=${runId};
      function send(l,t){parent.postMessage({sbx:1,run:RUN,level:l,text:t},'*');}
      function fmt(v){if(v instanceof Error)return v.name+': '+v.message;if(typeof v==='string')return v;if(v===undefined)return 'undefined';try{return JSON.stringify(v);}catch(e){return String(v);}}
      ['log','info','warn','error'].forEach(function(l){var o=console[l];console[l]=function(){send(l,[].map.call(arguments,fmt).join(' '));o.apply(console,arguments);};});
      window.addEventListener('error',function(e){send('error',e.message||'Runtime error');});
      window.addEventListener('message',function(e){
        if(!e.data)return;
        if(e.data.sbx==='eval'){
          try{send('result',fmt((0,eval)(e.data.code)));}catch(err){send('error',fmt(err));}
          return;
        }
        if(e.data.sbx==='run-tests'&&Array.isArray(e.data.tests)){
          var results=e.data.tests.map(function(tc){
            var t0=performance.now();
            try{
              var out=(0,eval)(tc.expression);
              return {id:tc.id,name:tc.name,passed:Boolean(out),durationMs:Math.max(1,Math.round(performance.now()-t0)),actual:fmt(out)};
            }catch(err){
              return {id:tc.id,name:tc.name,passed:false,durationMs:Math.max(1,Math.round(performance.now()-t0)),error:fmt(err)};
            }
          });
          parent.postMessage({sbx:'test-results',run:RUN,results:results},'*');
        }
      });
    })();<\/script>`;
    return `<!DOCTYPE html><html lang="${isEn ? "en" : "uk"}"><head><meta charset="utf-8"><style>${c}</style>${boot}</head><body>${h}<script>${safeJs}<\/script></body></html>`;
  };

  const runTestSuite = useCallback(
    (testsOverride?: SandboxTestCase[]) => {
      const targetWin = iframeRef.current?.contentWindow;
      if (!targetWin) return;
      setTestsRunning(true);
      targetWin.postMessage(
        {
          sbx: "run-tests",
          tests: testsOverride ?? allTests,
        },
        "*"
      );
    },
    [allTests]
  );

  const runNow = (h = html, c = css, j = js) => {
    runIdRef.current += 1;
    setLogs([]);
    setPreviewStatus("ready");
    setSrcDoc(buildPreviewDoc(h, c, j, runIdRef.current));
  };

  useEffect(() => {
    runNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      updateState((prev) => ({
        ...prev,
        sandboxDraft: { tpl, title, html, css, js },
      }));
      if (autoRun) runNow(html, css, js);
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, css, js, title, tpl, autoRun]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!e.data || e.data.run !== runIdRef.current) return;
      if (e.data.sbx === "test-results" && Array.isArray(e.data.results)) {
        setTestResults(e.data.results as SandboxTestResult[]);
        setTestsRunning(false);
        return;
      }
      if (e.data.sbx !== 1) return;
      if (e.data.level === "error") {
        setPreviewStatus("error");
      }
      setLogs((prev) => [
        ...prev.slice(-100),
        {
          id: Date.now() + Math.random(),
          level: e.data.level,
          text: String(e.data.text),
          time: new Date().toTimeString().slice(0, 8),
        },
      ]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Drag-to-resize fluid split grid on desktop
  useEffect(() => {
    if (!isDraggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(32, Math.min(68, Math.round(pct))));
    };
    const onUp = () => setIsDraggingSplit(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isDraggingSplit]);

  const setSplitPreset = (preset: SplitPreset) => {
    if (preset === "50-50") setSplitPct(50);
    else if (preset === "60-40") setSplitPct(60);
    else setSplitPct(40);
  };

  const applyTemplate = (key: string) => {
    const next = SANDBOX_TEMPLATES[key] ?? SANDBOX_TEMPLATES.flexbox;
    setTpl(key);
    setTitle(next.title);
    setHtml(next.html);
    setCss(next.css);
    setJs(next.js);
    runNow(next.html, next.css, next.js);
  };

  const formatCurrentTab = () => {
    if (activeEdTab === "html") setHtml((prev) => formatCodeSnippet("html", prev));
    else if (activeEdTab === "css") setCss((prev) => formatCodeSnippet("css", prev));
    else setJs((prev) => formatCodeSnippet("js", prev));
    showToast(isEn ? "Code formatted" : "Код відформатовано", "success");
  };

  const fullHtmlExport = `<!DOCTYPE html>\n<html lang="${isEn ? "en" : "uk"}">\n<head>\n<meta charset="utf-8">\n<title>${title || "Sandbox"}</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n<script>\n${js}\n</script>\n</body>\n</html>`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(fullHtmlExport);
      showToast(isEn ? "Full HTML copied to clipboard" : "Повний HTML-код скопійовано в буфер", "success");
    } catch {
      showToast(isEn ? "Failed to copy code" : "Не вдалося скопіювати код", "error");
    }
  };

  const downloadHtml = () => {
    const blob = new Blob([fullHtmlExport], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "sandbox").replace(/[^\p{L}\p{N}]+/gu, "_")}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(isEn ? ".html file downloaded" : "Файл .html завантажено", "success");
  };

  const runRepl = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" && replHist.length > 0) {
      e.preventDefault();
      const nextIdx = Math.max(0, replIdx - 1);
      setReplIdx(nextIdx);
      setReplInput(replHist[nextIdx]);
    } else if (e.key === "ArrowDown" && replHist.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(replHist.length, replIdx + 1);
      setReplIdx(nextIdx);
      setReplInput(replHist[nextIdx] || "");
    } else if (e.key === "Enter" && replInput.trim()) {
      const code = replInput.trim();
      setReplHist((prev) => [...prev, code]);
      setReplIdx(replHist.length + 1);
      setReplInput("");
      setLogs((prev) => [
        ...prev,
        {
          id: Date.now(),
          level: "input",
          text: `> ${code}`,
          time: new Date().toTimeString().slice(0, 8),
        },
      ]);
      iframeRef.current?.contentWindow?.postMessage({ sbx: "eval", code }, "*");
    }
  };

  const addCustomTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestName.trim() || !newTestExpr.trim()) return;
    const item: SandboxTestCase = {
      id: `tc-custom-${Date.now()}`,
      name: newTestName.trim(),
      expression: newTestExpr.trim(),
    };
    const nextList = [...customTests, item];
    setCustomTests(nextList);
    setNewTestName("");
    setNewTestExpr("");
    setNewTestOpen(false);
    runTestSuite([...getPresetTestCases(tpl, state.lang), ...nextList]);
  };

  const requestAiReview = async () => {
    setAiReviewLoading(true);
    setAiReview(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sandbox_review",
          lang: state.lang,
          prompt: `Назва роботи: ${title}\n\nHTML:\n${html}\n\nCSS:\n${css}\n\nJavaScript:\n${js}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "AI analysis error" : "Помилка ШІ-аналізу"
      );
      setAiReview(String(data.text || ""));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : isEn ? "AI request error" : "Помилка запиту до ШІ", "error");
    } finally {
      setAiReviewLoading(false);
    }
  };

  const requestSelfRubric = async () => {
    setRubricLoading(true);
    setRubricResult(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "rubric_json",
          lang: state.lang,
          prompt: `Проведи попередню самоперевірку студентської роботи за 4 критеріями.\nНазва проєкту: ${title}\n\nHTML:\n${html}\n\nCSS:\n${css}\n\nJavaScript:\n${js}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "AI rubric self-check error" : "Помилка ШІ-самоперевірки за рубрикою"
      );
      const parsed = parseRubricEvaluation(String(data.text || ""));
      setRubricResult(parsed);
      showToast(
        isEn ? `Estimated score: ${parsed.totalScore}/100` : `Попередня оцінка: ${parsed.totalScore}/100`,
        "success"
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not complete self-check"
            : "Не вдалося виконати самоперевірку",
        "error"
      );
    } finally {
      setRubricLoading(false);
    }
  };

  const generateSandboxWithAi = async (customPrompt?: string) => {
    const promptText = (customPrompt ?? aiGenPrompt).trim();
    if (!promptText) {
      showToast(
        isEn
          ? "Describe the layout or component to create"
          : "Опишіть, який макет чи компонент потрібно створити",
        "error"
      );
      return;
    }
    setAiGenLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sandbox_generate_json",
          lang: state.lang,
          prompt:
            state.lang === "en"
              ? `Create an educational HTML/CSS/JS project on the topic: "${promptText}". UI copy must be in English.`
              : `Створи навчальний HTML/CSS/JS проєкт на тему: "${promptText}". Інтерфейс має бути українською мовою.`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "AI code generation error" : "Помилка ШІ-генерації коду"
      );
      const raw = String(data.text || "").replace(/```json|```/gi, "").trim();
      const parsed = JSON.parse(raw) as {
        title?: string;
        html?: string;
        css?: string;
        js?: string;
      };
      if (typeof parsed.html !== "string") {
        throw new Error(isEn ? "Invalid AI response" : "Некоректна відповідь від ШІ");
      }
      const nextTitle = parsed.title?.trim() || promptText.slice(0, 40);
      const nextHtml = parsed.html;
      const nextCss = typeof parsed.css === "string" ? parsed.css : "";
      const nextJs = typeof parsed.js === "string" ? parsed.js : "";
      setTitle(nextTitle);
      setHtml(nextHtml);
      setCss(nextCss);
      setJs(nextJs);
      runNow(nextHtml, nextCss, nextJs);
      setAiGenOpen(false);
      setAiGenPrompt("");
      showToast(
        isEn ? "Starter project generated in Sandbox" : "Стартовий проєкт згенеровано у Sandbox",
        "success"
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : isEn
            ? "Failed to generate code"
            : "Не вдалося згенерувати код",
        "error"
      );
    } finally {
      setAiGenLoading(false);
    }
  };

  const insertSnippet = (tab: CodeLanguage, code: string) => {
    if (tab === "html") setHtml((prev) => prev + code);
    else if (tab === "css") setCss((prev) => prev + code);
    else setJs((prev) => prev + code);
  };

  const editorTabs: Array<{
    id: CodeLanguage;
    label: string;
    accentText: string;
    val: string;
    set: React.Dispatch<React.SetStateAction<string>>;
    lines: number;
  }> = [
    {
      id: "html",
      label: "HTML5",
      accentText: "text-blue-700 dark:text-sky-400",
      val: html,
      set: setHtml,
      lines: html.split("\n").length,
    },
    {
      id: "css",
      label: "CSS3",
      accentText: "text-indigo-700 dark:text-indigo-300",
      val: css,
      set: setCss,
      lines: css.split("\n").length,
    },
    {
      id: "js",
      label: "JavaScript",
      accentText: "text-amber-700 dark:text-amber-300",
      val: js,
      set: setJs,
      lines: js.split("\n").length,
    },
  ];

  const activeEditor = editorTabs.find((t) => t.id === activeEdTab) ?? editorTabs[0];

  return (
    <div className="space-y-5">
      {/* Light Academic Studio Header */}
      <div className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {isEn
              ? "Web Engineering Studio · Lab #58"
              : "Академічна студія веб-розробки · Кабінет №58"}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5 tracking-tight">
            {isEn ? "Interactive Code Sandbox" : "Інтерактивний Code Sandbox"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEn
              ? "Syntax-highlighted HTML5, CSS3 & JS editor · fluid split grid · live assertions & accessibility audit"
              : "Підсвітка синтаксису HTML5, CSS3 і JS · плавна адаптивна сітка · миттєві юніт-тести та аудит якості"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setWorkspaceMode("code")}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                workspaceMode === "code"
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
              <span>{isEn ? "Code Studio" : "Редактор коду"}</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode("layout-trainer")}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                workspaceMode === "layout-trainer"
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{isEn ? "Grid & Flexbox Trainer" : "Тренажер Grid і Flexbox"}</span>
            </button>
          </div>

          {workspaceMode === "code" && (
            <button
              type="button"
              onClick={() => {
                runNow();
                setTimeout(() => runTestSuite(), 160);
              }}
              className="academic-btn px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isEn ? "Run & Test" : "Запустити"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!state.currentUser) {
                showToast(
                  isEn ? "Sign in to submit your work" : "Увійдіть у кабінет, щоб надіслати роботу",
                  "error"
                );
                return;
              }
              submitSandboxWork(title, { html, css, js }, targetTopicId);
            }}
            className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEn ? "Submit to Lecturer" : "Надіслати викладачу"}</span>
          </button>
        </div>
      </div>

      {workspaceMode === "layout-trainer" ? (
        <div key="sandbox-layout-trainer" className="no-print subtab-fade-in">
          <CssLayoutTrainer
            lang={state.lang}
            onNotify={showToast}
            onApplyToSandbox={({ title: nextTitle, html: nextHtml, css: nextCss }) => {
              setTitle(nextTitle);
              setHtml(nextHtml);
              setCss(nextCss);
              setJs("");
              setActiveEdTab("css");
              setWorkspaceMode("code");
              runNow(nextHtml, nextCss, "");
              showToast(
                isEn
                  ? "Layout code applied to Code Sandbox"
                  : "Код сітки перенесено у Code Sandbox",
                "success"
              );
            }}
          />
        </div>
      ) : (
        <div key="sandbox-code-studio" className="subtab-fade-in space-y-5">
      {/* Focused Project, Fluid Grid & AI Tools Toolbar */}
      <div className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
            <span>{isEn ? "Template:" : "Шаблон:"}</span>
            <select
              value={tpl}
              onChange={(e) => applyTemplate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
            >
              {Object.entries(SANDBOX_TEMPLATES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.title || (isEn ? "Empty Project" : "Порожній проєкт")}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
            <span>{isEn ? "Work:" : "Робота:"}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-semibold w-44 text-slate-900 dark:text-white"
            />
          </label>

          <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
            <span>{isEn ? "Topic:" : "До теми:"}</span>
            <select
              value={targetTopicId}
              onChange={(e) => setTargetTopicId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-semibold max-w-[180px] text-slate-900 dark:text-white"
            >
              {state.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 font-semibold cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoRun}
              onChange={(e) => setAutoRun(e.target.checked)}
              className="accent-emerald-600"
            />
            <span>{isEn ? "Auto-run" : "Автозапуск"}</span>
          </label>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {editorMode === "tabs" && (
              <button
                type="button"
                onClick={formatCurrentTab}
                title={isEn ? "Format active code" : "Відформатувати код"}
                className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 font-semibold flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
              >
                <WrapText className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                <span>{isEn ? "Format" : "Форматувати"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 font-semibold flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? "Reset" : "Скинути"}</span>
            </button>
            <button
              type="button"
              onClick={copyCode}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 font-semibold flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isEn ? "Copy" : "Копіювати"}</span>
            </button>
            <button
              type="button"
              onClick={downloadHtml}
              className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 font-semibold flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.HTML</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAiGenOpen((v) => !v)}
              className="px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{isEn ? "Generate with AI" : "Створити макет з ШІ"}</span>
            </button>
            <button
              type="button"
              onClick={requestSelfRubric}
              disabled={rubricLoading}
              className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>
                {rubricLoading
                  ? isEn
                    ? "Checking…"
                    : "Перевіряю…"
                  : isEn
                    ? "Rubric Self-Check (100 pts)"
                    : "Самоперевірка (100 б.)"}
              </span>
            </button>
            <button
              type="button"
              onClick={requestAiReview}
              disabled={aiReviewLoading}
              className="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {aiReviewLoading
                  ? isEn
                    ? "Analyzing…"
                    : "Аналізую…"
                  : isEn
                    ? "AI Code Review"
                    : "ШІ-розбір коду"}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                openTutorWithPrompt({
                  discipline: "WEB-технології та WEB-дизайн",
                  codeSnippet: `<!-- HTML -->\n${html}\n\n/* CSS */\n${css}\n\n// JavaScript\n${js}`,
                  initialPrompt: isEn
                    ? `Review my project "${title}" in Code Sandbox, point out potential bugs or HTML/CSS/JS improvements, and suggest the next step.`
                    : `Переглянь мій проєкт «${title}» у Code Sandbox, вкажи на можливі баги або покращення семантики HTML/CSS/JS та запропонуй наступний крок.`,
                })
              }
              className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-stone-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>{isEn ? "Ask AI Tutor" : "Діалог з тьютором"}</span>
            </button>
          </div>

          {/* Smooth Grid Ratio & Editor Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden lg:flex items-center p-0.5 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 tabular-nums">
              {(["50-50", "60-40", "40-60"] as SplitPreset[]).map((preset) => {
                const target = preset === "50-50" ? 50 : preset === "60-40" ? 60 : 40;
                const active = Math.abs(splitPct - target) <= 2;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSplitPreset(preset)}
                    title={isEn ? `Grid ratio ${preset}` : `Сітка ${preset}`}
                    className={`academic-tab-btn px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold whitespace-nowrap ${
                      active
                        ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {preset.replace("-", " / ")}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center p-0.5 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditorMode("tabs")}
                className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap ${
                  editorMode === "tabs"
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{isEn ? "Tabs" : "Вкладки"}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("stack")}
                className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap ${
                  editorMode === "stack"
                    ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-sky-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isEn ? "Stacked (3)" : "Стек (3 панелі)"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* AI Generator Drawer */}
      {aiGenOpen && (
        <div className="no-print accordion-fade-in bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
              <Wand2 className="w-4 h-4" />
              <span>
                {isEn
                  ? "AI Starter HTML / CSS / JS Layout Generator"
                  : "ШІ-генератор стартового HTML / CSS / JS макета"}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setAiGenOpen(false)}
              aria-label={isEn ? "Close" : "Закрити"}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiGenPrompt}
              onChange={(e) => setAiGenPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void generateSandboxWithAi();
                }
              }}
              placeholder={
                isEn
                  ? "e.g., responsive product card with quantity counter and cart"
                  : "Напр.: адаптивна картка товару з лічильником кількості та кошиком"
              }
              className="flex-1 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => void generateSandboxWithAi()}
              disabled={aiGenLoading}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-60 shrink-0"
            >
              {aiGenLoading
                ? isEn
                  ? "Generating code…"
                  : "Генерую код…"
                : isEn
                  ? "Generate Code"
                  : "Згенерувати код"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">
              {isEn ? "Ideas:" : "Ідеї:"}
            </span>
            {(isEn
              ? [
                  "Responsive student card with theme toggle",
                  "Interactive Pomodoro timer with progress bar",
                  "Leaderboard table with live JS search",
                ]
              : [
                  "Адаптивна картка студента з перемикачем теми",
                  "Інтерактивний таймер Помодоро з прогрес-баром",
                  "Таблиця рейтингу з живим пошуком на JS",
                ]
            ).map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => {
                  setAiGenPrompt(idea);
                  void generateSandboxWithAi(idea);
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
              >
                {idea}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fluid Split Grid Workspace (Light Academic Editorial Surfaces) */}
      <div
        ref={splitContainerRef}
        className="no-print flex flex-col lg:grid gap-4 lg:gap-0 items-stretch"
        style={{
          gridTemplateColumns: `minmax(320px, ${splitPct}%) 14px minmax(340px, 1fr)`,
          transition: isDraggingSplit ? "none" : "grid-template-columns 200ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Left Zone: Light Academic Syntax-Highlighted Code Editor */}
        {editorMode === "tabs" ? (
          <div
            key="editor-mode-tabs"
            className="subtab-fade-in academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[680px]"
          >
            <div className="px-3 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-stone-200/60 dark:bg-slate-950 p-1 rounded-xl">
                {editorTabs.map((ed) => (
                  <button
                    key={ed.id}
                    type="button"
                    onClick={() => setActiveEdTab(ed.id)}
                    className={`academic-tab-btn px-3 py-1 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                      activeEdTab === ed.id
                        ? `bg-white dark:bg-slate-800 ${ed.accentText} shadow-xs`
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <span>{ed.label}</span>
                    <span className="text-[10px] opacity-70 tabular-nums">{ed.lines}</span>
                  </button>
                ))}
              </div>
              <div key={`snips-${activeEdTab}`} className="subtab-fade-in flex items-center gap-1.5 flex-wrap">
                {QUICK_SNIPPETS[activeEdTab].map((snip) => (
                  <button
                    key={snip.labelUa}
                    type="button"
                    onClick={() => insertSnippet(activeEdTab, snip.code)}
                    className="academic-btn px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-mono font-semibold whitespace-nowrap"
                  >
                    {isEn ? snip.labelEn : snip.labelUa}
                  </button>
                ))}
              </div>
            </div>

            <div key={activeEdTab} className="subtab-fade-in flex-1 flex flex-col">
              <CodeEditorPane
                language={activeEditor.id}
                value={activeEditor.val}
                onChange={(nextVal) => activeEditor.set(nextVal)}
                onRunShortcut={() => {
                  runNow();
                  setTimeout(() => runTestSuite(), 160);
                }}
                ariaLabel={`${isEn ? "Code editor" : "Редактор"} ${activeEditor.label}`}
                minHeightClass="min-h-[560px]"
              />
            </div>

            <div className="px-4 py-2 bg-stone-50 dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {activeEditor.label} · {isEn ? "Lines" : "Рядків"}: {activeEditor.lines} ·{" "}
                {isEn ? "Chars" : "Символів"}: {activeEditor.val.length}
              </span>
              <span>
                {isEn ? "Tab = indent · Ctrl+Enter = run" : "Tab = відступ · Ctrl+Enter = запуск"}
              </span>
            </div>
          </div>
        ) : (
          <div key="editor-mode-stack" className="subtab-fade-in space-y-3">
            {editorTabs.map((ed) => (
              <div
                key={ed.label}
                className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="px-4 py-2 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 text-xs font-mono font-bold flex items-center justify-between">
                  <span className={ed.accentText}>{ed.label}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => ed.set((prev) => formatCodeSnippet(ed.id, prev))}
                      className="text-[11px] font-sans font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-400"
                    >
                      {isEn ? "Format" : "Форматувати"}
                    </button>
                    <span className="text-[11px] text-slate-400 font-normal tabular-nums">
                      {ed.lines} {isEn ? "lines" : "ряд."}
                    </span>
                  </div>
                </div>
                <CodeEditorPane
                  language={ed.id}
                  value={ed.val}
                  onChange={(nextVal) => ed.set(nextVal)}
                  onRunShortcut={() => {
                    runNow();
                    setTimeout(() => runTestSuite(), 160);
                  }}
                  ariaLabel={`${isEn ? "Code editor" : "Редактор"} ${ed.label}`}
                  minHeightClass="min-h-[185px] max-h-[210px]"
                />
              </div>
            ))}
          </div>
        )}

        {/* Interactive Fluid Divider (Desktop) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={isEn ? "Resize workspace columns" : "Змінити пропорції сітки"}
          onMouseDown={() => setIsDraggingSplit(true)}
          className="hidden lg:flex items-center justify-center cursor-col-resize group select-none"
        >
          <div
            className={`w-1 h-24 rounded-full transition-colors flex items-center justify-center ${
              isDraggingSplit
                ? "bg-blue-600"
                : "bg-stone-300 dark:bg-slate-700 group-hover:bg-blue-500"
            }`}
          >
            <GripVertical className="w-3 h-3 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>

        {/* Right Zone: Responsive Preview Stage + Instant Code Testing & Console Deck */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* Live Preview Stage */}
          <div
            className={`academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 ${
              expandedPreview ? "h-[540px]" : "h-[380px]"
            }`}
          >
            <div className="px-4 py-2.5 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {isEn ? "Live Preview" : "Живий результат"}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    previewStatus === "error"
                      ? "text-rose-700 dark:text-rose-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {previewStatus === "error" ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {previewStatus === "error"
                      ? isEn
                        ? "Error"
                        : "Помилка"
                      : isEn
                        ? "Ready"
                        : "Готово"}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBlueprintGrid((v) => !v)}
                  title={isEn ? "Toggle alignment grid" : "Сітка вирівнювання"}
                  aria-label={isEn ? "Toggle alignment grid" : "Сітка вирівнювання"}
                  className={`p-1.5 rounded-lg border transition-colors ${
                    showBlueprintGrid
                      ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-400"
                      : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  <Grid2X2 className="w-3.5 h-3.5" />
                </button>

                <div className="inline-flex rounded-lg border border-stone-200 dark:border-slate-700 overflow-hidden">
                  {[
                    {
                      w: "375px" as const,
                      icon: <Smartphone className="w-3.5 h-3.5" />,
                      label: isEn ? "Phone" : "Телефон",
                    },
                    {
                      w: "768px" as const,
                      icon: <Tablet className="w-3.5 h-3.5" />,
                      label: isEn ? "Tablet" : "Планшет",
                    },
                    {
                      w: "100%" as const,
                      icon: <Monitor className="w-3.5 h-3.5" />,
                      label: isEn ? "Desktop" : "ПК",
                    },
                  ].map((vp) => (
                    <button
                      key={vp.w}
                      type="button"
                      onClick={() => setViewportWidth(vp.w)}
                      title={vp.label}
                      aria-label={vp.label}
                      className={`academic-tab-btn px-2.5 py-1 ${
                        viewportWidth === vp.w
                          ? "bg-slate-900 dark:bg-blue-700 text-white"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-stone-50"
                      }`}
                    >
                      {vp.icon}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedPreview((v) => !v)}
                  title={
                    expandedPreview
                      ? isEn
                        ? "Collapse Preview"
                        : "Зменшити прев’ю"
                      : isEn
                        ? "Expand Preview"
                        : "Розгорнути прев’ю"
                  }
                  aria-label={
                    expandedPreview
                      ? isEn
                        ? "Collapse Preview"
                        : "Зменшити прев’ю"
                      : isEn
                        ? "Expand Preview"
                        : "Розгорнути прев’ю"
                  }
                  className="p-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-stone-50"
                >
                  {expandedPreview ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div
              className="flex-1 p-2.5 overflow-auto relative bg-[#faf9f6] dark:bg-slate-950"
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
                ref={iframeRef}
                onLoad={() => runTestSuite()}
                title={isEn ? "Code output preview" : "Результат виконання коду"}
                sandbox="allow-scripts allow-modals allow-forms"
                srcDoc={srcDoc}
                style={{
                  width: viewportWidth,
                  pointerEvents: isDraggingSplit ? "none" : "auto",
                }}
                className="h-full mx-auto block bg-white border border-stone-200 dark:border-slate-700 rounded-xl shadow-xs transition-[width] duration-200"
              />
            </div>
          </div>

          {/* Instant Code Testing, Quality Audit & JS Console Deck */}
          <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[284px]">
            <div className="px-3 py-2 bg-stone-50 dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1 bg-stone-200/60 dark:bg-slate-950 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setDiagTab("tests")}
                  className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    diagTab === "tests"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{isEn ? "Instant Tests" : "Тести коду"}</span>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {testResults.length > 0
                      ? `${testsPassCount}/${testResults.length}`
                      : allTests.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDiagTab("audit")}
                  className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    diagTab === "audit"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                  <span>{isEn ? "Quality Audit" : "Аудит якості"}</span>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {auditPassCount}/{auditItems.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDiagTab("console")}
                  className={`academic-tab-btn px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                    diagTab === "console"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  <span>{isEn ? "Console REPL" : "Консоль REPL"}</span>
                  {logs.length > 0 && (
                    <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                      {logs.length}
                    </span>
                  )}
                </button>
              </div>

              {diagTab === "tests" && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewTestOpen((v) => !v)}
                    className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1 hover:bg-stone-50"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isEn ? "Add Test" : "Додати тест"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runTestSuite()}
                    disabled={testsRunning}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 disabled:opacity-60"
                  >
                    <Play className="w-3 h-3" />
                    <span>{testsRunning ? "…" : isEn ? "Run Tests" : "Перевірити"}</span>
                  </button>
                </div>
              )}

              {diagTab === "console" && (
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 font-semibold"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isEn ? "Clear" : "Очистити"}</span>
                </button>
              )}
            </div>

            {/* Tab 1: Instant Live DOM/JS Assertion Runner */}
            {diagTab === "tests" && (
              <div key="diag-tests" className="subtab-fade-in flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar text-xs">
                {newTestOpen && (
                  <form
                    onSubmit={addCustomTest}
                    className="accordion-fade-in rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/70 p-2.5 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      required
                      value={newTestName}
                      onChange={(e) => setNewTestName(e.target.value)}
                      placeholder={isEn ? "Test title (e.g. Has .card)" : "Назва (напр. Є блок .card)"}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white sm:w-44"
                    />
                    <input
                      required
                      value={newTestExpr}
                      onChange={(e) => setNewTestExpr(e.target.value)}
                      placeholder="document.querySelectorAll('.card').length >= 1"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-bold shrink-0"
                    >
                      {isEn ? "Save" : "Зберегти"}
                    </button>
                  </form>
                )}

                {testResults.length === 0 ? (
                  <div className="text-slate-500 dark:text-slate-400 py-6 text-center">
                    {isEn
                      ? "Click “Run Tests” to verify live DOM & JS assertions."
                      : "Натисніть «Перевірити», щоб миттєво прогнати автотести у браузері."}
                  </div>
                ) : (
                  testResults.map((res) => {
                    const isCustom = res.id.startsWith("tc-custom-");
                    return (
                      <div
                        key={res.id}
                        className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-[#fdfcfa] dark:bg-slate-950 px-3 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          {res.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {res.name}
                            </div>
                            {res.error && (
                              <div className="font-mono text-[11px] text-rose-600 dark:text-rose-400 truncate">
                                {res.error}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px] tabular-nums">
                          <span
                            className={`font-bold ${
                              res.passed
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-rose-700 dark:text-rose-400"
                            }`}
                          >
                            {res.passed ? "PASS" : "FAIL"}
                          </span>
                          <span className="text-slate-400">{res.durationMs}ms</span>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() =>
                                setCustomTests((prev) => prev.filter((x) => x.id !== res.id))
                              }
                              aria-label={isEn ? "Delete test" : "Видалити тест"}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: Live Semantic / Accessibility / CSS / JS Quality Audit */}
            {diagTab === "audit" && (
              <div key="diag-audit" className="subtab-fade-in flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar text-xs">
                {auditItems.map((item) => (
                  <div
                    key={item.id}
                    className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-[#fdfcfa] dark:bg-slate-950 px-3 py-2 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {item.status === "pass" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : item.status === "warn" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.category} · {item.title}
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[10px] font-bold shrink-0 ${
                        item.status === "pass"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : item.status === "warn"
                            ? "text-amber-700 dark:text-amber-400"
                            : "text-rose-700 dark:text-rose-400"
                      }`}
                    >
                      {item.status === "pass"
                        ? isEn
                          ? "PASS"
                          : "НОРМА"
                        : item.status === "warn"
                          ? isEn
                            ? "HINT"
                            : "ПОРАДА"
                          : isEn
                            ? "FIX"
                            : "ПОМИЛКА"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 3: Clean Light-Academic Console & Live JS REPL */}
            {diagTab === "console" && (
              <div key="diag-console" className="subtab-fade-in flex-1 flex flex-col min-h-0">
                <div className="flex-1 p-3 bg-[#fdfcfa] dark:bg-slate-950 font-mono text-xs overflow-y-auto space-y-1 custom-scrollbar">
                  {logs.length === 0 ? (
                    <div className="text-slate-400 dark:text-slate-500">
                      {isEn
                        ? "console.log output and runtime diagnostics appear here…"
                        : "Вивід console.log та повідомлення виконання з’являться тут…"}
                    </div>
                  ) : (
                    logs.map((l) => (
                      <div
                        key={l.id}
                        className={
                          l.level === "error"
                            ? "text-rose-700 dark:text-rose-400"
                            : l.level === "warn"
                              ? "text-amber-700 dark:text-amber-300"
                              : l.level === "result"
                                ? "text-violet-700 dark:text-violet-300"
                                : l.level === "input"
                                  ? "text-slate-500 dark:text-slate-400"
                                  : "text-emerald-800 dark:text-emerald-300"
                        }
                      >
                        <span className="text-slate-400 dark:text-slate-600 mr-2 tabular-nums">
                          {l.time}
                        </span>
                        {l.text}
                      </div>
                    ))
                  )}
                </div>
                <div className="px-3 py-2 bg-stone-50 dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800 flex items-center gap-2 font-mono text-xs">
                  <span className="text-blue-700 dark:text-emerald-400 font-bold">&gt;</span>
                  <input
                    type="text"
                    value={replInput}
                    onChange={(e) => setReplInput(e.target.value)}
                    onKeyDown={runRepl}
                    placeholder={
                      isEn
                        ? "Type JS expression and press Enter…"
                        : "Введіть JS-вираз і натисніть Enter…"
                    }
                    className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Instant Rubric Self-Check Card + Printable PDF Summary */}
      {rubricResult && (
        <div className="space-y-2 printable-area">
          <div className="no-print flex justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {isEn ? "Print Self-Check (PDF)" : "Друкувати лист самоперевірки (PDF)"}
              </span>
            </button>
          </div>
          <RubricMatrixCard
            evaluation={rubricResult}
            editable={false}
            title={
              isEn
                ? `Rubric Self-Check · ${title}`
                : `Самоперевірка за рубрикою · ${title}`
            }
          />
        </div>
      )}

      {aiReview && (
        <div className="no-print bg-blue-50/70 dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-2xl p-5 text-xs space-y-2 text-slate-800 dark:text-slate-100 modal-fade-in">
          <div className="font-bold text-sm text-blue-800 dark:text-blue-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>
              {isEn
                ? "AI Tutor Recommendations for Your Code"
                : "Рекомендації ШІ-тьютора щодо вашого коду"}
            </span>
          </div>
          <RichText text={aiReview} surface="light" />
        </div>
      )}
        </div>
      )}
    </div>
  );
}
