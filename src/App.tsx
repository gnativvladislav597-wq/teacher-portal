/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from "react";
import {
  Accessibility,
  AlertCircle,
  Bot,
  CheckCircle2,
  Info,
  Loader2,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PortalProvider, usePortal } from "./context/PortalContext";
import { getShortTeacherName, resolveActiveTeacherProfile } from "./data/initialData";
import { localizeDiscipline, localizeRoleLabel, useSiteAutoTranslate } from "./i18n/translations";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { HeaderNav } from "./components/HeaderNav";
import { SidebarNav } from "./components/SidebarNav";
import { CommandPaletteModal } from "./components/CommandPaletteModal";
import { AccessibilityModal } from "./components/AccessibilityModal";
import { AuthModals } from "./components/AuthModals";
import { AiTutorDrawer } from "./components/AiTutorDrawer";
import { TeacherDashboardView } from "./components/TeacherDashboardView";
import { JournalView } from "./components/JournalView";
import { AttendanceView } from "./components/AttendanceView";
import { HomeworkReviewView } from "./components/HomeworkReviewView";
import { MaterialsView } from "./components/MaterialsView";
import { SandboxView } from "./components/SandboxView";
import { TestsView } from "./components/TestsView";
import { AiAssistantView } from "./components/AiAssistantView";
import { StudentGradesView } from "./components/StudentGradesView";
import { TimetableView } from "./components/TimetableView";
import { FlashcardsView } from "./components/FlashcardsView";
import { CapstoneView } from "./components/CapstoneView";
import { ReportsView } from "./components/ReportsView";
import { CertificatesView } from "./components/CertificatesView";
import { PlansView } from "./components/PlansView";
import { ParentPortalView } from "./components/ParentPortalView";
import { TeacherProfileView } from "./components/TeacherProfileView";
import { AcademicCalendarView } from "./components/AcademicCalendarView";
import { WebLabsView } from "./components/WebLabsView";
import { LecturePollStudioView } from "./components/LecturePollStudioView";

