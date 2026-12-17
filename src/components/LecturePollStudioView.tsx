import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart2,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Lock,
  MessageSquareHeart,
  Printer,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";
import { DISCIPLINES, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import {
  parseGeneratedLectureEngagement,
  parseJsonResponse,
  type LectureReflectionFramework,
} from "../utils/aiClient";
import { RichText } from "./RichText";

export const LECTURE_POLL_PREFILL_KEY = "lnup_pending_lecture_poll_topic";
const STORAGE_KEY = "lnup_lecture_polls_v1";

interface LecturePollQuestion {
  id: string;
  question: string;
  kind: "single_choice" | "understanding_scale";
  options: string[];
  votes: number[];
  insightNote: string;
}

interface LectureReflectionPromptItem {
  id: string;
  prompt: string;
  framework: LectureReflectionFramework;
  placeholder: string;
}

interface StudentReflectionEntry {
  id: string;
  promptId: string;
  studentName: string;
  groupCode: string;
  confidence: number; // 1..5
  text: string;
  createdAt: string;
}

export interface LectureEngagementSession {
  id: string;
  title: string;
  discipline: string;
  lectureTitle: string;
  groupCode: string;
  summary: string;
  createdAt: string;
  isAiGenerated: boolean;
  isOpen: boolean;
  polls: LecturePollQuestion[];
  reflections: LectureReflectionPromptItem[];
  entries: StudentReflectionEntry[];
  aiSynthesis?: string;
}

function createStarterSessions(): LectureEngagementSession[] {
  return [
    {
      id: "lp-starter-html5",
      title: "Пульс-опитування · Лекція 1. Семантика HTML5 та WCAG 2.1",
      discipline: "WEB-технології та WEB-дизайн",
      lectureTitle: "Тема 1. Вступ до HTML5 & Семантична розмітка",
      groupCode: "К-31",
      summary:
        "Перевірка розуміння семантичних орієнтирів HTML5, зв’язку label/input та базових вимог екранної доступності.",
      createdAt: "17.12.2026",
      isAiGenerated: false,
      isOpen: true,
      polls: [
        {
          id: "p-1",
          question: "Який елемент HTML5 варто обрати для самостійної новинної картки замість <div>?",
          kind: "single_choice",
          options: ["<article>", "<section>", "<aside>", "<span>"],
          votes: [9, 3, 1, 0],
          insightNote:
            "Варіант <section> замість <article> вказує на потребу уточнити різницю між самостійним контентом і тематичним блоком.",
        },
        {
          id: "p-2",
          question: "Оцініть вашу впевненість у використанні ARIA-атрибутів та <label for='...'>:",
          kind: "understanding_scale",
          options: [
            "5 — Усе зрозуміло, можу застосувати на практиці",
            "4 — Добре, але потрібні 1–2 приклади форм",
            "3 — Частково зрозуміло, плутаю alt та aria-label",
            "2 — Потребує додаткового розбору на парі",
          ],
          votes: [5, 6, 2, 0],
          insightNote:
            "Переважання оцінок 4–5 свідчить про готовність до лабораторної роботи з невеликим акцентом на доступності форм.",
        },
      ],
      reflections: [
        {
          id: "r-1",
          framework: "muddiest_point",
          prompt: "Який момент сьогоднішньої лекції залишився найменш зрозумілим?",
          placeholder: "Наприклад: Коли використовувати <section>, а коли <article>…",
        },
        {
          id: "r-2",
          framework: "takeaway",
          prompt: "Назвіть 1 прийом семантичної розмітки, який ви одразу застосуєте в лабораторній:",
          placeholder: "Наприклад: Заміню <div class='nav'> на <nav> і додам <main>…",
        },
      ],
      entries: [
        {
          id: "e-1",
          promptId: "r-1",
          studentName: "Мельник Анастасія",
          groupCode: "К-31",
          confidence: 4,
          text: "Хотілося б побачити ще один приклад різниці між порожнім alt=\"\" для декоративних іконок і aria-hidden=\"true\".",
          createdAt: "10:42",
        },
        {
          id: "e-2",
          promptId: "r-2",
          studentName: "Петренко Артем",
          groupCode: "К-31",
          confidence: 5,
          text: "Одразу структуруватиму макет через <header>, <main>, <nav> і <footer> та прив’яжу всі <label for='...'>.",
          createdAt: "10:45",
        },
      ],
    },
    {
      id: "lp-starter-grid",
      title: "Рефлексія · Тема 3. CSS Grid & Responsive UI",
      discipline: "WEB-технології та WEB-дизайн",
      lectureTitle: "Тема 3. CSS Grid & Responsive UI",
      groupCode: "К-31",
      summary:
        "Зворотний зв’язок після пояснення двовимірних сіток CSS Grid, функції minmax() та адаптивних медіа-запитів.",
      createdAt: "16.12.2026",
      isAiGenerated: false,
      isOpen: true,
      polls: [
        {
          id: "p-grid-1",
          question: "Що найкраще пояснює перевагу CSS Grid над Flexbox у сьогоднішньому кейсі?",
          kind: "single_choice",
          options: [
            "Керування рядками та колонками одночасно (2D-сітка)",
            "Можливість задавати display: flex",
            "Автоматичне підключення шрифтів",
          ],
          votes: [11, 1, 0],
          insightNote: "Більшість групи чітко розрізняє 1D (Flexbox) та 2D (Grid) моделі розкладки.",
        },
      ],
      reflections: [
        {
          id: "r-grid-1",
          framework: "3-2-1",
          prompt: "3-2-1 рефлексія: 2 ідеї, які ви запам’ятали, і 1 запитання до тренажера CSS Grid:",
          placeholder: "2 ідеї: fr-одиниці та auto-fit minmax; 1 питання: коли краще auto-fill?",
        },
      ],
      entries: [
        {
          id: "e-grid-1",
          promptId: "r-grid-1",
          studentName: "Шевченко Олена",
          groupCode: "К-31",
          confidence: 4,
          text: "Запам’ятала repeat(auto-fit, minmax(220px, 1fr)) та властивість gap. Хотілося б розібрати різницю між auto-fit і auto-fill.",
          createdAt: "12:18",
        },
      ],
    },
  ];
}

function loadSessions(): LectureEngagementSession[] {
  if (typeof window === "undefined") return createStarterSessions();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createStarterSessions();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as LectureEngagementSession[])
      : createStarterSessions();
  } catch {
    return createStarterSessions();
  }
}

