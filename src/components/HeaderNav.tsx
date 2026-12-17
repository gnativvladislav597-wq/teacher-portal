import React, { useEffect, useRef, useState } from "react";
import {
  Accessibility,
  Bell,
  Cloud,
  Globe,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { resolveActiveTeacherProfile } from "../data/initialData";
import { localizeRoleLabel, localizeTabTitle } from "../i18n/translations";
import type { NotificationItem, TabId, UserRole } from "../types";

interface HeaderNavProps {
  onOpenMobileNav: () => void;
}

export function HeaderNav({ onOpenMobileNav }: HeaderNavProps) {
  const {
    state,
    logout,
    setActiveTab,
    setAuthModalOpen,
    setA11yModalOpen,
    setCmdPaletteOpen,
    updateState,
    firebaseUid,
    cloudBusy,
    syncCloudNow,
  } = usePortal();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const isEn = state.lang === "en";
  const role: UserRole = state.currentUser?.role ?? "guest";
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const activeTitle = localizeTabTitle(state.activeTab, role, state.lang);
  const activeTeacherPhoto =
    role === "teacher"
      ? state.currentUser?.photoUrl || resolveActiveTeacherProfile(state).photoUrl
      : state.currentUser?.photoUrl;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const markAllRead = () => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resolveNotificationTab = (n: NotificationItem): TabId => {
    const combined = `${n.title} ${n.text}`.toLowerCase();
    if (combined.includes("консультац") || combined.includes("дедлайн") || combined.includes("календар") || combined.includes("поді")) {
      return "calendar";
    }
    if (combined.includes("тест")) {
      return role === "teacher" ? "tests" : "student-tests";
    }
    if (combined.includes("робот") || combined.includes("sandbox") || combined.includes("рев")) {
      return "homework";
    }
    return "materials";
  };

  const handleNotificationClick = (n: NotificationItem) => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === n.id ? { ...item, read: true } : item
      ),
    }));
    setActiveTab(resolveNotificationTab(n));
    setNotifOpen(false);
  };

  const dismissNotification = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((item) => item.id !== id),
    }));
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md text-slate-900 dark:text-white border-b border-stone-200 dark:border-slate-800 no-print">
      <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        {/* Zone 1: Mobile Menu Trigger & Editorial Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label={isEn ? "Open navigation" : "Відкрити навігацію"}
            className="lg:hidden p-2 rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 whitespace-nowrap">
            <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
              {isEn ? "LNUP Academic Space" : "Освітній простір ЛНУП"}
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span
              key={state.activeTab}
              className="subtab-fade-in font-display font-bold text-slate-900 dark:text-white truncate text-base sm:text-lg"
            >
              {activeTitle}
            </span>
          </div>
        </div>

        {/* Zone 2 & 3: Global Search, Language Switcher & Account Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCmdPaletteOpen(true)}
            className="academic-btn hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0"
            title={isEn ? "Quick search (Ctrl+K)" : "Швидкий пошук (Ctrl+K)"}
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>{isEn ? "Search…" : "Пошук…"}</span>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 rounded">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setCmdPaletteOpen(true)}
            aria-label={isEn ? "Search" : "Пошук"}
            className="md:hidden p-2 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Direct 1-Click Full-Site Language Toggle (UA / EN) */}
          <div
            data-no-i18n="true"
            role="group"
            aria-label={isEn ? "Site language" : "Мова сайту"}
            className="inline-flex items-center rounded-lg bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-0.5 text-[11px] font-bold shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1 hidden sm:block shrink-0" />
            {(["ua", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => updateState((prev) => ({ ...prev, lang: code }))}
                aria-pressed={state.lang === code}
                title={code === "ua" ? "Українська мова" : "English language"}
                className={`academic-tab-btn px-2 py-1 rounded-md uppercase whitespace-nowrap ${
                  state.lang === code
                    ? "bg-blue-700 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          {firebaseUid && (
            <button
              type="button"
              onClick={() => void syncCloudNow()}
              disabled={cloudBusy}
              title={isEn ? "Sync with Firebase" : "Синхронізувати з Firebase"}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0"
            >
              {cloudBusy ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span>{isEn ? "Cloud" : "Хмара"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              updateState((prev) => ({
                ...prev,
                colorTheme: prev.colorTheme === "dark" ? "default" : "dark",
              }))
            }
            title={
              state.colorTheme === "dark"
                ? isEn
                  ? "Switch to light theme"
                  : "Увімкнути світлу тему"
                : isEn
                  ? "Switch to dark theme"
                  : "Увімкнути темну тему"
            }
            aria-label={
              state.colorTheme === "dark"
                ? isEn
                  ? "Switch to light theme"
                  : "Увімкнути світлу тему"
                : isEn
                  ? "Switch to dark theme"
                  : "Увімкнути темну тему"
            }
            className="academic-btn p-2 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 text-slate-700 dark:text-amber-300 shrink-0"
          >
            {state.colorTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setA11yModalOpen(true)}
            className="academic-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
            title={isEn ? "Accessibility WCAG 2.1 AAA & Themes (Alt+A)" : "Доступність WCAG 2.1 AAA та теми (Alt+A)"}
          >
            <Accessibility className="w-4 h-4 text-blue-700 dark:text-amber-300" />
            <span className="hidden xl:inline">{isEn ? "Accessibility" : "Доступність"}</span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={isEn ? "Notifications" : "Сповіщення"}
              className="academic-btn relative p-2 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 hover:border-blue-600 text-slate-700 dark:text-slate-200"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="modal-fade-in absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-stone-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-200 dark:border-slate-800">
                  <span className="text-xs font-bold">
                    {isEn ? `Notifications (${state.notifications.length})` : `Сповіщення (${state.notifications.length})`}
                  </span>
                  {state.notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {isEn ? "Mark all read" : "Позначити прочитаними"}
                    </button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2 custom-scrollbar">
                  {state.notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      {isEn ? "No notifications" : "Немає сповіщень"}
                    </p>
                  ) : (
                    state.notifications.map((n) => (
                      <div
                        key={n.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleNotificationClick(n)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleNotificationClick(n);
                          }
                        }}
                        className={`academic-row p-2.5 rounded-lg border text-xs cursor-pointer hover:border-blue-600 hover:bg-stone-50/70 dark:hover:bg-slate-800/60 ${
                          n.read
                            ? "border-stone-200 dark:border-slate-800 opacity-75"
                            : "border-blue-200 bg-blue-50/60 dark:border-amber-500/40 dark:bg-amber-950/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span className="truncate">{n.title}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-slate-500 tabular-nums">{n.date}</span>
                            <button
                              type="button"
                              onClick={(e) => dismissNotification(e, n.id)}
                              aria-label={isEn ? "Dismiss notification" : "Видалити сповіщення"}
                              className="p-0.5 text-slate-400 hover:text-rose-600"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                          {n.text}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Account */}
          {state.currentUser ? (
            <div className="flex items-center gap-2 pl-2 border-l border-stone-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-2 text-left"
                title={isEn ? "Manage account or Google Sign-In" : "Керувати акаунтом або увійти через Google"}
              >
                <div className="w-8 h-8 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden border border-stone-200 dark:border-slate-700">
                  {activeTeacherPhoto ? (
                    <img
                      src={activeTeacherPhoto}
                      alt={state.currentUser.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    state.currentUser.avatar
                  )}
                </div>
                <div className="hidden xl:block text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white max-w-[130px] truncate">
                    {state.currentUser.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {localizeRoleLabel(state.currentUser.role, state.lang, state.currentUser.roleLabel)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={logout}
                title={isEn ? "Sign out" : "Вийти з акаунта"}
                aria-label={isEn ? "Sign out" : "Вийти з акаунта"}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-stone-100 dark:hover:bg-slate-900 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="academic-btn px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs whitespace-nowrap shrink-0"
            >
              {isEn ? "Sign in" : "Увійти"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
