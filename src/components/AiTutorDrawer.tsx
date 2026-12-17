import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  ImagePlus,
  Maximize2,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { DISCIPLINES } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { TutorImageAttachment } from "../types";
import { compressImageFile } from "../utils/aiClient";
import { RichText } from "./RichText";

export function AiTutorDrawer() {
  const {
    state,
    tutorDrawerOpen,
    setTutorDrawerOpen,
    tutorSessions,
    activeTutorSessionId,
    tutorDraftPrompt,
    setTutorDraftPrompt,
    tutorCodeContext,
    setTutorCodeContext,
    tutorSending,
    sendTutorMessage,
    createNewTutorSession,
    setActiveTab,
    speakText,
    showToast,
  } = usePortal();

  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<TutorImageAttachment | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSession =
    tutorSessions.find((s) => s.id === activeTutorSessionId) || tutorSessions[0];

  useEffect(() => {
    if (tutorDraftPrompt) {
      setInput(tutorDraftPrompt);
    }
  }, [tutorDraftPrompt]);

  useEffect(() => {
    if (tutorDrawerOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [tutorDrawerOpen, activeSession?.messages.length, tutorSending]);

  if (!tutorDrawerOpen) return null;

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
      discipline: activeSession?.discipline,
      mode: activeSession?.mode,
      image: imgToSend,
    });
  };

  const isEn = state.lang === "en";

  const quickFollowUps =
    state.currentUser?.role === "teacher"
      ? isEn
        ? ["Simplify wording", "Add 100-pt rubric", "Generate 3 quiz questions"]
        : ["Спрости формулювання", "Додай критерії (100 б.)", "Створи 3 тестові питання"]
      : state.currentUser?.role === "parent"
        ? isEn
          ? ["How to support at home?", "What deadlines are next?"]
          : ["Як підтримати вдома?", "Які найближчі дедлайни?"]
        : isEn
          ? ["Explain simpler", "Show a code example", "Check my understanding"]
          : ["Поясни простіше", "Наведи приклад коду", "Перевір моє розуміння"];

  return (
    <div
      className="no-print backdrop-fade-in fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] flex justify-end"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setTutorDrawerOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Contextual AI Tutor" : "Контекстний ШІ-тьютор"}
    >
      <aside className="drawer-right-in w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isEn ? "Course AI Tutor" : "ШІ-тьютор курсу"}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {activeSession?.discipline ?? DISCIPLINES[0].title}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => createNewTutorSession({ discipline: activeSession?.discipline })}
              title={isEn ? "New conversation" : "Новий діалог"}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTutorDrawerOpen(false);
                setActiveTab("ai-assistant");
              }}
              title={isEn ? "Open full screen" : "Відкрити на весь екран"}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTutorDrawerOpen(false)}
              aria-label={isEn ? "Close tutor" : "Закрити тьютора"}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Context strip */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="truncate">
            {isEn ? "Context:" : "Контекст:"}{" "}
            <strong className="text-slate-900 dark:text-slate-200">
              {state.currentUser?.roleLabel || (isEn ? "Guest" : "Гість")}
            </strong>{" "}
            ·{" "}
            {activeSession?.mode === "teacher_method"
              ? isEn
                ? "Methodologist"
                : "Методист"
              : activeSession?.mode === "parent_guide"
                ? isEn
                  ? "Advisor"
                  : "Порадник"
                : isEn
                  ? "Mentor"
                  : "Наставник"}
          </span>
          {tutorCodeContext && (
            <button
              type="button"
              onClick={() => setTutorCodeContext("")}
              className="text-blue-700 dark:text-blue-400 font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              {isEn ? "Clear code snippet" : "Очистити фрагмент коду"}
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {isEn ? "Multi-turn AI Tutor is Ready" : "Мультидіалоговий ШІ-тьютор готовий до роботи"}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                {isEn
                  ? "Ask questions about course topics, Sandbox code, or quiz preparation."
                  : "Ставте запитання за темами дисциплін ЛНУП, кодом зі Sandbox або підготовкою до контрольних."}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {quickFollowUps.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSend(undefined, q)}
                    className="academic-btn px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeSession.messages.map((msg, msgIdx) => {
              const isError = msg.id.startsWith("tm_err_");
              const prevUserPrompt = isError
                ? [...activeSession.messages.slice(0, msgIdx)]
                    .reverse()
                    .find((m) => m.role === "user")?.text
                : undefined;
              return (
                <div
                  key={msg.id}
                  className={`subtab-fade-in flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                      msg.role === "user"
                        ? "bg-blue-700 text-white"
                        : isError
                          ? "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                          : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <div className="space-y-2">
                        {msg.attachmentPreview ? (
                          <img
                            src={msg.attachmentPreview}
                            alt={msg.attachmentName || "Доданий скріншот"}
                            className="max-h-44 rounded-lg border border-blue-500/40 object-contain bg-white/10"
                          />
                        ) : msg.attachmentName ? (
                          <div className="text-[11px] text-blue-100 font-mono">
                            [Зображення: {msg.attachmentName}]
                          </div>
                        ) : null}
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                      </div>
                    ) : isError ? (
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <div className="space-y-2">
                          <p className="leading-relaxed font-medium">{msg.text}</p>
                          {prevUserPrompt && (
                            <button
                              type="button"
                              disabled={tutorSending}
                              onClick={() => void handleSend(undefined, prevUserPrompt)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-semibold transition-colors disabled:opacity-50"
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
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400 tabular-nums">
                    <span>{msg.createdAt}</span>
                    {msg.role === "model" && !isError && (
                      <button
                        type="button"
                        onClick={() => speakText(msg.text)}
                        className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        <Volume2 className="w-3 h-3" />
                        {isEn ? "Read aloud" : "Озвучити"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {tutorSending && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 animate-pulse">
              {isEn ? "AI Tutor is preparing an explanation…" : "ШІ-тьютор формує пояснення з урахуванням курсу…"}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick follow-ups + Form */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          {activeSession && activeSession.messages.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickFollowUps.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={tutorSending}
                  onClick={() => void handleSend(undefined, chip)}
                  className="academic-btn px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {pendingImage && (
            <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={pendingImage.previewUrl}
                  alt={pendingImage.fileName || "Screenshot"}
                  className="w-10 h-10 rounded-lg object-cover border border-stone-300 dark:border-slate-600 shrink-0"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {pendingImage.fileName || (isEn ? "Error screenshot" : "Скріншот помилки")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label={isEn ? "Remove image" : "Прибрати зображення"}
                className="p-1 text-slate-500 hover:text-rose-600 shrink-0"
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
              title={isEn ? "Attach screenshot or task photo" : "Додати скріншот помилки або фото завдання"}
              aria-label={isEn ? "Attach image" : "Додати зображення"}
              className="h-10 w-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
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
                  void handleAttachFile(blob, "clipboard_screenshot.jpg");
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={
                isEn
                  ? "Ask a question or paste (Ctrl+V) a screenshot…"
                  : "Запитайте або вставте (Ctrl+V) скріншот помилки…"
              }
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 resize-none"
            />
            <button
              type="submit"
              disabled={tutorSending || (!input.trim() && !pendingImage)}
              aria-label={isEn ? "Send message" : "Надіслати повідомлення"}
              className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{isEn ? "Send" : "Надіслати"}</span>
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
