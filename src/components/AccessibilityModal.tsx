import React, { useMemo, useRef } from "react";
import {
  Accessibility,
  Download,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import type { ColorBlindMode, ColorTheme, VisualMode } from "../types";

export function AccessibilityModal() {
  const {
    state,
    updateState,
    a11yModalOpen,
    setA11yModalOpen,
    a11yModalTab: tab,
    setA11yModalTab: setTab,
    showToast,
    speakText,
    stopSpeech,
    testVoiceSample,
    availableVoices,
    activeVoiceLabel,
    isSpeaking,
    ttsLoading,
    isListening,
    toggleVoiceListening,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = usePortal();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEn = state.lang === "en";

  const { ukVoices, otherVoices } = useMemo(() => {
    const uk = availableVoices.filter((v) => v.lang.toLowerCase().startsWith("uk"));
    const other = availableVoices.filter((v) => !v.lang.toLowerCase().startsWith("uk"));
    return { ukVoices: uk, otherVoices: other };
  }, [availableVoices]);

  if (!a11yModalOpen) return null;

  const setTheme = (colorTheme: ColorTheme) =>
    updateState((prev) => ({ ...prev, colorTheme }));
  const setVisual = (visualMode: VisualMode) =>
    updateState((prev) => ({ ...prev, visualMode }));
  const setCb = (colorBlindMode: ColorBlindMode) =>
    updateState((prev) => ({ ...prev, colorBlindMode }));
  const setScale = (fontScale: "100" | "125" | "150") =>
    updateState((prev) => ({ ...prev, fontScale }));

  const resetA11y = () => {
    updateState((prev) => ({
      ...prev,
      colorTheme: "default",
      visualMode: "normal",
      colorBlindMode: "none",
      fontScale: "100",
      dyslexiaFont: false,
      reducedMotion: false,
      bigCursor: false,
      readingRuler: false,
      readingSpotlight: false,
      ttsRate: 1,
      ttsPitch: 1,
      ttsPauseMs: 280,
      ttsVoiceUri: "auto",
    }));
    showToast(isEn ? "Accessibility & theme settings reset" : "Параметри доступності та теми скинуто", "info");
  };

  const resetVoiceSettings = () => {
    updateState((prev) => ({
      ...prev,
      ttsRate: 1,
      ttsPitch: 1,
      ttsPauseMs: 280,
      ttsVoiceUri: "auto",
    }));
    showToast(isEn ? "Voice parameters reset to natural defaults" : "Параметри голосу скинуто до природних значень", "info");
  };

  const ttsRate = state.ttsRate || 1;
  const ttsPitch = state.ttsPitch ?? 1;
  const ttsPauseMs = state.ttsPauseMs ?? 280;
  const ttsVoiceUri = state.ttsVoiceUri || "auto";

  return (
    <div
      className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setA11yModalOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-dialog-title"
    >
      <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Accessibility className="w-5 h-5 text-amber-400" />
            <h3 id="a11y-dialog-title" className="font-display font-bold text-base">
              {isEn
                ? "Themes, Accessibility (WCAG AAA) & Data"
                : "Налаштування теми, доступності (WCAG AAA) та даних"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setA11yModalOpen(false)}
            aria-label={isEn ? "Close" : "Закрити"}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 dark:border-slate-800 px-4 gap-2 text-xs font-bold overflow-x-auto">
          {[
            { id: "themes", label: isEn ? "Themes & Contrast" : "Теми та контраст" },
            { id: "reading", label: isEn ? "Reading & Motor" : "Читання і моторика" },
            { id: "speech", label: isEn ? "Narrator & Voice" : "Диктор і голос" },
            { id: "data", label: isEn ? "Language & Backup" : "Мова та бекап" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`academic-tab-btn py-3 px-2.5 border-b-2 whitespace-nowrap ${
                tab === item.id
                  ? "border-blue-600 text-blue-600 dark:border-amber-400 dark:text-amber-400"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto text-xs custom-scrollbar">
          <div key={tab} className="subtab-fade-in space-y-5">
          {tab === "themes" && (
            <>
              <div>
                <div className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {isEn ? "Color Theme" : "Кольорова тема оформлення"}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ["default", isEn ? "Classic Light" : "Світла класика"],
                      ["dark", isEn ? "Night Dark" : "Темна нічна"],
                      ["emerald", isEn ? "LNUP Emerald" : "Смарагдова ЛНУП"],
                      ["sepia", isEn ? "Soft Sepia" : "Сепія (м’яка)"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id)}
                      className={`academic-btn py-2.5 px-3 rounded-xl border font-semibold text-left ${
                        state.colorTheme === id
                          ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300 shadow-xs"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {isEn ? "High Contrast Modes" : "Режими високої контрастності"}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ["normal", isEn ? "Standard" : "Стандартний"],
                      ["ultra-contrast", isEn ? "Black & Yellow (AAA)" : "Чорно-жовтий (AAA)"],
                      ["light-contrast", isEn ? "White & Black" : "Біло-чорний"],
                      ["yellow-contrast", isEn ? "Yellow & Black" : "Жовто-чорний"],
                      ["monochrome", isEn ? "Monochrome" : "Монохром"],
                      ["invert", isEn ? "Invert Colors" : "Інверсія кольорів"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setVisual(id)}
                      className={`py-2 px-3 rounded-xl border font-semibold text-left ${
                        state.visualMode === id
                          ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {isEn ? "Color Vision Filters" : "Корекція сприйняття кольорів"}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ["none", isEn ? "No filter" : "Без фільтра"],
                      ["protanopia", isEn ? "Protanopia" : "Протанопія"],
                      ["deuteranopia", isEn ? "Deuteranopia" : "Дейтеранопія"],
                      ["tritanopia", isEn ? "Tritanopia" : "Тританопія"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCb(id)}
                      className={`py-2 px-3 rounded-xl border font-semibold ${
                        state.colorBlindMode === id
                          ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "reading" && (
            <>
              <div>
                <div className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {isEn ? "Interface & Text Scale" : "Масштаб інтерфейсу та тексту"}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["100", "125", "150"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScale(s)}
                      className={`py-2 rounded-xl border font-bold tabular-nums ${
                        state.fontScale === s
                          ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {s}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: "readingRuler" as const, label: isEn ? "Reading Ruler (Alt+R)" : "Лінійка читання (Alt+R)" },
                  { key: "readingSpotlight" as const, label: isEn ? "Line Spotlight Focus" : "Світловий фокус рядка" },
                  { key: "bigCursor" as const, label: isEn ? "Large Contrast Cursor" : "Збільшений контрастний курсор" },
                  { key: "dyslexiaFont" as const, label: isEn ? "Dyslexia-Friendly Font" : "Шрифт для дислексії" },
                  { key: "reducedMotion" as const, label: isEn ? "Reduce Motion" : "Вимкнути анімації руху" },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <span className="font-semibold">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={state[opt.key]}
                      onChange={(e) =>
                        updateState((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                  </label>
                ))}
              </div>
            </>
          )}

          {tab === "speech" && (
            <div className="space-y-4">
              {/* Natural Voice Selection */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                    <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-amber-400" />
                    <span>
                      {isEn
                        ? "Voice Engine (Web Speech & Neural Fallback)"
                        : "Вибір голосу (Web Speech API та Neural TTS)"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={resetVoiceSettings}
                    className="text-[11px] font-semibold text-slate-500 hover:text-blue-700 dark:hover:text-amber-400"
                  >
                    {isEn ? "Reset voice" : "Скинути голос"}
                  </button>
                </div>

                <div>
                  <label htmlFor="tts-voice-select" className="sr-only">
                    {isEn ? "Select narrator voice" : "Оберіть голос диктора"}
                  </label>
                  <select
                    id="tts-voice-select"
                    value={ttsVoiceUri}
                    onChange={(e) =>
                      updateState((prev) => ({ ...prev, ttsVoiceUri: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="auto">
                      {isEn
                        ? "Auto — Best natural Ukrainian / English voice"
                        : "Автоматично — найкращий природний голос (Web Speech / ШІ)"}
                    </option>
                    <option value="gemini-ai">
                      {isEn
                        ? "Cloud Natural AI Voice (Neural TTS)"
                        : "Хмарний природний ШІ-голос (Neural TTS)"}
                    </option>
                    {ukVoices.length > 0 && (
                      <optgroup label={isEn ? "Ukrainian Voices (uk-UA)" : "Українські голоси (uk-UA)"}>
                        {ukVoices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang} · {v.qualityLabel})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {otherVoices.length > 0 && (
                      <optgroup label={isEn ? "Other Browser Voices" : "Інші голоси браузера"}>
                        {otherVoices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang} · {v.qualityLabel})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ukVoices.length > 0
                    ? isEn
                      ? `Detected Ukrainian Web Speech voices: ${ukVoices.length}. Natural prosody applies rising pitch on questions and smooth breathing pauses.`
                      : `У браузері виявлено українських голосів: ${ukVoices.length}. Просодія автоматично підсилює питальну інтонацію та додає паузи між фразами.`
                    : isEn
                      ? "No local Ukrainian Web Speech voice detected in this browser — Cloud Natural AI Voice engages automatically so pronunciation stays clear."
                      : "У поточному браузері не знайдено локального українського голосу — автоматично залучається хмарний природний голос без спотворення вимови."}
                  {activeVoiceLabel && (
                    <span className="block mt-1 font-semibold text-slate-700 dark:text-slate-300">
                      {isEn ? "Last active voice:" : "Активний голос:"} {activeVoiceLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Rate, Intonation (Pitch) & Clause Pauses */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                {/* Speed */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="tts-rate-range" className="font-bold">
                      {isEn ? "Reading Speed" : "Швидкість мовлення"}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-amber-400">
                      {ttsRate.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="tts-rate-range"
                    type="range"
                    min={0.75}
                    max={1.6}
                    step={0.05}
                    value={ttsRate}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        ttsRate: parseFloat(e.target.value) || 1,
                      }))
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      [0.85, isEn ? "Calm · 0.85x" : "Спокійна · 0.85x"],
                      [1, isEn ? "Normal · 1.00x" : "Природна · 1.00x"],
                      [1.25, isEn ? "Brisk · 1.25x" : "Жвава · 1.25x"],
                      [1.5, isEn ? "Fast · 1.50x" : "Швидка · 1.50x"],
                    ].map(([val, label]) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => updateState((prev) => ({ ...prev, ttsRate: Number(val) }))}
                        className={`px-2 py-1 rounded-lg border font-semibold tabular-nums transition-colors ${
                          Math.abs(ttsRate - Number(val)) < 0.03
                            ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Intonation (Pitch) */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <label htmlFor="tts-pitch-range" className="font-bold">
                      {isEn ? "Intonation & Pitch" : "Інтонація та висота тону"}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-amber-400">
                      {ttsPitch.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="tts-pitch-range"
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.02}
                    value={ttsPitch}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        ttsPitch: parseFloat(e.target.value) || 1,
                      }))
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      [0.9, isEn ? "Warm · 0.90" : "М’яка · 0.90"],
                      [1, isEn ? "Balanced · 1.00" : "Природна · 1.00"],
                      [1.12, isEn ? "Expressive · 1.12" : "Виразна · 1.12"],
                    ].map(([val, label]) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => updateState((prev) => ({ ...prev, ttsPitch: Number(val) }))}
                        className={`px-2 py-1 rounded-lg border font-semibold tabular-nums transition-colors ${
                          Math.abs(ttsPitch - Number(val)) < 0.02
                            ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inter-sentence / clause pauses */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <label htmlFor="tts-pause-range" className="font-bold">
                      {isEn ? "Pauses Between Sentences" : "Паузи між реченнями і фразами"}
                    </label>
                    <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-amber-400">
                      {ttsPauseMs} {isEn ? "ms" : "мс"}
                    </span>
                  </div>
                  <input
                    id="tts-pause-range"
                    type="range"
                    min={80}
                    max={700}
                    step={20}
                    value={ttsPauseMs}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        ttsPauseMs: parseInt(e.target.value, 10) || 280,
                      }))
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      [120, isEn ? "Short · 120 ms" : "Короткі · 120 мс"],
                      [280, isEn ? "Natural · 280 ms" : "Природні · 280 мс"],
                      [520, isEn ? "Clear · 520 ms" : "Чіткі · 520 мс"],
                    ].map(([val, label]) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => updateState((prev) => ({ ...prev, ttsPauseMs: Number(val) }))}
                        className={`px-2 py-1 rounded-lg border font-semibold tabular-nums transition-colors ${
                          Math.abs(ttsPauseMs - Number(val)) <= 15
                            ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-300"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview & Section Reading Controls */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={testVoiceSample}
                    className="py-2.5 px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 hover:border-blue-600 dark:hover:border-amber-400 font-bold flex items-center justify-center gap-1.5 text-slate-800 dark:text-slate-200"
                  >
                    {ttsLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-blue-600 dark:text-amber-400" />
                    )}
                    <span>{isEn ? "Test Voice Sample" : "Прослухати приклад"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const main = document.getElementById("main-content");
                      if (main) speakText(main.innerText);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-2"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{isEn ? "Read Current Section Aloud" : "Озвучити поточний розділ"}</span>
                  </button>

                  {(isSpeaking || ttsLoading) && (
                    <button
                      type="button"
                      onClick={stopSpeech}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5"
                    >
                      <VolumeX className="w-4 h-4" />
                      <span>{isEn ? "Stop" : "Стоп"}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold">
                    {isEn ? "Voice Navigation (Microphone)" : "Голосове керування (мікрофон)"}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {isEn
                      ? "Say: “journal”, “materials”, “schedule”, “search”, “read”, or “stop”"
                      : "Скажіть: «журнал», «матеріали», «розклад», «пошук», «прочитай»"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleVoiceListening}
                  className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 shrink-0 ${
                    isListening
                      ? "bg-rose-600 text-white"
                      : "bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950"
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>
                    {isListening
                      ? isEn
                        ? "Disable"
                        : "Вимкнути"
                      : isEn
                        ? "Enable"
                        : "Увімкнути"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {tab === "data" && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-bold">{isEn ? "Portal Language" : "Мова інтерфейсу"}</div>
                    <div className="text-slate-500">
                      {isEn ? "Full website translation UA / EN" : "Повний переклад сайту UA / EN"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({ ...prev, lang: prev.lang === "ua" ? "en" : "ua" }))
                  }
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 font-bold"
                >
                  {state.lang === "ua" ? "Українська (UA)" : "English (EN)"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={exportBackupJson}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span>{isEn ? "Export JSON Backup" : "Експорт резервної копії JSON"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>{isEn ? "Import JSON Backup" : "Імпорт JSON копії"}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) importBackupJson(file);
                    e.target.value = "";
                  }}
                />
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span className="text-slate-500">
                  {isEn ? "Reset all local portal changes" : "Скинути всі локальні зміни порталу"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetAllData();
                    setA11yModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold"
                >
                  {isEn ? "Reset Data" : "Скинути дані"}
                </button>
              </div>
            </div>
          )}
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={resetA11y}
            className="text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? "Reset appearance" : "Скинути оформлення"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              showToast(isEn ? "Settings applied" : "Налаштування застосовано", "success");
              setA11yModalOpen(false);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
          >
            {isEn ? "Done" : "Готово"}
          </button>
        </div>
      </div>
    </div>
  );
}
