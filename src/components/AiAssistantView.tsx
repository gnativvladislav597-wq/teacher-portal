import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  Bot,
  CalendarPlus,
  Copy,
  FileCheck2,
  Globe,
  ImagePlus,
  Layers,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { DISCIPLINES, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { TestItem, TutorImageAttachment, TutorMode } from "../types";
import { compressImageFile } from "../utils/aiClient";
import { RichText } from "./RichText";
import { getOffsetIsoDate } from "./AcademicCalendarView";

interface ParsedAiData {
  test?: {
    title?: string;
    discipline?: string;
    duration?: number;
    questions?: Array<{ q: string; opts: string[]; correct: number }>;
  };
  flashcards?: Array<{ q: string; a: string }>;
}

function extractParsedJson(text: string): ParsedAiData | null {
  const match = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1]) as ParsedAiData;
  } catch {
    return null;
  }
}

export function AiAssistantView() {
  const {
    state,
    updateState,
    createTest,
    assignTestToGroup,
    addCalendarEvent,
    setActiveTab,
    speakText,
    showToast,
    tutorSessions,
    activeTutorSessionId,
    setActiveTutorSessionId,
    tutorSending,
    createNewTutorSession,
    deleteTutorSession,
    sendTutorMessage,
    tutorDraftPrompt,
    setTutorDraftPrompt,
    tutorCodeContext,
    setTutorCodeContext,
  } = usePortal();

  const role = state.currentUser?.role ?? "guest";
  const defaultMode: TutorMode =
    role === "teacher" ? "teacher_method" : role === "parent" ? "parent_guide" : "student_tutor";

  const activeSession =
    tutorSessions.find((s) => s.id === activeTutorSessionId) || tutorSessions[0];

  const [discipline, setDiscipline] = useState(
    activeSession?.discipline || DISCIPLINES[0].title
  );
  const [mode, setMode] = useState<TutorMode>(activeSession?.mode || defaultMode);
  const [tone, setTone] = useState("pedagogical");
  const [useGrounding, setUseGrounding] = useState(false);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<TutorImageAttachment | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeSession) {
      setDiscipline(activeSession.discipline);
      setMode(activeSession.mode);
    }
  }, [activeSession?.id]);

  useEffect(() => {
    if (tutorDraftPrompt) {
      setInput(tutorDraftPrompt);
    }
  }, [tutorDraftPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, tutorSending]);

  const starters = useMemo(() => {
    if (mode === "teacher_method") {
      return [
        {
          label: "Згенерувати тест із JSON",
          prompt: `Створи тест з 4 питань з теми «${discipline}» для групи ${state.selectedGroup}. Обов'язково додай JSON-блок у форматі \`\`\`json {"test": {"title": "...", "discipline": "${discipline}", "duration": 15, "questions": [{"q": "...", "opts": ["...", "...", "...", "..."], "correct": 0}]}} \`\`\`.`,
        },
        {
          label: "Набір флеш-карток",
          prompt: `Створи 5 флеш-карток для закріплення матеріалу з дисципліни «${discipline}». Додай JSON-блок \`\`\`json {"flashcards": [{"q": "...", "a": "..."}]} \`\`\`.`,
        },
        {
          label: "Рубрика оцінювання ЛР",
          prompt: `Склади детальну 100-бальну рубрику оцінювання практичної роботи з «${discipline}» (4 критерії по 25 балів).`,
        },
      ];
    }
    if (mode === "parent_guide") {
      return [
        {
          label: "Огляд прогресу та ризиків",
          prompt: "Проаналізуй поточні результати студента та підкажи, на які теми варто звернути увагу перед заліком.",
        },
        {
          label: "План підготовки на тиждень",
          prompt: "Склади комфортний тижневий режим підготовки до найближчих дедлайнів без перевантаження.",
        },
      ];
    }
    return [
      {
        label: "Розібрати складну тему покроково",
        prompt: `Поясни покроково одну з ключових тем дисципліни «${discipline}» і задай мені 1 перевірочне питання.`,
      },
      {
        label: "Тренування перед тестом",
        prompt: `Проведи зі мною короткий інтерактивний бліц-тренінг із 3 запитань по черзі з дисципліни «${discipline}». Задай перше питання.`,
      },
      {
        label: "Допомога з кодом / SQL",
        prompt: `Поясни типові помилки студентів у «${discipline}» та як правильно їх уникати на практиці.`,
      },
    ];
  }, [discipline, mode, state.selectedGroup]);

  const followUps =
    mode === "teacher_method"
      ? ["Зроби завдання складнішими", "Перетвори у JSON для тесту", "Склади план консультації"]
      : mode === "parent_guide"
        ? ["Як організувати підготовку?", "Про що спитати викладача?"]
        : ["Поясни простіше", "Наведи приклад коду", "Задай наступне питання"];

  const handleAttachFile = async (file: Blob, fileName?: string) => {
    try {
      const prepared = await compressImageFile(file, fileName);
      setPendingImage(prepared);
      showToast(`Додано зображення: ${prepared.fileName || "скріншот"}`, "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Не вдалося обробити зображення", "error");
    }
  };

  const handleSend = async (e?: React.FormEvent, overrideText?: string) => {
    if (e) e.preventDefault();
    const text = (overrideText ?? input).trim();
    const imgToSend = overrideText ? undefined : pendingImage || undefined;
    if ((!text && !imgToSend) || tutorSending) return;
    if (!overrideText) {
      setInput("");
      setPendingImage(null);
    }
    setTutorDraftPrompt("");
    await sendTutorMessage(text, {
      sessionId: activeSession?.id,
      discipline,
      mode,
      useGrounding,
      tone,
      image: imgToSend,
    });
  };

  const publishAsTest = (parsed: ParsedAiData) => {
    if (!parsed?.test?.questions?.length) return;
    const newTest: TestItem = {
      id: `t-${Date.now()}`,
      title: parsed.test.title || "Тест від ШІ-тьютора",
      discipline: parsed.test.discipline || discipline,
      duration: parsed.test.duration || 15,
      questions: parsed.test.questions,
    };
    createTest(newTest);
    assignTestToGroup(newTest.id, state.selectedGroup || "K-31", `${getOffsetIsoDate(7)} 23:59`);
    setActiveTab("tests");
  };

  const importFlashcards = (parsed: ParsedAiData) => {
    if (!parsed?.flashcards?.length) return;
    const cards = parsed.flashcards.filter((c) => c.q && c.a);
    updateState((prev) => ({
      ...prev,
      flashcards: [
        ...prev.flashcards,
        ...cards.map((c, idx) => ({
          id: Date.now() + idx,
          q: c.q,
          a: c.a,
          subject: discipline.slice(0, 12),
        })),
      ],
    }));
    showToast(`Імпортовано флеш-карток: ${cards.length}`, "success");
    setActiveTab("flashcards");
  };

  const addReplyToCalendar = (text: string) => {
    const firstLine =
      text
        .split(/\r?\n/)
        .map((l) => l.replace(/^[#*\-\s]+/, "").trim())
        .find(Boolean) || "Навчальна консультація";
    const groupCode =
      state.groups.find((g) => g.key === state.selectedGroup)?.code ?? "Усі";
    addCalendarEvent({
      title: firstLine.slice(0, 72),
      date: getOffsetIsoDate(3),
      time: "14:30",
      type: "event",
      group: groupCode,
      subject: discipline,
      location: "Каб. 58",
      description: text.slice(0, 220),
      author: state.currentUser?.name || getShortTeacherName(resolveActiveTeacherProfile(state).name),
    });
    setActiveTab("calendar");
  };

  const saveToNotifications = (text: string) => {
    updateState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: "Конспект від ШІ-тьютора",
          text: text.slice(0, 120) + "…",
          date: "Щойно",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    showToast("Збережено в сповіщеннях", "success");
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Живий контекст курсу · Стрийський фаховий коледж ЛНУП
          </p>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-blue-700 dark:text-blue-400" />
            <span>Мультидіалоговий ШІ-тьютор і методист</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Послідовне навчання з пам’яттю діалогу, розбором коду, перевірочними питаннями та конструктором тестів
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            aria-label="Активна дисципліна"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
          >
            {DISCIPLINES.map((d) => (
              <option key={d.id} value={d.title}>
                {d.title}
              </option>
            ))}
          </select>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as TutorMode)}
            aria-label="Режим ШІ-тьютора"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
          >
            <option value="student_tutor">Наставник студента</option>
            <option value="teacher_method">Методист викладача</option>
            <option value="parent_guide">Порадник батьків</option>
          </select>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
            <Globe className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>Google Пошук</span>
            <input
              type="checkbox"
              checked={useGrounding}
              onChange={(e) => setUseGrounding(e.target.checked)}
              className="accent-blue-700"
            />
          </label>
        </div>
      </div>

      {/* Main Two-Column Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Sessions History & Starters */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Гілки діалогів ({tutorSessions.length})
              </span>
              <button
                type="button"
                onClick={() => createNewTutorSession({ discipline, mode })}
                className="academic-btn px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Новий діалог</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
              {tutorSessions.map((s) => {
                const isActive = s.id === activeSession?.id;
                return (
                  <div
                    key={s.id}
                    className={`academic-row flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                      isActive
                        ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTutorSessionId(s.id)}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {s.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {s.discipline} · {s.messages.length} повід.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTutorSession(s.id)}
                      aria-label="Видалити діалог"
                      className="p-1.5 text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Швидкий старт за сценарієм
              </span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                aria-label="Тон тьютора"
                className="text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-200"
              >
                <option value="pedagogical">Академічний</option>
                <option value="motivational">Підтримуючий</option>
                <option value="concise">Стислий</option>
              </select>
            </div>
            <div className="space-y-2">
              {starters.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  disabled={tutorSending}
                  onClick={() => void handleSend(undefined, st.prompt)}
                  className="academic-card w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 bg-slate-50/70 dark:bg-slate-950/60"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{st.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {st.prompt}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right: Active Multi-Turn Conversation */}
        <section className="lg:col-span-8 academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col min-h-[540px] max-h-[760px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">{activeSession?.title}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{discipline}</span>
            </div>
            {tutorCodeContext && (
              <button
                type="button"
                onClick={() => setTutorCodeContext("")}
                className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
              >
                Прикріплений код ({tutorCodeContext.length} симв.) ×
              </button>
            )}
          </div>

          <div
            key={activeSession?.id || "empty-session"}
            className="subtab-fade-in flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar"
          >
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Почніть навчальний діалог
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                  Тьютор автоматично враховує вашу роль ({state.currentUser?.roleLabel || "Гість"}), групу,
                  актуальні теми дисципліни та календар дедлайнів.
                </p>
              </div>
            ) : (
              activeSession.messages.map((msg, msgIdx) => {
                const isError = msg.id.startsWith("tm_err_");
                const parsed = msg.role === "model" && !isError ? extractParsedJson(msg.text) : null;
                const prevUserPrompt = isError
                  ? [...activeSession.messages.slice(0, msgIdx)]
                      .reverse()
                      .find((m) => m.role === "user")?.text
                  : undefined;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3.5 ${
                        msg.role === "user"
                          ? "bg-blue-700 text-white text-xs sm:text-sm"
                          : isError
                            ? "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs sm:text-sm"
                            : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <div className="space-y-2">
                          {msg.attachmentPreview ? (
                            <img
                              src={msg.attachmentPreview}
                              alt={msg.attachmentName || "Доданий скріншот"}
                              className="max-h-52 rounded-lg border border-blue-500/40 object-contain bg-white/10"
                            />
                          ) : msg.attachmentName ? (
                            <div className="text-[11px] text-blue-100 font-mono">
                              [Зображення: {msg.attachmentName}]
                            </div>
                          ) : null}
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        </div>
                      ) : isError ? (
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          <div className="space-y-2">
                            <p className="leading-relaxed font-medium">{msg.text}</p>
                            {prevUserPrompt && (
                              <button
                                type="button"
                                disabled={tutorSending}
                                onClick={() => void handleSend(undefined, prevUserPrompt)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Повторити запит</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <RichText text={msg.text} surface="light" />
                      )}

                      {!isError && msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 text-[11px]">
                          {msg.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 dark:text-blue-400 hover:underline truncate max-w-[220px]"
                            >
                              {src.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span className="tabular-nums">{msg.createdAt}</span>
                      {msg.role === "model" && !isError && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(msg.text);
                              showToast("Текст скопійовано", "success");
                            }}
                            className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400"
                          >
                            <Copy className="w-3 h-3" />
                            Копіювати
                          </button>
                          <button
                            type="button"
                            onClick={() => speakText(msg.text)}
                            className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400"
                          >
                            <Volume2 className="w-3 h-3" />
                            Озвучити
                          </button>
                          <button
                            type="button"
                            onClick={() => addReplyToCalendar(msg.text)}
                            className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400"
                          >
                            <CalendarPlus className="w-3 h-3" />
                            У календар
                          </button>
                          <button
                            type="button"
                            onClick={() => saveToNotifications(msg.text)}
                            className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-400"
                          >
                            <BookmarkPlus className="w-3 h-3" />
                            Зберегти
                          </button>
                          {parsed?.test && role === "teacher" && (
                            <button
                              type="button"
                              onClick={() => publishAsTest(parsed)}
                              className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              Опублікувати тест
                            </button>
                          )}
                          {parsed?.flashcards && (
                            <button
                              type="button"
                              onClick={() => importFlashcards(parsed)}
                              className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 hover:underline"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              У флеш-картки ({parsed.flashcards.length})
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {tutorSending && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 animate-pulse">
                ШІ-тьютор аналізує контекст курсу та готує відповідь…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {followUps.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={tutorSending}
                  onClick={() => void handleSend(undefined, chip)}
                  className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 transition-colors whitespace-nowrap"
                >
                  {chip}
                </button>
              ))}
            </div>

            {pendingImage && (
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/70">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={pendingImage.previewUrl}
                    alt={pendingImage.fileName || "Прев’ю скріншоту"}
                    className="w-11 h-11 rounded-lg object-cover border border-stone-300 dark:border-slate-600 shrink-0"
                  />
                  <div className="min-w-0 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {pendingImage.fileName || "Скріншот помилки"}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Готово до аналізу ШІ-тьютором
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label="Прибрати зображення"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-900 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={(e) => void handleSend(e)} className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleAttachFile(file, file.name);
                }}
              />
              <button
                type="button"
                disabled={tutorSending}
                onClick={() => fileInputRef.current?.click()}
                title="Додати скріншот помилки або фото завдання"
                aria-label="Додати зображення"
                className="academic-btn h-11 w-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center justify-center shrink-0 disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => {
                  const items = Array.from(e.clipboardData?.items || []);
                  const imgItem = items.find((item) => item.type.startsWith("image/"));
                  const blob = imgItem?.getAsFile();
                  if (blob) {
                    e.preventDefault();
                    void handleAttachFile(blob, "скріншот_з_буфера.jpg");
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Запитайте ШІ-тьютора або вставте (Ctrl+V) скріншот помилки…"
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 resize-none"
              />
              <button
                type="submit"
                disabled={tutorSending || (!input.trim() && !pendingImage)}
                className="academic-btn h-11 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 shrink-0 whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>Надіслати</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