function frameworkLabel(fw: LectureReflectionFramework, isEn: boolean): string {
  switch (fw) {
    case "3-2-1":
      return isEn ? "3-2-1 Reflection" : "Метод 3-2-1";
    case "muddiest_point":
      return isEn ? "Muddiest Point" : "Незрозуміла точка";
    case "application":
      return isEn ? "Practical Application" : "Застосування в практиці";
    default:
      return isEn ? "Key Takeaway" : "Головний висновок";
  }
}

export function LecturePollStudioView() {
  const { state, updateState, showToast } = usePortal();
  const isEn = state.lang === "en";
  const role = state.currentUser?.role ?? "guest";
  const isTeacher = role === "teacher";
  const activeTeacher = resolveActiveTeacherProfile(state);

  const [sessions, setSessions] = useState<LectureEngagementSession[]>(() => loadSessions());
  const [activeSessionId, setActiveSessionId] = useState<string>(() => loadSessions()[0]?.id || "");
  const [votedMap, setVotedMap] = useState<Record<string, number>>({});

  // AI Generator Form State
  const lectureTopics = useMemo(() => {
    const lectures = state.topics.filter((t) => t.type === "lecture");
    return lectures.length > 0 ? lectures : state.topics;
  }, [state.topics]);

  const [genDiscipline, setGenDiscipline] = useState<string>(DISCIPLINES[0].title);
  const [genTopicId, setGenTopicId] = useState<string>(lectureTopics[0]?.id || "");
  const [genLectureTitle, setGenLectureTitle] = useState<string>(
    lectureTopics[0]?.title || DISCIPLINES[0].topics[0] || ""
  );
  const [genLectureNotes, setGenLectureNotes] = useState<string>(
    lectureTopics[0]?.desc || ""
  );
  const [genPreset, setGenPreset] = useState<"both" | "polls" | "reflection">("both");
  const [genGroupKey, setGenGroupKey] = useState<string>(state.selectedGroup || "K-31");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Student Reflection Submission Form State
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [reflectionAuthor, setReflectionAuthor] = useState<string>(
    state.currentUser?.name || (isEn ? "LNUP Student" : "Студент ЛНУП")
  );
  const [reflectionConfidence, setReflectionConfidence] = useState<number>(4);
  const [reflectionText, setReflectionText] = useState<string>("");

  // AI Synthesis & Print State
  const [synthesizing, setSynthesizing] = useState(false);
  const [synthError, setSynthError] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState(false);

  // Persist sessions
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 25)));
    } catch {
      // Ignore quota errors
    }
  }, [sessions]);

  // Update reflection author when currentUser changes
  useEffect(() => {
    if (state.currentUser?.name) {
      setReflectionAuthor(state.currentUser.name);
    }
  }, [state.currentUser?.name]);

  // Handle prefill passed from MaterialsView lecture card
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(LECTURE_POLL_PREFILL_KEY);
      if (!raw) return;
      window.localStorage.removeItem(LECTURE_POLL_PREFILL_KEY);
      const prefill = JSON.parse(raw) as {
        id?: string;
        title?: string;
        discipline?: string;
        desc?: string;
      };
      if (prefill.discipline) setGenDiscipline(prefill.discipline);
      if (prefill.id) setGenTopicId(prefill.id);
      if (prefill.title) setGenLectureTitle(prefill.title);
      if (prefill.desc) setGenLectureNotes(prefill.desc);
    } catch {
      // Ignore invalid prefill payload
    }
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0] || null,
    [sessions, activeSessionId]
  );

  // Keep selectedPromptId synced to activeSession
  useEffect(() => {
    if (!activeSession) return;
    if (
      !selectedPromptId ||
      !activeSession.reflections.some((r) => r.id === selectedPromptId)
    ) {
      setSelectedPromptId(activeSession.reflections[0]?.id || "");
    }
  }, [activeSession, selectedPromptId]);

  const kpiStats = useMemo(() => {
    const totalSessions = sessions.length;
    let totalVotes = 0;
    let totalEntries = 0;
    let confSum = 0;
    for (const s of sessions) {
      for (const p of s.polls) {
        totalVotes += p.votes.reduce((a, b) => a + b, 0);
      }
      totalEntries += s.entries.length;
      for (const e of s.entries) {
        confSum += e.confidence;
      }
    }
    const avgConfidence = totalEntries > 0 ? (confSum / totalEntries).toFixed(1) : "—";
    return { totalSessions, totalVotes, totalEntries, avgConfidence };
  }, [sessions]);

  const handleSelectTopic = (topicId: string) => {
    setGenTopicId(topicId);
    const found = state.topics.find((t) => t.id === topicId);
    if (found) {
      if (found.subject) setGenDiscipline(found.subject);
      setGenLectureTitle(found.title);
      setGenLectureNotes(found.desc || "");
    }
  };

  const handleGenerateWithAi = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const discObj = DISCIPLINES.find((d) => d.title === genDiscipline);
    const fallbackTopics = discObj ? discObj.topics.join("; ") : "";
    const lectureName = genLectureTitle.trim() || genDiscipline;
    const notes =
      genLectureNotes.trim() ||
      (fallbackTopics ? `Ключові питання програми: ${fallbackTopics}` : lectureName);

    const groupCode = state.groups.find((g) => g.key === genGroupKey)?.code || genGroupKey;

    const formatInstruction =
      genPreset === "polls"
        ? "Зроби акцент на 3 інтерактивних питаннях швидкого опитування (polls) і 1 короткому питанні рефлексії."
        : genPreset === "reflection"
          ? "Зроби акцент на 1 шкалі розуміння в опитуванні (polls) і 3 різноформатних питаннях рефлексії (3-2-1, muddiest_point, takeaway)."
          : "Створи збалансований комплект: 2–3 питання опитування (polls) і 2–3 запитання для рефлексії студентів (reflections).";

    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "lecture_poll_json",
          lang: state.lang,
          prompt: `Дисципліна: «${genDiscipline}».\nГрупа: ${groupCode}.\nЛекція / тема: «${lectureName}».\nМатеріали та тези лекції:\n${notes.slice(0, 3200)}\n\nЗавдання: ${formatInstruction}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "Failed to generate lecture engagement kit" : "Помилка ШІ-генерації опитування"
      );
      const parsed = parseGeneratedLectureEngagement(String(data.text || ""));

      const nowId = Date.now();
      const newSession: LectureEngagementSession = {
        id: `lp-${nowId}`,
        title: parsed.title,
        discipline: genDiscipline,
        lectureTitle: lectureName,
        groupCode,
        summary: parsed.summary,
        createdAt: new Date().toLocaleDateString(isEn ? "en-GB" : "uk-UA"),
        isAiGenerated: true,
        isOpen: true,
        polls: parsed.polls.map((p, idx) => ({
          id: `poll-${nowId}-${idx}`,
          question: p.question,
          kind: p.kind,
          options: p.options,
          votes: p.options.map(() => 0),
          insightNote: p.insightNote,
        })),
        reflections: parsed.reflections.map((r, idx) => ({
          id: `refl-${nowId}-${idx}`,
          prompt: r.prompt,
          framework: r.framework,
          placeholder: r.placeholder,
        })),
        entries: [],
      };

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setSynthError(null);
      showToast(
        isEn
          ? "AI lecture poll & reflection kit created"
          : "ШІ створив інтерактивне опитування та рефлексію до лекції",
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not generate poll with AI"
            : "Не вдалося згенерувати опитування з ШІ";
      setGenError(msg);
      showToast(msg, "error");
    } finally {
      setGenerating(false);
    }
  };

  const castVote = (sessionId: string, pollId: string, optionIdx: number) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session || !session.isOpen) return;
    const voteKey = `${sessionId}:${pollId}`;
    const prevChoice = votedMap[voteKey];

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        return {
          ...s,
          polls: s.polls.map((p) => {
            if (p.id !== pollId) return p;
            const nextVotes = [...p.votes];
            if (prevChoice !== undefined && nextVotes[prevChoice] > 0) {
              nextVotes[prevChoice] = nextVotes[prevChoice] - 1;
            }
            nextVotes[optionIdx] = (nextVotes[optionIdx] || 0) + 1;
            return { ...p, votes: nextVotes };
          }),
        };
      })
    );
    setVotedMap((prev) => ({ ...prev, [voteKey]: optionIdx }));
    showToast(isEn ? "Vote recorded" : "Ваш голос враховано", "success");
  };

  const handleSubmitReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !activeSession.isOpen) return;
    const text = reflectionText.trim();
    if (!text) {
      showToast(
        isEn ? "Write your reflection before submitting" : "Введіть текст рефлексії перед відправленням",
        "error"
      );
      return;
    }
    const promptId = selectedPromptId || activeSession.reflections[0]?.id || "r-0";
    const entry: StudentReflectionEntry = {
      id: `re-${Date.now()}`,
      promptId,
      studentName: reflectionAuthor.trim() || (isEn ? "LNUP Student" : "Студент ЛНУП"),
      groupCode: state.currentUser?.group || activeSession.groupCode,
      confidence: reflectionConfidence,
      text,
      createdAt: new Date().toLocaleTimeString(isEn ? "en-GB" : "uk-UA", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, entries: [entry, ...s.entries] } : s
      )
    );
    setReflectionText("");
    showToast(isEn ? "Reflection submitted" : "Рефлексію збережено", "success");
  };

  const handleSynthesizeReflections = async () => {
    if (!activeSession) return;
    const pollSummary = activeSession.polls
      .map((p) => {
        const total = p.votes.reduce((a, b) => a + b, 0);
        const lines = p.options
          .map((opt, idx) => `  • ${opt}: ${p.votes[idx] || 0} гол.`)
          .join("\n");
        return `Опитування «${p.question}» (усього ${total} гол.):\n${lines}`;
      })
      .join("\n\n");

    const reflectionsSummary =
      activeSession.entries.length > 0
        ? activeSession.entries
            .map(
              (ent) =>
                `- ${ent.studentName} (впевненість ${ent.confidence}/5): «${ent.text}»`
            )
            .join("\n")
        : "Письмових рефлексій студентів ще не додано.";

    setSynthesizing(true);
    setSynthError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "assistant",
          tone: "pedagogical",
          lang: state.lang,
          prompt: `Ти — методист викладача коледжу. Проаналізуй результати інтерактивного опитування та рефлексій студентів після лекції «${activeSession.lectureTitle}» (${activeSession.discipline}, група ${activeSession.groupCode}):\n\n${pollSummary}\n\nРефлексії студентів:\n${reflectionsSummary}\n\nСтисло узагальни:\n1) Загальний рівень розуміння теми групою.\n2) Головні «вузькі місця» або незрозумілі поняття.\n3) 2–3 конкретні кроки для початку наступної лекції чи практичної.`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        isEn ? "Failed to synthesize reflections" : "Помилка ШІ-аналізу рефлексій"
      );
      const synthesisText = String(data.text || "").trim();
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id ? { ...s, aiSynthesis: synthesisText } : s
        )
      );
      showToast(
        isEn ? "AI synthesis generated" : "ШІ сформував аналітичний висновок",
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not analyze reflections"
            : "Не вдалося виконати ШІ-аналіз відповідей";
      setSynthError(msg);
      showToast(msg, "error");
    } finally {
      setSynthesizing(false);
    }
  };

  const toggleSessionOpen = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, isOpen: !s.isOpen } : s))
    );
  };

  const resetSessionVotes = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              polls: s.polls.map((p) => ({ ...p, votes: p.options.map(() => 0) })),
            }
          : s
      )
    );
    showToast(isEn ? "Poll votes reset" : "Лічильники опитування обнулено", "info");
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(next[0]?.id || "");
      }
      return next;
    });
    showToast(isEn ? "Session removed" : "Сесію опитування видалено", "info");
  };

  const publishPollNotice = (session: LectureEngagementSession) => {
    updateState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-lp-${Date.now()}`,
          title: isEn ? `Lecture Poll: ${session.lectureTitle}` : `Опитування до лекції: ${session.lectureTitle}`,
          text: `${session.discipline} · Група ${session.groupCode} · ${session.polls.length} пит., ${session.reflections.length} рефлексій`,
          date: "Щойно",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    showToast(
      isEn ? "Published to portal notifications" : "Опубліковано в сповіщеннях порталу",
      "success"
    );
  };

  const handlePrint = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintMode(false), 300);
    }, 60);
  };

  const activePromptObj =
    activeSession?.reflections.find((r) => r.id === selectedPromptId) ||
    activeSession?.reflections[0];

  return (
    <div className="space-y-6">
      <div className={printMode ? "no-print space-y-6" : "space-y-6"}>
        {/* Editorial Hero Header */}
        <section className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {isEn
                ? "AI Lecture Engagement · Stryi College LNUP"
                : "ШІ-інструмент зворотного зв’язку · Кабінет №58"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isEn
                ? "AI Lecture Polls & Student Reflections"
                : "Генератор опитувань та рефлексій за матеріалами лекцій"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {isEn
                ? "Turn any lecture topic or slide notes into live pulse polls, 3-2-1 reflection prompts, and AI class comprehension summaries."
                : "Миттєво створюйте інтерактивні пульс-опитування та структуровані рефлексії студентів із конспектів лекцій, збирайте відповіді й отримуйте ШІ-аналіз прогалин."}
            </p>
          </div>
          {activeSession && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isEn ? "Print Report (PDF)" : "Звіт (PDF)"}</span>
              </button>
            </div>
          )}
        </section>

        {/* 4-Column KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Engagement Kits" : "Активних опитувань"}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {kpiStats.totalSessions}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Student Votes" : "Усього голосів у пулсах"}
            </div>
            <div className="font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-1">
              {kpiStats.totalVotes}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Written Reflections" : "Зібрано рефлексій"}
            </div>
            <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
              {kpiStats.totalEntries}
            </div>
          </div>
          <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Avg Confidence (1–5)" : "Середня впевненість"}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {kpiStats.avgConfidence === "—" ? "—" : `${kpiStats.avgConfidence} / 5`}
            </div>
          </div>
        </section>

        {/* AI Generator Panel */}
        <form
          onSubmit={(e) => void handleGenerateWithAi(e)}
          className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 dark:border-slate-800 pb-3">
            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>
                {isEn
                  ? "Generate Interactive Poll & Reflections from Lecture Material"
                  : "Швидка ШІ-генерація за матеріалами лекції"}
              </span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Powered by Gemini" : "Аналіз тез конспекту через Gemini"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Discipline" : "Дисципліна"}
              </label>
              <select
                value={genDiscipline}
                onChange={(e) => setGenDiscipline(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 font-semibold text-slate-900 dark:text-white"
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
                {isEn ? "Select Lecture from Catalog" : "Обрати лекцію з каталогу"}
              </label>
              <select
                value={genTopicId}
                onChange={(e) => handleSelectTopic(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 font-semibold text-slate-900 dark:text-white"
              >
                <option value="">{isEn ? "Custom lecture topic…" : "Власна тема лекції…"}</option>
                {lectureTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Format" : "Формат комплекту"}
              </label>
              <select
                value={genPreset}
                onChange={(e) =>
                  setGenPreset(e.target.value as "both" | "polls" | "reflection")
                }
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 font-semibold text-slate-900 dark:text-white"
              >
                <option value="both">
                  {isEn ? "Polls + Reflections (Full Kit)" : "Опитування + Рефлексія (комплект)"}
                </option>
                <option value="polls">
                  {isEn ? "Pulse Polls Focus (3 questions)" : "Бліц-опитування (3 питання)"}
                </option>
                <option value="reflection">
                  {isEn ? "Deep Reflection (3-2-1 & Muddiest)" : "Рефлексія (3-2-1 / Незрозуміле)"}
                </option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Target Group" : "Група"}
              </label>
              <select
                value={genGroupKey}
                onChange={(e) => setGenGroupKey(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 font-semibold text-slate-900 dark:text-white"
              >
                {state.groups.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.code} · {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
            <div className="lg:col-span-4">
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn ? "Lecture Title / Topic" : "Назва лекції або тема"}
              </label>
              <input
                type="text"
                required
                value={genLectureTitle}
                onChange={(e) => setGenLectureTitle(e.target.value)}
                placeholder={
                  isEn
                    ? "e.g., Lecture 4. Normalization up to 3NF & JOIN"
                    : "Напр.: Лекція 4. Асинхронний JS або Нормалізація БД"
                }
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div className="lg:col-span-8">
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {isEn
                  ? "Lecture Notes, Key Theses, or Slide Text"
                  : "Матеріал лекції, конспект або тези слайдів"}
              </label>
              <textarea
                rows={2}
                value={genLectureNotes}
                onChange={(e) => setGenLectureNotes(e.target.value)}
                placeholder={
                  isEn
                    ? "Paste lecture highlights, definitions, or code concepts so AI builds targeted polls & reflections…"
                    : "Вставте тези лекції, визначення або фрагмент конспекту — ШІ створить прицільні питання та рефлексії саме за цим матеріалом…"
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {genError && (
            <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {genError}
              </span>
              <button
                type="button"
                onClick={() => void handleGenerateWithAi()}
                className="px-3 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold shrink-0"
              >
                {isEn ? "Retry" : "Повторити"}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? "Output includes multiple-choice pulse questions, understanding scales, and structured reflection prompts."
                : "Результат містить питання опитування, шкалу розуміння та підказки для письмової рефлексії."}
            </span>
            <button
              type="submit"
              disabled={generating}
              className="academic-btn px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {generating
                  ? isEn
                    ? "Generating with AI…"
                    : "ШІ формує комплект…"
                  : isEn
                    ? "Generate Poll & Reflections"
                    : "Згенерувати опитування та рефлексію"}
              </span>
            </button>
          </div>
        </form>

        {/* Two-Column Workspace: Sessions List + Active Interactive Board */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Sessions List */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <span>{isEn ? "Lecture Sessions" : "Сесії за лекціями"}</span>
                <span className="font-mono text-slate-500 tabular-nums">{sessions.length}</span>
              </div>

              {sessions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  {isEn
                    ? "Generate your first poll above."
                    : "Створіть перше опитування за допомогою ШІ вище."}
                </p>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto custom-scrollbar pr-1">
                  {sessions.map((s) => {
                    const isActive = activeSession?.id === s.id;
                    const votesCount = s.polls.reduce(
                      (sum, p) => sum + p.votes.reduce((a, b) => a + b, 0),
                      0
                    );
                    return (
                      <div
                        key={s.id}
                        className={`academic-row rounded-xl border p-3 transition-colors ${
                          isActive
                            ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                            : "border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSessionId(s.id);
                            setSynthError(null);
                          }}
                          className="w-full text-left space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>
                              {s.groupCode} · {s.createdAt}
                              {s.isAiGenerated ? " · AI" : ""}
                            </span>
                            <span
                              className={
                                s.isOpen
                                  ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                                  : "text-slate-500"
                              }
                            >
                              {s.isOpen
                                ? isEn
                                  ? "Open"
                                  : "Відкрито"
                                : isEn
                                  ? "Closed"
                                  : "Завершено"}
                            </span>
                          </div>
                          <div className="font-display font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {s.polls.length} {isEn ? "polls" : "опит."} · {votesCount}{" "}
                            {isEn ? "votes" : "гол."} · {s.entries.length}{" "}
                            {isEn ? "reflections" : "рефл."}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* Right: Active Interactive Poll & Reflection Workspace */}
          <section className="lg:col-span-8 space-y-5">
            {activeSession ? (
              <div
                key={activeSession.id}
                className="subtab-fade-in space-y-5"
              >
                {/* Session Details Card */}
                <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {activeSession.discipline} · {activeSession.groupCode} ·{" "}
                        {activeSession.createdAt}
                      </div>
                      <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white">
                        {activeSession.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {activeSession.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() => publishPollNotice(activeSession)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isEn ? "Notify Group" : "Оголосити"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSessionOpen(activeSession.id)}
                        className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
                      >
                        {activeSession.isOpen ? (
                          <>
                            <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                            <span>{isEn ? "Close" : "Закрити"}</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                            <span>{isEn ? "Reopen" : "Відкрити"}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => resetSessionVotes(activeSession.id)}
                        title={isEn ? "Reset votes" : "Скинути голоси"}
                        aria-label={isEn ? "Reset votes" : "Скинути голоси"}
                        className="p-2 rounded-lg border border-stone-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSession(activeSession.id)}
                        title={isEn ? "Delete session" : "Видалити сесію"}
                        aria-label={isEn ? "Delete session" : "Видалити сесію"}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Interactive Polls */}
                <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 dark:border-slate-800 pb-3">
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <BarChart2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      <span>
                        {isEn
                          ? "Interactive Pulse Polls (Click to Vote)"
                          : "Інтерактивні опитування (натисніть варіант для голосування)"}
                      </span>
                    </h4>
                  </div>

                  <div className="space-y-5">
                    {activeSession.polls.map((poll, pIdx) => {
                      const totalVotes = poll.votes.reduce((a, b) => a + b, 0);
                      const myVote = votedMap[`${activeSession.id}:${poll.id}`];
                      return (
                        <div
                          key={poll.id}
                          className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-950/60 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {poll.kind === "understanding_scale"
                                  ? isEn
                                    ? "Understanding Scale"
                                    : "Шкала розуміння"
                                  : isEn
                                    ? "Concept Check Poll"
                                    : "Експрес-перевірка"}
                                {" · "}
                                <span className="tabular-nums">
                                  {totalVotes} {isEn ? "votes" : "голосів"}
                                </span>
                              </div>
                              <h5 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white mt-0.5">
                                {pIdx + 1}. {poll.question}
                              </h5>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {poll.options.map((opt, oIdx) => {
                              const count = poll.votes[oIdx] || 0;
                              const pct =
                                totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                              const isMine = myVote === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  disabled={!activeSession.isOpen}
                                  onClick={() => castVote(activeSession.id, poll.id, oIdx)}
                                  className={`w-full text-left p-3 rounded-xl border transition-colors relative overflow-hidden ${
                                    isMine
                                      ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/40"
                                      : "border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400"
                                  } disabled:cursor-not-allowed`}
                                >
                                  <div className="relative z-10 flex items-center justify-between gap-3 text-xs sm:text-sm">
                                    <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                                      {isMine && (
                                        <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                                      )}
                                      <span>{opt}</span>
                                    </span>
                                    <span className="font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                                      {pct}% ({count})
                                    </span>
                                  </div>
                                  <div className="mt-2 h-1.5 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        isMine ? "bg-blue-700" : "bg-slate-400 dark:bg-slate-600"
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                            <strong className="text-slate-800 dark:text-slate-200">
                              {isEn ? "Pedagogical insight:" : "Методичний орієнтир:"}
                            </strong>{" "}
                            {poll.insightNote}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Student Reflection Submission & Feed */}
                <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 dark:border-slate-800 pb-3">
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <MessageSquareHeart className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>
                        {isEn
                          ? "Student Reflections & Muddiest Points"
                          : "Рефлексії студентів після лекції"}
                      </span>
                    </h4>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {activeSession.entries.length} {isEn ? "responses" : "відповідей"}
                    </span>
                  </div>

                  {/* Reflection Form */}
                  {activeSession.isOpen && activeSession.reflections.length > 0 && (
                    <form
                      onSubmit={handleSubmitReflection}
                      className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950 space-y-3 text-xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            {isEn ? "Reflection Prompt" : "Запитання для рефлексії"}
                          </label>
                          <select
                            value={selectedPromptId}
                            onChange={(e) => setSelectedPromptId(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-900 dark:text-white"
                          >
                            {activeSession.reflections.map((r) => (
                              <option key={r.id} value={r.id}>
                                {frameworkLabel(r.framework, isEn)}: {r.prompt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              {isEn ? "Your Name" : "Ім’я студента"}
                            </label>
                            <input
                              type="text"
                              value={reflectionAuthor}
                              onChange={(e) => setReflectionAuthor(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              {isEn ? "Confidence (1–5)" : "Впевненість (1–5)"}
                            </label>
                            <div className="flex items-center gap-1 pt-0.5">
                              {[1, 2, 3, 4, 5].map((lvl) => (
                                <button
                                  key={lvl}
                                  type="button"
                                  onClick={() => setReflectionConfidence(lvl)}
                                  className={`flex-1 py-1.5 rounded-lg font-mono font-bold tabular-nums border transition-colors ${
                                    reflectionConfidence === lvl
                                      ? "bg-blue-700 border-blue-700 text-white"
                                      : "bg-white dark:bg-slate-900 border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {lvl}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {activePromptObj && (
                        <div className="text-slate-700 dark:text-slate-300 font-medium">
                          {activePromptObj.prompt}
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={reflectionText}
                        onChange={(e) => setReflectionText(e.target.value)}
                        placeholder={
                          activePromptObj?.placeholder ||
                          (isEn ? "Share your key takeaway or question…" : "Поділіться головним висновком або питанням…")
                        }
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="academic-btn px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isEn ? "Submit Reflection" : "Надіслати рефлексію"}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Reflections Feed */}
                  {activeSession.entries.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      {isEn
                        ? "No student reflections submitted for this lecture yet."
                        : "Поки що немає відповідей рефлексії до цієї лекції. Додайте першу вище."}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeSession.entries.map((ent) => {
                        const pMeta = activeSession.reflections.find(
                          (r) => r.id === ent.promptId
                        );
                        return (
                          <div
                            key={ent.id}
                            className="p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/40 dark:bg-slate-950/60 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>
                                <strong className="text-slate-900 dark:text-white">
                                  {ent.studentName}
                                </strong>
                                {" · "}
                                {ent.groupCode}
                                {" · "}
                                {ent.createdAt}
                                {" · "}
                                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                                  {isEn ? "Confidence" : "Впевненість"} {ent.confidence}/5
                                </span>
                              </span>
                              {isTeacher && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSessions((prev) =>
                                      prev.map((s) =>
                                        s.id === activeSession.id
                                          ? {
                                              ...s,
                                              entries: s.entries.filter(
                                                (item) => item.id !== ent.id
                                              ),
                                            }
                                          : s
                                      )
                                    )
                                  }
                                  aria-label={isEn ? "Remove entry" : "Видалити запис"}
                                  className="text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            {pMeta && (
                              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                {frameworkLabel(pMeta.framework, isEn)}
                              </div>
                            )}
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                              {ent.text}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* AI Synthesis of Student Reflections & Votes */}
                <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        <span>
                          {isEn
                            ? "AI Synthesis of Class Reflections & Polls"
                            : "ШІ-узагальнення відповідей і рефлексій групи"}
                        </span>
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isEn
                          ? "Identifies comprehension gaps and next-lesson focus from votes and written reflections"
                          : "Визначає складні моменти лекції та пропонує кроки на наступну пару на основі реальних відповідей"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={synthesizing}
                      onClick={() => void handleSynthesizeReflections()}
                      className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                    >
                      {synthesizing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {synthesizing
                          ? isEn
                            ? "Analyzing…"
                            : "Аналізую…"
                          : isEn
                            ? "Analyze Responses with AI"
                            : "Проаналізувати відповіді з ШІ"}
                      </span>
                    </button>
                  </div>

                  {synthError && (
                    <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
                      {synthError}
                    </div>
                  )}

                  {activeSession.aiSynthesis && (
                    <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-slate-950 border border-blue-200 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-blue-800 dark:text-blue-300">
                          {isEn ? "Pedagogical Summary" : "Аналітичний висновок ШІ"}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(activeSession.aiSynthesis || "");
                            showToast(isEn ? "Copied" : "Висновок скопійовано", "success");
                          }}
                          className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-semibold"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{isEn ? "Copy" : "Копіювати"}</span>
                        </button>
                      </div>
                      <RichText text={activeSession.aiSynthesis} surface="light" />
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      {/* Printable PDF Summary */}
      {printMode && activeSession && (
        <div className="hidden print:block printable-area bg-white text-slate-900 p-6 space-y-4">
          <div className="text-center border-b border-slate-300 pb-3">
            <p className="text-xs font-bold uppercase text-slate-600">
              ВСП «Стрийський фаховий коледж ЛНУП»
            </p>
            <h2 className="text-lg font-bold mt-1">{activeSession.title}</h2>
            <p className="text-xs text-slate-700 mt-1">
              Дисципліна: <strong>{activeSession.discipline}</strong> · Група:{" "}
              <strong>{activeSession.groupCode}</strong> · Дата:{" "}
              <strong>{activeSession.createdAt}</strong>
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <h3 className="font-bold text-sm">Результати інтерактивних опитувань</h3>
            {activeSession.polls.map((p, idx) => {
              const total = p.votes.reduce((a, b) => a + b, 0);
              return (
                <div key={p.id} className="border border-slate-300 rounded-lg p-3 space-y-1">
                  <div className="font-bold">
                    {idx + 1}. {p.question} (усього голосів: {total})
                  </div>
                  {p.options.map((opt, oIdx) => {
                    const cnt = p.votes[oIdx] || 0;
                    const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
                    return (
                      <div key={oIdx}>
                        • {opt} — <strong>{cnt}</strong> ({pct}%)
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-bold text-sm">
              Рефлексії студентів ({activeSession.entries.length})
            </h3>
            {activeSession.entries.map((ent) => (
              <div key={ent.id} className="border border-slate-300 rounded-lg p-2.5">
                <div className="font-bold">
                  {ent.studentName} ({ent.groupCode}) · Впевненість: {ent.confidence}/5
                </div>
                <div>{ent.text}</div>
              </div>
            ))}
          </div>

          <div className="pt-4 flex justify-between text-xs text-slate-600">
            <span>Сформовано в освітньому просторі ЛНУП</span>
            <span>Викладач: ______________________ {getShortTeacherName(activeTeacher.name)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