function PortalShell() {
  const {
    state,
    updateState,
    toasts,
    setA11yModalOpen,
    setA11yModalTab,
    setAuthModalOpen,
    setTutorDrawerOpen,
    speakText,
    stopSpeech,
    togglePauseSpeech,
    activeVoiceLabel,
    isSpeaking,
    ttsLoading,
    ttsPaused,
    firebaseUid,
  } = usePortal();

  const [mousePos, setMousePos] = useState({ x: 400, y: 260 });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeTeacher = resolveActiveTeacherProfile(state);
  const isEn = state.lang === "en";

  useSiteAutoTranslate(state.lang, state.activeTab);

  useEffect(() => {
    if (!state.readingRuler && !state.readingSpotlight) return;
    const onMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      document.documentElement.style.setProperty("--mouse-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [state.readingRuler, state.readingSpotlight]);

  const renderActiveView = () => {
    switch (state.activeTab) {
      case "dashboard":
        return <TeacherDashboardView />;
      case "journal":
        return <JournalView />;
      case "attendance":
        return <AttendanceView />;
      case "homework":
        return <HomeworkReviewView />;
      case "materials":
        return <MaterialsView />;
      case "sandbox":
        return <SandboxView />;
      case "web-labs":
        return <WebLabsView />;
      case "tests":
        return <TestsView mode="teacher" />;
      case "student-tests":
        return <TestsView mode="student" />;
      case "ai-assistant":
        return <AiAssistantView />;
      case "lecture-polls":
        return <LecturePollStudioView />;
      case "my-grades":
        return <StudentGradesView />;
      case "timetable":
        return <TimetableView />;
      case "calendar":
        return <AcademicCalendarView />;
      case "flashcards":
        return <FlashcardsView />;
      case "capstone":
        return <CapstoneView />;
      case "reports":
        return <ReportsView />;
      case "certificates":
        return <CertificatesView />;
      case "plans":
        return <PlansView />;
      case "parent-portal":
        return <ParentPortalView />;
      case "teacher-profile":
        return <TeacherProfileView />;
      default:
        return <MaterialsView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col print-shell-reset print-shell-main">
      {/* SVG Colorblindness Filter Definitions (WCAG 2.1) */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="protanopia-matrix">
            <feColorMatrix
              type="matrix"
              values="0.567,0.433,0,0,0 0.558,0.442,0,0,0 0,0.242,0.758,0,0 0,0,0,1,0"
            />
          </filter>
          <filter id="deuteranopia-matrix">
            <feColorMatrix
              type="matrix"
              values="0.625,0.375,0,0,0 0.7,0.3,0,0,0 0,0.3,0.7,0,0 0,0,0,1,0"
            />
          </filter>
          <filter id="tritanopia-matrix">
            <feColorMatrix
              type="matrix"
              values="0.95,0.05,0,0,0 0,0.433,0.567,0,0 0,0.475,0.525,0,0 0,0,0,1,0"
            />
          </filter>
        </defs>
      </svg>

      {/* Reading Accessibility Overlays */}
      {state.readingRuler && (
        <div
          className="reading-ruler no-print"
          style={{ top: `${Math.max(0, mousePos.y - 20)}px` }}
          aria-hidden="true"
        />
      )}
      {state.readingSpotlight && <div className="reading-spotlight no-print" aria-hidden="true" />}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-700 focus:text-white focus:font-bold"
      >
        {isEn ? "Skip to main content" : "Перейти до основного вмісту"}
      </a>

      <div className="min-h-screen flex">
        <SidebarNav
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col min-h-screen">
          <HeaderNav onOpenMobileNav={() => setMobileNavOpen(true)} />

          {/* Quiet Session Context Strip */}
          <div className="no-print border-b border-stone-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                {state.currentUser ? (
                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {localizeRoleLabel(state.currentUser.role, state.lang, state.currentUser.roleLabel)}
                    </strong>
                    {" · "}
                    {state.currentUser.name}
                    {" · "}
                    <span className={firebaseUid ? "text-emerald-700 dark:text-emerald-400 font-semibold" : "text-slate-500"}>
                      {firebaseUid
                        ? isEn
                          ? "Synced with Firebase"
                          : "Синхронізовано з Firebase"
                        : isEn
                          ? "Local session"
                          : "Локальна сесія"}
                    </span>
                  </span>
                ) : (
                  <span>
                    {isEn ? "Guest view" : "Гостьовий перегляд"}
                    {" · "}
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {isEn ? "Sign in with Google or demo account" : "Увійти через Google або демо-кабінет"}
                    </button>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {state.activeTab !== "ai-assistant" && (
                  <button
                    type="button"
                    onClick={() => setTutorDrawerOpen(true)}
                    className="academic-btn inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>{isEn ? "Ask AI Tutor" : "Запитати ШІ-тьютора"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking || ttsLoading) stopSpeech();
                    else {
                      const main = document.getElementById("main-content");
                      if (main) speakText(main.innerText);
                    }
                  }}
                  className="academic-btn inline-flex items-center gap-1.5 font-semibold hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap"
                >
                  {ttsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 dark:text-blue-400" />
                  ) : isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {ttsLoading
                      ? isEn
                        ? "Preparing voice…"
                        : "Підготовка голосу…"
                      : isSpeaking
                        ? isEn
                          ? "Stop Reading"
                          : "Зупинити озвучення"
                        : isEn
                          ? "Read Page Aloud"
                          : "Озвучити сторінку"}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <div key={state.activeTab} className="view-fade-in">
              {renderActiveView()}
            </div>
          </main>

          {/* Institutional Footer */}
          <footer className="no-print border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div>
                © {new Date().getFullYear()} {isEn ? "Digital Academic Space" : "Цифровий освітній простір"} ·{" "}
                {localizeDiscipline(activeTeacher.location, state.lang)}
              </div>
              <div className="flex items-center gap-4">
                <span>
                  {isEn ? "Lecturer:" : "Викладач:"} {getShortTeacherName(activeTeacher.name)}
                </span>
                <button
                  type="button"
                  onClick={() => setA11yModalOpen(true)}
                  className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {isEn ? "Accessibility (Alt+A)" : "Доступність (Alt+A)"}
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Floating Natural Read-Aloud Control Bar */}
      {(isSpeaking || ttsLoading) && (
        <div
          role="region"
          aria-label={isEn ? "Voice playback controls" : "Керування озвученням"}
          className="no-print modal-fade-in fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-stone-300 dark:border-slate-700 rounded-xl shadow-xl px-4 py-2.5 flex flex-wrap items-center gap-3 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            {ttsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-amber-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-blue-700 dark:text-amber-400" />
            )}
            <span>
              {ttsLoading
                ? isEn
                  ? "Synthesizing clear voice…"
                  : "Підготовка чіткого голосу…"
                : ttsPaused
                  ? isEn
                    ? "Paused"
                    : "На паузі"
                  : isEn
                    ? "Reading aloud"
                    : "Озвучення сторінки"}
            </span>
            <span className="font-mono text-[10px] font-bold text-slate-500 uppercase">
              {state.lang === "en" ? "EN" : "UK"}
            </span>
            {activeVoiceLabel && (
              <span
                className="hidden sm:inline text-[11px] font-normal text-slate-500 dark:text-slate-400 max-w-[180px] truncate"
                title={activeVoiceLabel}
              >
                · {activeVoiceLabel}
              </span>
            )}
          </div>

          <div className="h-4 w-px bg-stone-200 dark:bg-slate-700" />

          <div className="flex items-center gap-1" title={isEn ? "Playback speed" : "Швидкість мовлення"}>
            {[0.85, 1, 1.25, 1.5].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, ttsRate: r }))}
                className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums transition-colors ${
                  Math.abs((state.ttsRate || 1) - r) < 0.05
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800"
                }`}
              >
                {r}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setA11yModalTab("speech");
                setA11yModalOpen(true);
              }}
              title={isEn ? "Voice, intonation & pause settings" : "Голос, інтонація та паузи"}
              aria-label={isEn ? "Voice, intonation & pause settings" : "Налаштування голосу, інтонації та пауз"}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            {!ttsLoading && (
              <button
                type="button"
                onClick={togglePauseSpeech}
                title={ttsPaused ? (isEn ? "Resume" : "Продовжити") : isEn ? "Pause" : "Пауза"}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-600"
              >
                {ttsPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{ttsPaused ? (isEn ? "Resume" : "Далі") : isEn ? "Pause" : "Пауза"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={stopSpeech}
              title={isEn ? "Stop" : "Зупинити"}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{isEn ? "Stop" : "Стоп"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating WCAG 2.1 AAA Trigger */}
      <button
        type="button"
        onClick={() => setA11yModalOpen(true)}
        title={isEn ? "Accessibility WCAG 2.1 AAA & Themes (Alt+A)" : "Доступність WCAG 2.1 AAA та теми (Alt+A)"}
        aria-label={isEn ? "Open accessibility panel" : "Відкрити панель доступності"}
        className="no-print fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-lg flex items-center justify-center transition-all duration-150 hover:scale-105 active:scale-95"
      >
        <Accessibility className="w-6 h-6" />
      </button>

      {/* Toast Stack */}
      <div className="no-print fixed bottom-5 left-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`toast-enter pointer-events-auto rounded-xl border px-4 py-3 shadow-lg text-xs font-bold flex items-center gap-2.5 ${
              t.type === "success"
                ? "bg-emerald-950/95 border-emerald-700 text-emerald-100"
                : t.type === "error"
                  ? "bg-rose-950/95 border-rose-700 text-rose-100"
                  : "bg-slate-900/95 border-slate-700 text-slate-100"
            }`}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : t.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-blue-400 shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      {/* Global Modals & Contextual AI Tutor Drawer */}
      <AuthModals />
      <AccessibilityModal />
      <CommandPaletteModal />
      <AiTutorDrawer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalProvider>
        <PortalShell />
      </PortalProvider>
    </ErrorBoundary>
  );
}
