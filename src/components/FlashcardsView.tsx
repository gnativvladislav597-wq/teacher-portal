import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Lightbulb,
  List,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { parseGeneratedFlashcards, parseJsonResponse } from "../utils/aiClient";

export const FlashcardsView: React.FC = () => {
  const { state, updateState, showToast } = usePortal();
  const [viewMode, setViewMode] = useState<"card" | "deck">("card");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [showAiGen, setShowAiGen] = useState(false);
  const [aiTopicId, setAiTopicId] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiNotes, setAiNotes] = useState("");
  const [aiSubj, setAiSubj] = useState("WEB");
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);

  const [subjectFilter, setSubjectFilter] = useState("Усі");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);

  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");
  const [newHint, setNewHint] = useState("");
  const [newSubj, setNewSubj] = useState("WEB");

  const subjects = useMemo(() => {
    const set = new Set<string>();
    state.flashcards.forEach((c) => {
      if (c.subject) set.add(c.subject);
    });
    return ["Усі", ...Array.from(set)];
  }, [state.flashcards]);

  const cards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.flashcards.filter((c) => {
      const subjOk = subjectFilter === "Усі" || (c.subject || "Загальне") === subjectFilter;
      const masterOk = !onlyUnmastered || !state.flashcardsMasteredIds.includes(c.id);
      const queryOk =
        !q ||
        c.q.toLowerCase().includes(q) ||
        c.a.toLowerCase().includes(q) ||
        (c.hint || "").toLowerCase().includes(q);
      return subjOk && masterOk && queryOk;
    });
  }, [state.flashcards, state.flashcardsMasteredIds, subjectFilter, onlyUnmastered, searchQuery]);

  const safeIdx = cards.length > 0 ? index % cards.length : 0;
  const current = cards[safeIdx];
  const isMastered = current ? state.flashcardsMasteredIds.includes(current.id) : false;

  const totalCount = state.flashcards.length;
  const masteredTotal = state.flashcardsMasteredIds.filter((id) =>
    state.flashcards.some((c) => c.id === id)
  ).length;
  const remainingTotal = Math.max(0, totalCount - masteredTotal);
  const progressPct = totalCount > 0 ? Math.round((masteredTotal / totalCount) * 100) : 0;

  const next = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i + 1) % cards.length);
  };

  const prev = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i - 1 + cards.length) % cards.length);
  };

  const shuffle = () => {
    if (cards.length < 2) return;
    setFlipped(false);
    setIndex(Math.floor(Math.random() * cards.length));
    showToast("Картки перемішано", "info");
  };

  const toggleMasteredById = (cardId: number) => {
    updateState((prevState) => {
      const exists = prevState.flashcardsMasteredIds.includes(cardId);
      return {
        ...prevState,
        flashcardsMasteredIds: exists
          ? prevState.flashcardsMasteredIds.filter((id) => id !== cardId)
          : [...prevState.flashcardsMasteredIds, cardId],
      };
    });
  };

  const deleteCardById = (cardId: number) => {
    updateState((prevState) => ({
      ...prevState,
      flashcards: prevState.flashcards.filter((c) => c.id !== cardId),
      flashcardsMasteredIds: prevState.flashcardsMasteredIds.filter((id) => id !== cardId),
    }));
    showToast("Картку видалено з колоди", "info");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (viewMode !== "card") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        if (cards.length > 0) {
          setFlipped(false);
          setIndex((i) => (i + 1) % cards.length);
        }
      } else if (e.key === "ArrowLeft") {
        if (cards.length > 0) {
          setFlipped(false);
          setIndex((i) => (i - 1 + cards.length) % cards.length);
        }
      } else if (e.key === "Enter" && current) {
        e.preventDefault();
        toggleMasteredById(current.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length, viewMode, current?.id]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim() || !newA.trim()) return;
    const id = Date.now();
    updateState((prevState) => ({
      ...prevState,
      flashcards: [
        ...prevState.flashcards,
        {
          id,
          q: newQ.trim(),
          a: newA.trim(),
          subject: newSubj,
          ...(newHint.trim() ? { hint: newHint.trim() } : {}),
        },
      ],
    }));
    setNewQ("");
    setNewA("");
    setNewHint("");
    setShowAdd(false);
    setSubjectFilter("Усі");
    setOnlyUnmastered(false);
    setIndex(state.flashcards.length);
    setFlipped(false);
    showToast("Нову флеш-картку додано", "success");
  };

  const handleAiGenerateCards = async (e: React.FormEvent) => {
    e.preventDefault();
    const pickedTopic = state.topics.find((t) => t.id === aiTopicId);
    const topicText = aiTopic.trim() || pickedTopic?.title;
    if (!topicText) {
      showToast("Оберіть тему або введіть запит для ШІ", "error");
      return;
    }
    const notesBlock = aiNotes.trim()
      ? `\nОпорний конспект або фрагмент коду:\n${aiNotes.trim().slice(0, 2400)}`
      : pickedTopic?.desc
        ? `\nОпис теми: ${pickedTopic.desc}`
        : "";

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "flashcards_json",
          lang: state.lang,
          prompt: `Згенеруй рівно ${aiCount} якісних навчальних флеш-карток з предмету «${aiSubj}» на тему «${topicText}» для студентів коледжу. Кожна картка має містити термін/питання (q), точне визначення (a) і практичну підказку чи короткий приклад (hint).${notesBlock}`,
        }),
      });
      const data = await parseJsonResponse<{ text?: string; error?: string }>(
        res,
        "Помилка ШІ-генерації"
      );
      const valid = parseGeneratedFlashcards(String(data.text || ""));
      const baseId = Date.now();
      updateState((prevState) => ({
        ...prevState,
        flashcards: [
          ...prevState.flashcards,
          ...valid.map((c, idx) => ({
            id: baseId + idx,
            q: c.q,
            a: c.a,
            hint: c.hint,
            subject: aiSubj,
          })),
        ],
      }));
      setSubjectFilter(aiSubj);
      setOnlyUnmastered(false);
      setIndex(0);
      setFlipped(false);
      setAiTopic("");
      setAiNotes("");
      setAiTopicId("");
      setShowAiGen(false);
      showToast(`Додано флеш-карток: ${valid.length}`, "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Помилка ШІ-генерації", "error");
    } finally {
      setAiLoading(false);
    }
  };

  const resetMastery = () => {
    updateState((prevState) => ({ ...prevState, flashcardsMasteredIds: [] }));
    setOnlyUnmastered(false);
    setIndex(0);
    setFlipped(false);
    showToast("Прогрес вивчення карток скинуто", "info");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Editorial Header */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Інтерактивне інтервальне повторення
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            Тренажер термінів і флеш-карток
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Пробіл — перевернути картку · ← / → — гортати · Enter — позначити як засвоєне
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === "card"
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Картка 3D</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("deck")}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === "deck"
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Список колоди</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAiGen((v) => !v);
              setShowAdd(false);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-xs font-bold text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>ШІ-колода з теми</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowAdd((v) => !v);
              setShowAiGen(false);
            }}
            className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Додати картку</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Усього в колоді</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {totalCount}
          </div>
        </div>
        <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Засвоєно</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {masteredTotal}
          </div>
        </div>
        <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Залишилось повторити</div>
          <div className="font-mono text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
            {remainingTotal}
          </div>
        </div>
        <div className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Прогрес</span>
            <span className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {progressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* AI Flashcards Generator Drawer */}
      {showAiGen && (
        <form
          onSubmit={(e) => void handleAiGenerateCards(e)}
          className="accordion-fade-in rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-slate-900 p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <div className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>ШІ-генератор флеш-карток із тем курсу та конспектів</span>
            </div>
            <button
              type="button"
              onClick={() => setShowAiGen(false)}
              aria-label="Закрити генератор"
            >
              <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={aiSubj}
              onChange={(e) => setAiSubj(e.target.value)}
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-semibold"
            >
              <option value="WEB">WEB</option>
              <option value="БД">БД</option>
              <option value="Інформатика">Інформатика</option>
            </select>
            <select
              value={aiTopicId}
              onChange={(e) => {
                setAiTopicId(e.target.value);
                const found = state.topics.find((t) => t.id === e.target.value);
                if (found) setAiTopic(found.title);
              }}
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="">Обрати тему з плану…</option>
              {state.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Напр.: Нормалізація БД (1НФ–3НФ), CSS Grid…"
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <select
              value={aiCount}
              onChange={(e) => setAiCount(Number(e.target.value))}
              aria-label="Кількість карток"
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-bold tabular-nums"
            >
              <option value={5}>5 карток</option>
              <option value={8}>8 карток</option>
              <option value={12}>12 карток</option>
            </select>
          </div>

          <textarea
            rows={2}
            value={aiNotes}
            onChange={(e) => setAiNotes(e.target.value)}
            placeholder="Опціонально: вставте тези лекції або фрагмент коду, з якого потрібно створити картки…"
            className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAiGen(false)}
              className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={aiLoading}
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? "Генерую картки…" : `Згенерувати ${aiCount} карток`}</span>
            </button>
          </div>
        </form>
      )}

      {/* Manual Add Card Drawer */}
      {showAdd && (
        <form
          onSubmit={handleAddCard}
          className="accordion-fade-in rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">
              Нова флеш-картка
            </span>
            <button type="button" onClick={() => setShowAdd(false)} aria-label="Закрити">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newQ}
              onChange={(e) => setNewQ(e.target.value)}
              placeholder="Питання або термін"
              required
              className="sm:col-span-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <select
              value={newSubj}
              onChange={(e) => setNewSubj(e.target.value)}
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-sm font-semibold"
            >
              <option value="WEB">WEB</option>
              <option value="БД">БД</option>
              <option value="Інформатика">Інформатика</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={newA}
            onChange={(e) => setNewA(e.target.value)}
            placeholder="Правильна відповідь або визначення"
            required
            className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newHint}
            onChange={(e) => setNewHint(e.target.value)}
            placeholder="Приклад коду або підказка (опціонально)"
            className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-2 font-bold text-slate-600 dark:text-slate-400"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold"
            >
              Зберегти картку
            </button>
          </div>
        </form>
      )}

      {/* Search + Subject Filter + Actions Strip */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIndex(0);
              }}
              placeholder="Пошук терміна, визначення або прикладу…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyUnmastered}
                onChange={(e) => {
                  setOnlyUnmastered(e.target.checked);
                  setIndex(0);
                  setFlipped(false);
                }}
                className="accent-blue-600"
              />
              <span>Лише невивчені</span>
            </label>
            <button
              type="button"
              onClick={shuffle}
              className="academic-btn px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Перемішати</span>
            </button>
            {masteredTotal > 0 && (
              <button
                type="button"
                onClick={resetMastery}
                className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-rose-600 whitespace-nowrap"
                title="Скинути статус засвоєних карток"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Скинути прогрес</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 w-fit">
          {subjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setSubjectFilter(subj);
                setIndex(0);
                setFlipped(false);
              }}
              className={`academic-tab-btn px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                subjectFilter === subj
                  ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stage: 3D Card Mode or Full Deck List */}
      {cards.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 space-y-3">
          <p>
            {onlyUnmastered
              ? "Усі картки в цій категорії вже засвоєно. Вимкніть фільтр «Лише невивчені», щоб повторити матеріал."
              : "Карток за заданим запитом не знайдено."}
          </p>
          <button
            type="button"
            onClick={() => {
              setOnlyUnmastered(false);
              setSearchQuery("");
              setSubjectFilter("Усі");
            }}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            Показати всі картки
          </button>
        </div>
      ) : viewMode === "card" && current ? (
        <div key="stage-card" className="subtab-fade-in max-w-3xl mx-auto space-y-5">
          {/* 3D Flip Card */}
          <div className="perspective-1000">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full text-left block focus:outline-none group"
              aria-label="Перевернути флеш-картку"
            >
              <div
                className={`relative w-full min-h-[290px] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] transform-style-3d ${
                  flipped ? "rotate-y-180" : ""
                }`}
              >
                {/* Front */}
                <div className="absolute inset-0 backface-hidden rounded-2xl border border-stone-200 dark:border-slate-800 group-hover:border-blue-600/35 dark:group-hover:border-amber-400/35 bg-white dark:bg-slate-900 p-8 flex flex-col justify-between shadow-sm group-hover:shadow-md transition-[border-color,box-shadow] duration-200">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums">
                      Картка {safeIdx + 1} з {cards.length} · {current.subject || "Загальне"}
                    </span>
                    <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                      <RotateCw className="w-3.5 h-3.5" />
                      Перевернути
                    </span>
                  </div>

                  <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white text-center my-auto px-4 leading-snug">
                    {current.q}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className={isMastered ? "text-emerald-700 dark:text-emerald-400 font-semibold" : ""}>
                      {isMastered ? "Позначено як засвоєне" : "Потребує повторення"}
                    </span>
                    <span className="font-mono text-[11px]">Пробіл</span>
                  </div>
                </div>

                {/* Back */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-blue-600/40 bg-stone-50 dark:bg-slate-800 p-8 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-800 dark:text-blue-300">
                    <span>Відповідь · {current.subject || "Загальне"}</span>
                    <span>Натисніть, щоб повернутись</span>
                  </div>

                  <div className="my-auto px-2 space-y-3 text-center">
                    <div className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white leading-relaxed">
                      {current.a}
                    </div>
                    {current.hint && (
                      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-700 dark:text-slate-300 max-w-full">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="truncate">{current.hint}</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-center text-slate-500 dark:text-slate-400">
                    Натисніть Enter або кнопку нижче, щоб зафіксувати результат
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={prev}
              className="academic-btn px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Попередня
            </button>

            <button
              type="button"
              onClick={() => toggleMasteredById(current.id)}
              className={`academic-btn px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 ${
                isMastered
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              }`}
            >
              <Check className="w-4 h-4" />
              {isMastered ? "Засвоєно" : "Позначити як засвоєну"}
            </button>

            <button
              type="button"
              onClick={next}
              className="academic-btn px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              Наступна
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Deck List View */
        <div
          key={`${viewMode}-${subjectFilter}-${onlyUnmastered}`}
          className="subtab-fade-in stagger-grid grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {cards.map((card, idx) => {
            const mastered = state.flashcardsMasteredIds.includes(card.id);
            return (
              <article
                key={card.id}
                className="editorial-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      #{idx + 1} · {card.subject || "Загальне"}
                    </span>
                    <span
                      className={
                        mastered
                          ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                          : "text-amber-700 dark:text-amber-400 font-semibold"
                      }
                    >
                      {mastered ? "Засвоєно" : "На повторенні"}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                    {card.q}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.a}
                  </p>
                  {card.hint && (
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
                      Підказка: {card.hint}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      setFlipped(false);
                      setViewMode("card");
                    }}
                    className="font-bold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Відкрити в 3D-режимі →
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMasteredById(card.id)}
                      className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors ${
                        mastered
                          ? "bg-emerald-600 border-emerald-600 text-white"
                          : "border-stone-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-600"
                      }`}
                    >
                      {mastered ? "Засвоєно" : "Засвоїти"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCardById(card.id)}
                      aria-label="Видалити картку"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
