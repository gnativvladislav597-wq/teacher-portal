import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  BookOpen,
  Bot,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Code2,
  Database,
  Download,
  ExternalLink,
  FilePlus2,
  MessageSquareHeart,
  Play,
  QrCode,
  Search,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { LECTURE_POLL_PREFILL_KEY } from "./LecturePollStudioView";
import { DISCIPLINES, GLOSSARY_TERMS, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import { parseJsonResponse } from "../utils/aiClient";
import type { MaterialType, MediaItem } from "../types";
import { executeSqlQuery, SQL_TASKS, type SqlResult } from "../utils/sqlEngine";
import {
  createBlobUrlFromDataUrl,
  getEmbedUrl,
  loadMediaList,
  readFileAsDataUrl,
  saveMediaList,
} from "../utils/mediaDb";
import { downloadCsvFile } from "../utils/grades";
import { EVENT_TYPE_META, getLocalTodayIso, getTodayDdMm, useUnifiedCalendarItems } from "./AcademicCalendarView";
import { RichText } from "./RichText";

export function MaterialsView() {
  const {
    state,
    addTopic,
    deleteTopic,
    toggleChecklistItem,
    setActiveTab,
    showToast,
    openTutorWithPrompt,
  } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const activeTeacher = resolveActiveTeacherProfile(state);
  const todayIso = getLocalTodayIso();
  const upcomingCalendar = useUnifiedCalendarItems()
    .filter((ev) => ev.date >= todayIso)
    .slice(0, 3);

  // Learning Materials filter & add modal
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<"all" | MaterialType>("all");
  const [subjectFilter, setSubjectFilter] = useState("Усі");
  const [addMatOpen, setAddMatOpen] = useState(false);
  const [matTitle, setMatTitle] = useState("");
  const [matType, setMatType] = useState<MaterialType>("lecture");
  const [matSubject, setMatSubject] = useState(DISCIPLINES[0].title);
  const [matDate, setMatDate] = useState(() => getTodayDdMm());
  const [matDeadline, setMatDeadline] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matUrl, setMatUrl] = useState("");

  // SQL Trainer
  const [sqlOpen, setSqlOpen] = useState(false);
  const [sqlTaskIdx, setSqlTaskIdx] = useState(0);
  const [sqlCode, setSqlCode] = useState(SQL_TASKS[0].query);
  const [sqlResult, setSqlResult] = useState<SqlResult | null>(null);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [sqlAiHint, setSqlAiHint] = useState<string | null>(null);
  const [sqlAiLoading, setSqlAiLoading] = useState(false);
  const [showSqlTables, setShowSqlTables] = useState(false);

  // Glossary
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glQuery, setGlQuery] = useState("");
  const [glCat, setGlCat] = useState("Усі");

  // QR Codes
  const [qrOpen, setQrOpen] = useState(false);
  const [qrBaseUrl, setQrBaseUrl] = useState(() =>
    typeof window !== "undefined" ? window.location.href.split("#")[0] : "https://college.edu.ua"
  );
  const [qrImages, setQrImages] = useState<Array<{ title: string; dataUrl: string }>>([]);

  // Media Presentations & Videos
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaSubject, setMediaSubject] = useState(DISCIPLINES[0].title);
  const [mediaKind, setMediaKind] = useState("Презентація");
  const [mediaFile, setMediaFile] = useState<File | null>(null);

  useEffect(() => {
    loadMediaList().then(setMediaList);
  }, []);

  const mediaDownloadUrls = useMemo(() => {
    const map: Record<string, string> = {};
    mediaList.forEach((m) => {
      if (m.data) {
        map[m.id] = createBlobUrlFromDataUrl(m.data);
      }
    });
    return map;
  }, [mediaList]);

  useEffect(() => {
    return () => {
      Object.values(mediaDownloadUrls).forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
    };
  }, [mediaDownloadUrls]);

  const jumpToSection = (targetId: string) => {
    if (targetId === "sql-trainer") setSqlOpen(true);
    if (targetId === "glossary-section") setGlossaryOpen(true);
    if (targetId === "qr-section") setQrOpen(true);
    setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      if (/^disc-[123]$/.test(hash) || ["sql-trainer", "glossary-section", "qr-section"].includes(hash)) {
        jumpToSection(hash);
      }
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.topics.filter((t) => {
      const catOk = category === "all" || t.type === category;
      const subjOk = subjectFilter === "Усі" || (t.subject || "") === subjectFilter;
      const qOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.desc ?? "").toLowerCase().includes(q) ||
        (t.subject ?? "").toLowerCase().includes(q);
      return catOk && subjOk && qOk;
    });
  }, [state.topics, category, subjectFilter, searchQuery]);

  const filteredGlossary = useMemo(() => {
    const q = glQuery.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      const catOk = glCat === "Усі" || item.category === glCat;
      const qOk =
        !q || item.term.toLowerCase().includes(q) || item.def.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [glQuery, glCat]);

  const runSql = () => {
    setSqlError(null);
    try {
      const res = executeSqlQuery(sqlCode);
      setSqlResult(res);
    } catch (err: unknown) {
      setSqlResult(null);
      setSqlError(err instanceof Error ? err.message : "Помилка виконання SQL");
    }
  };

  const askSqlHint = async () => {
    setSqlAiLoading(true);
    setSqlAiHint(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sql_hint",
          lang: state.lang,
          prompt: `Завдання: ${SQL_TASKS[sqlTaskIdx]?.title ?? "Довільний запит"}.\nМій запит:\n${sqlCode}\n${
            sqlError ? `Помилка: ${sqlError}` : ""
          }`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        "Помилка ШІ-підказки"
      );
      setSqlAiHint(String(data.text || ""));
    } catch (err: unknown) {
      setSqlAiHint(
        err instanceof Error ? err.message : "Не вдалося отримати підказку."
      );
    } finally {
      setSqlAiLoading(false);
    }
  };

  const generateQrCodes = async () => {
    const clean = qrBaseUrl.trim().split("#")[0];
    if (!/^https?:\/\//i.test(clean)) {
      showToast("Вкажіть коректну адресу (https://…)", "error");
      return;
    }
    try {
      const items = await Promise.all(
        DISCIPLINES.map(async (d, idx) => ({
          title: d.title,
          dataUrl: await QRCode.toDataURL(`${clean}#disc-${idx + 1}`, {
            width: 176,
            margin: 2,
          }),
        }))
      );
      setQrImages(items);
      showToast("QR-коди дисциплін згенеровано", "success");
    } catch {
      showToast("Помилка генерації QR-кодів", "error");
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaTitle.trim()) return;
    if (!mediaFile && !/^https?:\/\//i.test(mediaUrl.trim())) {
      showToast("Додайте файл або посилання з https://", "error");
      return;
    }

    let nextItem: MediaItem = {
      id: `m-${Date.now()}`,
      title: mediaTitle.trim(),
      subject: mediaSubject,
      kind: mediaKind,
      url: mediaUrl.trim() || undefined,
    };

    if (mediaFile) {
      if (mediaFile.size > 10 * 1024 * 1024) {
        showToast("Файл перевищує 10 МБ. Завантажте на Google Диск і вставте посилання.", "error");
        return;
      }
      const data = await readFileAsDataUrl(mediaFile);
      nextItem = { ...nextItem, file: mediaFile.name, data };
    }

    const updated = [nextItem, ...mediaList];
    setMediaList(updated);
    await saveMediaList(updated);
    setMediaTitle("");
    setMediaUrl("");
    setMediaFile(null);
    showToast("Медіа-матеріал додано", "success");
  };

  const handleDeleteMedia = async (id: string) => {
    const updated = mediaList.filter((m) => m.id !== id);
    setMediaList(updated);
    await saveMediaList(updated);
    showToast("Матеріал вилучено", "info");
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) return;
    addTopic({
      title: matTitle.trim(),
      type: matType,
      date: matDate.trim() || getTodayDdMm(),
      subject: matSubject,
      deadline: matDeadline || undefined,
      desc: matDesc.trim(),
      url: matUrl.trim() || undefined,
      addToJournal: isTeacher,
    });
    setAddMatOpen(false);
    setMatTitle("");
    setMatDesc("");
    setMatUrl("");
    setMatDeadline("");
  };

  // Checklist progress across all 3 disciplines
  const totalChecklist = DISCIPLINES.reduce((acc, d) => acc + d.topics.length, 0);
  const doneChecklist = state.completedChecklistIds.length;
  const checklistPct = Math.round((doneChecklist / Math.max(1, totalChecklist)) * 100);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="academic-panel bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-stone-200 dark:border-slate-800">
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
            ВСП «Стрийський фаховий коледж ЛНУП» · Спеціальність 121 «Інженерія програмного забезпечення»
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Цифровий освітній простір викладача комп’ютерних наук
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Опорні лекції, лабораторні практикуми, інтерактивний SQL-тренажер, глосарій і трекер опанування тем із трьох базових дисциплін.
          </p>
          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setActiveTab("teacher-profile")}
              className="hover:underline text-left"
            >
              Викладач: <strong className="text-slate-900 dark:text-white">{activeTeacher.name}</strong>
            </button>
            <span>
              Кабінет / локація: <strong className="text-slate-900 dark:text-white">{activeTeacher.location}</strong>
            </span>
            <span>
              Ваш прогрес тем:{" "}
              <strong className="font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                {doneChecklist} / {totalChecklist} ({checklistPct}%)
              </strong>
            </span>
          </div>
          <div className="pt-2 flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => jumpToSection("sql-trainer")}
              className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>SQL-тренажер</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToSection("glossary-section")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Глосарій</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToSection("qr-section")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>QR-коди</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("sandbox")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Code Sandbox</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("calendar")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Календар подій</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ai-assistant")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>ШІ-тьютор</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("lecture-polls")}
              className="academic-btn px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              <span>ШІ-опитування лекцій</span>
            </button>
          </div>
        </div>
      </section>

      {/* Nearest Upcoming Events Strip */}
      {upcomingCalendar.length > 0 && (
        <section className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Найближчі дедлайни, тести та консультації</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("calendar")}
              className="font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Весь календар →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 stagger-grid">
            {upcomingCalendar.map((ev) => {
              const meta = EVENT_TYPE_META[ev.type];
              const typeColor =
                ev.type === "deadline"
                  ? "text-amber-700 dark:text-amber-400"
                  : ev.type === "test"
                    ? "text-blue-700 dark:text-blue-400"
                    : ev.type === "consultation"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : ev.type === "exam"
                        ? "text-rose-700 dark:text-rose-400"
                        : "text-slate-600 dark:text-slate-300";
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setActiveTab(ev.targetTab ?? "calendar")}
                  className="academic-card text-left p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-semibold ${typeColor}`}>{meta.label}</span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {ev.date}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white truncate">{ev.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{ev.group}</div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3 Editorial Disciplines + Interactive Progress Checklist */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Дисципліни та трекер опанування тем
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Відмічайте пройдені теми для особистого контролю
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {DISCIPLINES.map((disc, discIdx) => {
            const doneCount = disc.topics.filter((_, idx) =>
              state.completedChecklistIds.includes(`${disc.id}:${idx}`)
            ).length;
            const pct = Math.round((doneCount / disc.topics.length) * 100);
            const remainingTopics = disc.topics.filter(
              (_, idx) => !state.completedChecklistIds.includes(`${disc.id}:${idx}`)
            );
            const isDbDiscipline = disc.title.toLowerCase().includes("баз даних");
            return (
              <div
                key={disc.id}
                id={`disc-${discIdx + 1}`}
                className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 scroll-mt-20"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                        0{discIdx + 1}.
                      </span>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug mt-0.5">
                        {disc.title}
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-bold text-blue-700 dark:text-blue-400">
                        {pct}%
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {doneCount}/{disc.topics.length}
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-700 dark:bg-blue-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <ul className="space-y-1.5 text-xs">
                    {disc.topics.map((topicName, idx) => {
                      const key = `${disc.id}:${idx}`;
                      const checked = state.completedChecklistIds.includes(key);
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(key)}
                            className="w-full text-left flex items-start gap-2 py-1 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span className={checked ? "line-through text-slate-400 dark:text-slate-500" : ""}>
                              {topicName}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="space-y-3 pt-3 border-t border-stone-200 dark:border-slate-800">
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Практична:</strong>{" "}
                      {disc.practical}
                    </p>
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Самостійна:</strong>{" "}
                      {disc.selfStudy}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-slate-800/80 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        openTutorWithPrompt({
                          discipline: disc.title,
                          initialPrompt: remainingTopics.length
                            ? `Допоможи мені опрацювати наступні теми дисципліни «${disc.title}»: ${remainingTopics
                                .slice(0, 3)
                                .join("; ")}. Дай стислий конспект та 2 практичні запитання.`
                            : `Я завершив усі теми курсу «${disc.title}». Підготуй підсумкове бліц-опитування для закріплення знань.`,
                        })
                      }
                      className="font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Вивчати з ШІ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isDbDiscipline) {
                          jumpToSection("sql-trainer");
                        } else {
                          setSubjectFilter(disc.title);
                          document
                            .getElementById("materials-catalog")
                            ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      }}
                      className="font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                    >
                      {isDbDiscipline ? "SQL-тренажер →" : "Матеріали курсу →"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Tools Accordion: SQL Trainer, Glossary, QR Codes */}
      <section className="grid grid-cols-1 gap-3">
        {/* SQL Trainer */}
        <div
          id="sql-trainer"
          className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden scroll-mt-20"
        >
          <button
            type="button"
            onClick={() => setSqlOpen((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between text-left font-bold text-sm text-slate-900 dark:text-white hover:bg-stone-50/70 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-blue-600" />
              <span>Інтерактивний SQL-тренажер (groups, students, disciplines)</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                sqlOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {sqlOpen && (
            <div className="accordion-fade-in px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-slate-500 dark:text-slate-400 font-mono">
                  Таблиці: groups(id, name, specialty) · students(id, name, group_id, score) · disciplines(id, code, title, hours)
                </div>
                <button
                  type="button"
                  onClick={() => setShowSqlTables((v) => !v)}
                  className="font-bold text-blue-700 dark:text-blue-400 hover:underline shrink-0"
                >
                  {showSqlTables ? "Сховати дані таблиць" : "Переглянути таблиці БД"}
                </button>
              </div>
              {showSqlTables && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  {(["groups", "students", "disciplines"] as const).map((tbl) => {
                    const preview = executeSqlQuery(`SELECT * FROM ${tbl};`);
                    return (
                      <div key={tbl} className="space-y-1.5 overflow-x-auto">
                        <div className="font-mono font-bold text-slate-900 dark:text-white flex items-center justify-between">
                          <span>{tbl}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSqlCode(`SELECT * FROM ${tbl};`);
                              setSqlError(null);
                            }}
                            className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            SELECT *
                          </button>
                        </div>
                        <table className="w-full text-[11px] border border-slate-200 dark:border-slate-800">
                          <thead>
                            <tr className="bg-slate-200/70 dark:bg-slate-800">
                              {preview.columns.map((c) => (
                                <th key={c} className="px-1.5 py-1 text-left font-mono">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {preview.rows.slice(0, 4).map((r, ri) => (
                              <tr key={ri}>
                                {r.map((cell, ci) => (
                                  <td key={ci} className="px-1.5 py-1 truncate max-w-[100px]">
                                    {String(cell ?? "")}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <select
                  value={sqlTaskIdx}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setSqlTaskIdx(idx);
                    setSqlCode(SQL_TASKS[idx].query);
                    setSqlError(null);
                  }}
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                >
                  {SQL_TASKS.map((t, i) => (
                    <option key={t.title} value={i}>
                      {i + 1}. {t.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={runSql}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Виконати SQL</span>
                </button>
                <button
                  type="button"
                  onClick={askSqlHint}
                  disabled={sqlAiLoading}
                  className="px-4 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 font-bold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{sqlAiLoading ? "Аналізую…" : "ШІ-підказка"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openTutorWithPrompt({
                      discipline: "Організація баз даних та знань",
                      codeSnippet: sqlCode,
                      initialPrompt: `Розбери мій SQL-запит для завдання «${
                        SQL_TASKS[sqlTaskIdx]?.title ?? "Запит до БД"
                      }»${sqlError ? ` (виникає помилка: ${sqlError})` : ""}. Поясни логіку крок за кроком.`,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold flex items-center gap-1.5"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Обговорити в ШІ-тьюторі</span>
                </button>
              </div>

              <textarea
                rows={4}
                value={sqlCode}
                onChange={(e) => setSqlCode(e.target.value)}
                spellCheck={false}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-amber-200 font-mono text-xs"
              />

              {sqlError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-semibold">
                  {sqlError}
                </div>
              )}

              {sqlResult && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Повернуто рядків: {sqlResult.rows.length}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const header = sqlResult.columns.join(",");
                        const lines = sqlResult.rows.map((r) =>
                          r.map((c) => `"${String(c ?? "NULL").replace(/"/g, '""')}"`).join(",")
                        );
                        downloadCsvFile("sql_result.csv", `${header}\n${lines.join("\n")}\n`);
                        showToast("Результат SQL збережено у CSV", "success");
                      }}
                      className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Download className="w-3 h-3" />
                      <span>Експорт CSV</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                          {sqlResult.columns.map((col) => (
                            <th key={col} className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {sqlResult.rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={sqlResult.columns.length}
                              className="px-3 py-4 text-center text-slate-400"
                            >
                              Запит не повернув жодного рядка
                            </td>
                          </tr>
                        ) : (
                          sqlResult.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 tabular-nums">
                                  {cell === null ? "NULL" : String(cell)}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {sqlAiHint && (
                <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 border border-blue-200 dark:border-slate-700 space-y-2">
                  <div className="font-bold text-blue-800 dark:text-blue-300">Пояснення ШІ-тьютора:</div>
                  <RichText text={sqlAiHint} surface="light" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Glossary */}
        <div
          id="glossary-section"
          className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden scroll-mt-20"
        >
          <button
            type="button"
            onClick={() => setGlossaryOpen((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between text-left font-bold text-sm text-slate-900 dark:text-white hover:bg-stone-50/70 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>Глосарій термінів ({GLOSSARY_TERMS.length})</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                glossaryOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {glossaryOpen && (
            <div className="accordion-fade-in px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={glQuery}
                  onChange={(e) => setGlQuery(e.target.value)}
                  placeholder="Пошук терміна або визначення…"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                {["Усі", "WEB", "Інформатика", "БД та знання"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGlCat(c)}
                    className={`academic-tab-btn px-3 py-1.5 rounded-lg font-semibold ${
                      glCat === c
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <dl key={glCat} className="subtab-fade-in grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredGlossary.map((g) => (
                  <div
                    key={g.term}
                    className="academic-card p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <dt className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                      <span>{g.term}</span>
                      <span className="text-[10px] font-medium text-slate-400">{g.category}</span>
                    </dt>
                    <dd className="text-slate-600 dark:text-slate-300 mt-1">{g.def}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {/* QR Codes */}
        <div
          id="qr-section"
          className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden scroll-mt-20"
        >
          <button
            type="button"
            onClick={() => setQrOpen((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between text-left font-bold text-sm text-slate-900 dark:text-white hover:bg-stone-50/70 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <QrCode className="w-4 h-4 text-amber-600" />
              <span>QR-коди дисциплін для швидкого доступу на парі</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                qrOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {qrOpen && (
            <div className="accordion-fade-in px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  value={qrBaseUrl}
                  onChange={(e) => setQrBaseUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={generateQrCodes}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold"
                >
                  Створити QR-коди
                </button>
              </div>
              {qrImages.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {qrImages.map((item) => (
                    <figure
                      key={item.title}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 flex flex-col items-center text-center"
                    >
                      <img src={item.dataUrl} alt={`QR для ${item.title}`} className="w-40 h-40" />
                      <figcaption className="mt-2 font-bold text-xs">{item.title}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Presentations & Video */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Video className="w-5 h-5 text-blue-600" />
          <span>Презентації, документи та відеоуроки</span>
        </h2>

        {isTeacher && (
          <form
            onSubmit={handleAddMedia}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs"
          >
            <input
              required
              value={mediaTitle}
              onChange={(e) => setMediaTitle(e.target.value)}
              placeholder="Назва презентації або відео"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="Посилання (YouTube / Google Slides)"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <select
              value={mediaSubject}
              onChange={(e) => setMediaSubject(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            >
              {DISCIPLINES.map((d) => (
                <option key={d.id} value={d.title}>
                  {d.title}
                </option>
              ))}
            </select>
            <select
              value={mediaKind}
              onChange={(e) => setMediaKind(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            >
              <option value="Презентація">Презентація</option>
              <option value="Відео">Відео</option>
              <option value="Документ">Документ</option>
            </select>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer">
              <span className="truncate">
                {mediaFile ? mediaFile.name : "Файл (PDF/DOCX/PPTX до 10 МБ)"}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.ppsx"
                className="hidden"
                onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              Додати медіа
            </button>
          </form>
        )}

        {mediaList.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">
            Презентацій і відео поки немає. Викладач може додати посилання на YouTube/Google Slides або завантажити файл.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mediaList.map((m) => {
              const embedSrc = m.url ? getEmbedUrl(m.url) : "";
              const downloadHref = mediaDownloadUrls[m.id] || m.url || "#";
              return (
                <div
                  key={m.id}
                  className="academic-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {m.subject} · {m.kind}
                      </p>
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(m.id)}
                        className="text-rose-500 hover:text-rose-600 p-1"
                        aria-label="Видалити"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {embedSrc && (
                    <iframe
                      src={embedSrc}
                      title={m.title}
                      allowFullScreen
                      loading="lazy"
                      className="w-full aspect-video rounded-xl border border-slate-200 dark:border-slate-800"
                    />
                  )}
                  <a
                    href={downloadHref}
                    download={m.file}
                    target={m.data ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{m.file ? `Завантажити ${m.file}` : "Відкрити ресурс"}</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lecture / Lab / Exam Materials Grid */}
      <section id="materials-catalog" className="space-y-4 scroll-mt-20">
        <div className="academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук теми, лекції або лабораторної…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Фільтр за дисципліною"
              className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-semibold max-w-[200px]"
            >
              <option value="Усі">Усі дисципліни</option>
              {DISCIPLINES.map((d) => (
                <option key={d.id} value={d.title}>
                  {d.title}
                </option>
              ))}
            </select>
            {[
              { id: "all", label: "Усі матеріали" },
              { id: "lecture", label: "Лекції" },
              { id: "lab", label: "Лабораторні" },
              { id: "exam", label: "МКР / Заліки" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id as "all" | MaterialType)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg whitespace-nowrap ${
                  category === tab.id
                    ? "bg-blue-700 text-white shadow-xs"
                    : "bg-stone-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-stone-200/70 dark:hover:bg-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {isTeacher && (
              <button
                type="button"
                onClick={() => setAddMatOpen(true)}
                className="academic-btn px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Додати матеріал</span>
              </button>
            )}
          </div>
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              За вашим запитом навчальних матеріалів не знайдено.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategory("all");
                setSubjectFilter("Усі");
              }}
              className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Скинути фільтри пошуку
            </button>
          </div>
        ) : (
          <div
            key={`${category}-${subjectFilter}`}
            className="subtab-fade-in stagger-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filteredMaterials.map((item) => {
              const typeLabel =
                item.type === "lecture"
                  ? "Лекція"
                  : item.type === "lab"
                    ? "Лабораторна"
                    : "МКР / Залік";
              return (
                <article
                  key={item.id}
                  className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 font-mono tabular-nums">
                      <span>
                        {typeLabel} · {item.date}
                        {item.deadline ? ` · до ${item.deadline}` : ""}
                      </span>
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() => deleteTopic(item.id)}
                          aria-label="Вилучити матеріал"
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                      {item.desc || "Навчально-методичні матеріали до заняття."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between text-xs gap-2">
                    <span className="text-slate-500 dark:text-slate-400 truncate max-w-[165px]">
                      {item.subject || "Комп’ютерні науки"}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {item.type === "lecture" && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              localStorage.setItem(
                                LECTURE_POLL_PREFILL_KEY,
                                JSON.stringify({
                                  id: item.id,
                                  title: item.title,
                                  discipline: item.subject || "WEB-технології та WEB-дизайн",
                                  desc: item.desc || "",
                                })
                              );
                            } catch {
                              // ignore storage quota errors
                            }
                            setActiveTab("lecture-polls");
                          }}
                          className="font-bold text-indigo-700 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                        >
                          <MessageSquareHeart className="w-3 h-3" />
                          <span>ШІ-опитування</span>
                        </button>
                      )}
                      {item.type === "lab" && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("sandbox")}
                          className="font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Sandbox</span>
                        </button>
                      )}
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Відкрити</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        item.type !== "lab" &&
                        item.type !== "lecture" && (
                          <span className="text-slate-500 font-semibold whitespace-nowrap">
                            У програмі курсу
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Material Modal */}
      {addMatOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setAddMatOpen(false)}
        >
          <form
            onSubmit={handleAddMaterial}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
                Новий навчальний матеріал
              </h3>
              <button type="button" onClick={() => setAddMatOpen(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Назва матеріалу
              </label>
              <input
                required
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                placeholder="Напр.: Лекція 4. Асинхронний JavaScript"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Тип
                </label>
                <select
                  value={matType}
                  onChange={(e) => setMatType(e.target.value as MaterialType)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="lecture">Лекція</option>
                  <option value="lab">Лабораторна</option>
                  <option value="exam">МКР / Залік</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дисципліна
                </label>
                <select
                  value={matSubject}
                  onChange={(e) => setMatSubject(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d.id} value={d.title}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дата публікації
                </label>
                <input
                  value={matDate}
                  onChange={(e) => setMatDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дедлайн (необов’язково)
                </label>
                <input
                  type="date"
                  value={matDeadline}
                  onChange={(e) => setMatDeadline(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Опис / вказівки
              </label>
              <textarea
                rows={3}
                value={matDesc}
                onChange={(e) => setMatDesc(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Посилання (необов’язково)
              </label>
              <input
                type="url"
                value={matUrl}
                onChange={(e) => setMatUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddMatOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Зберегти
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
