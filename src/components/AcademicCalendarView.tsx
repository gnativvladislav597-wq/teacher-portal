import React, { useMemo, useState } from "react";
import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { DISCIPLINES, getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { CalendarEventType, TabId } from "../types";

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getOffsetIsoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayDdMm(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export interface UnifiedCalendarItem {
  id: string;
  source: "event" | "topic" | "test";
  rawEventId?: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  type: CalendarEventType;
  group: string;
  subject?: string;
  location?: string;
  description?: string;
  targetTab?: TabId;
}

const MONTH_NAMES = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

export const EVENT_TYPE_META: Record<
  CalendarEventType,
  { label: string; dot: string; badge: string; border: string }
> = {
  deadline: {
    label: "Дедлайн",
    dot: "bg-amber-500",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    border: "border-amber-200 dark:border-amber-800/60",
  },
  test: {
    label: "Онлайн-тест",
    dot: "bg-blue-600",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    border: "border-blue-200 dark:border-blue-800/60",
  },
  consultation: {
    label: "Консультація",
    dot: "bg-emerald-600",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    border: "border-emerald-200 dark:border-emerald-800/60",
  },
  exam: {
    label: "МКР / Залік",
    dot: "bg-rose-600",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-800/60",
  },
  event: {
    label: "Подія коледжу",
    dot: "bg-violet-600",
    badge: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
    border: "border-violet-200 dark:border-violet-800/60",
  },
};

function toIsoDate(year: number, monthZero: number, day: number): string {
  return `${year}-${String(monthZero + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function useUnifiedCalendarItems(): UnifiedCalendarItem[] {
  const { state } = usePortal();

  return useMemo(() => {
    const items: UnifiedCalendarItem[] = [];

    (state.calendarEvents ?? []).forEach((ev) => {
      items.push({
        id: ev.id,
        source: "event",
        rawEventId: ev.id,
        title: ev.title,
        date: ev.date.slice(0, 10),
        time: ev.time,
        type: ev.type,
        group: ev.group || "Усі",
        subject: ev.subject,
        location: ev.location,
        description: ev.description,
      });
    });

    state.topics.forEach((t) => {
      if (!t.deadline) return;
      const d = t.deadline.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      const journal = state.journals.find((j) => j.id === t.journalId);
      const groupCode = journal
        ? state.groups.find((g) => g.key === journal.group)?.code ?? journal.group
        : "Усі";
      items.push({
        id: `cal-top-${t.id}`,
        source: "topic",
        title: t.title,
        date: d,
        time: "23:59",
        type: t.type === "exam" ? "exam" : "deadline",
        group: groupCode,
        subject: t.subject || "Дисципліна",
        description: t.desc,
        targetTab: "materials",
      });
    });

    state.assignments.forEach((a) => {
      const d = a.deadline.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      const test = state.tests.find((x) => x.id === a.testId);
      const groupCode =
        state.groups.find((g) => g.key === a.targetVal)?.code ?? a.targetVal ?? "Усі";
      items.push({
        id: `cal-test-${a.id}`,
        source: "test",
        title: test ? test.title : `Онлайн-тест (${groupCode})`,
        date: d,
        time: a.deadline.slice(11, 16) || "23:59",
        type: "test",
        group: groupCode,
        subject: test?.discipline || "Тестування",
        description: `Ліміт: ${test?.duration ?? 15} хв · Здали: ${a.doneCount}`,
        targetTab: state.currentUser?.role === "teacher" ? "tests" : "student-tests",
      });
    });

    return items.sort((a, b) => {
      const dc = a.date.localeCompare(b.date);
      if (dc !== 0) return dc;
      return (a.time || "").localeCompare(b.time || "");
    });
  }, [
    state.calendarEvents,
    state.topics,
    state.assignments,
    state.tests,
    state.journals,
    state.groups,
    state.currentUser?.role,
  ]);
}

export function AcademicCalendarView() {
  const {
    state,
    addCalendarEvent,
    deleteCalendarEvent,
    setConsultModalOpen,
    setActiveTab,
    showToast,
  } = usePortal();

  const isTeacher = state.currentUser?.role === "teacher";
  const allItems = useUnifiedCalendarItems();

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [todayY, todayM] = todayIso.split("-").map(Number);
  const [viewYear, setViewYear] = useState(todayY || 2026);
  const [viewMonth, setViewMonth] = useState((todayM || 12) - 1);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [typeFilter, setTypeFilter] = useState<"all" | CalendarEventType>("all");
  const [groupFilter, setGroupFilter] = useState<string>("Усі");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Event Modal (Teacher)
  const [addOpen, setAddOpen] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState(todayIso);
  const [evTime, setEvTime] = useState("14:30");
  const [evType, setEvType] = useState<CalendarEventType>("consultation");
  const [evGroup, setEvGroup] = useState("Усі");
  const [evSubject, setEvSubject] = useState(DISCIPLINES[0].title);
  const [evLocation, setEvLocation] = useState("Каб. 58");
  const [evDesc, setEvDesc] = useState("");

  const groupChoices = useMemo(
    () => ["Усі", ...state.groups.map((g) => g.code)],
    [state.groups]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      const typeOk = typeFilter === "all" || item.type === typeFilter;
      const groupOk =
        groupFilter === "Усі" || item.group === "Усі" || item.group === groupFilter;
      const qOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        (item.subject ?? "").toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q);
      return typeOk && groupOk && qOk;
    });
  }, [allItems, typeFilter, groupFilter, searchQuery]);

  const itemsByDate = useMemo(() => {
    const map: Record<string, UnifiedCalendarItem[]> = {};
    filteredItems.forEach((item) => {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    });
    return map;
  }, [filteredItems]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = viewMonth === 0 ? 11 : viewMonth - 1;
      const y = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ iso: toIsoDate(y, m, d), day: d, inMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), day: d, inMonth: true });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      const m = viewMonth === 11 ? 0 : viewMonth + 1;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ iso: toIsoDate(y, m, d), day: d, inMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectedDayItems = itemsByDate[selectedDate] ?? [];
  const upcomingItems = useMemo(
    () => filteredItems.filter((item) => item.date >= todayIso).slice(0, 8),
    [filteredItems, todayIso]
  );

  const exportIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//LNUP Stryi College//Academic Portal//UK",
    ];
    filteredItems.forEach((item) => {
      const dt = item.date.replace(/-/g, "");
      const hhmm = (item.time || "09:00").replace(":", "");
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${item.id}@stryi-college.edu.ua`);
      lines.push(`DTSTART:${dt}T${hhmm}00`);
      lines.push(`SUMMARY:${item.title.replace(/[\r\n,;]/g, " ")}`);
      if (item.location) lines.push(`LOCATION:${item.location.replace(/[\r\n,;]/g, " ")}`);
      if (item.description) lines.push(`DESCRIPTION:${item.description.replace(/[\r\n,;]/g, " ")}`);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `academic_calendar_${viewYear}_${String(viewMonth + 1).padStart(2, "0")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Календар експортовано у формат .ICS", "success");
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDate) return;
    addCalendarEvent({
      title: evTitle.trim(),
      date: evDate,
      time: evTime.trim() || undefined,
      type: evType,
      group: evGroup,
      subject: evSubject,
      location: evLocation.trim() || "Каб. 58",
      description: evDesc.trim() || undefined,
      author: state.currentUser?.name || getShortTeacherName(resolveActiveTeacherProfile(state).name),
    });
    setSelectedDate(evDate);
    setAddOpen(false);
    setEvTitle("");
    setEvDesc("");
  };

  const openAddForSelected = () => {
    setEvDate(selectedDate);
    setAddOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>Календар академічних подій, дедлайнів та консультацій</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Єдиний графік лабораторних дедлайнів, онлайн-тестів, модульних контролів і консультацій у Кабінеті №58
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={exportIcs}
            className="academic-btn px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Експорт .ICS</span>
          </button>

          <button
            type="button"
            onClick={() => setConsultModalOpen(true)}
            className="academic-btn px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold flex items-center gap-1.5"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>Записатися на консультацію</span>
          </button>

          {isTeacher && (
            <button
              type="button"
              onClick={openAddForSelected}
              className="academic-btn px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Додати подію</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            className={`academic-tab-btn px-3 py-1.5 rounded-lg font-bold ${
              typeFilter === "all"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            Усі ({allItems.length})
          </button>
          {(Object.keys(EVENT_TYPE_META) as CalendarEventType[]).map((tKey) => {
            const meta = EVENT_TYPE_META[tKey];
            const count = allItems.filter((x) => x.type === tKey).length;
            return (
              <button
                key={tKey}
                type="button"
                onClick={() => setTypeFilter(tKey)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 ${
                  typeFilter === tKey
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                <span>
                  {meta.label} ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук події чи теми…"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-44 sm:w-52"
            />
          </div>
          <label className="flex items-center gap-2 font-bold text-slate-600 dark:text-slate-300">
            <span>Група:</span>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
            >
              {groupChoices.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Main Calendar Grid + Selected Day Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          {/* Month Switcher */}
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Попередній місяць"
                className="academic-btn p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const [y, m] = todayIso.split("-").map(Number);
                  setViewYear(y || 2026);
                  setViewMonth((m || 12) - 1);
                  setSelectedDate(todayIso);
                }}
                className="academic-btn px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Сьогодні
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Наступний місяць"
                className="academic-btn p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div key={`${viewYear}-${viewMonth}`} className="subtab-fade-in grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              const dayEvents = itemsByDate[cell.iso] ?? [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`academic-tab-btn min-h-[78px] sm:min-h-[90px] p-1.5 rounded-xl border text-left flex flex-col justify-between ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600"
                      : cell.inMonth
                        ? "border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-white dark:bg-slate-900"
                        : "border-slate-100 dark:border-slate-800/40 bg-slate-50/60 dark:bg-slate-950/40 opacity-50"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tabular-nums w-6 h-6 rounded-md flex items-center justify-center ${
                        isToday
                          ? "bg-amber-400 text-slate-950"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {cell.day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 w-full overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate flex items-center gap-1 ${
                          EVENT_TYPE_META[ev.type].badge
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            EVENT_TYPE_META[ev.type].dot
                          }`}
                        />
                        <span className="truncate">{ev.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 px-1">
                        +{dayEvents.length - 2} ще
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Події обраного дня
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {selectedDate}
              </h3>
            </div>
            {isTeacher && (
              <button
                type="button"
                onClick={openAddForSelected}
                className="academic-btn px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Додати</span>
              </button>
            )}
          </div>

          <div key={selectedDate} className="subtab-fade-in">
          {selectedDayItems.length === 0 ? (
            <div className="py-8 text-center space-y-3 text-xs text-slate-500">
              <p>На {selectedDate} подій або дедлайнів не заплановано.</p>
              <button
                type="button"
                onClick={() => setConsultModalOpen(true)}
                className="academic-btn px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-400 hover:text-slate-950 font-bold text-slate-700 dark:text-slate-200"
              >
                Записатися на консультацію
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayItems.map((item) => {
                const meta = EVENT_TYPE_META[item.type];
                return (
                  <div
                    key={item.id}
                    className={`academic-card p-3.5 rounded-xl border ${meta.border} bg-slate-50/70 dark:bg-slate-950/50 space-y-2 text-xs`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-500">
                          {item.group}
                        </span>
                        {isTeacher && item.source === "event" && item.rawEventId && (
                          <button
                            type="button"
                            onClick={() => deleteCalendarEvent(item.rawEventId!)}
                            aria-label="Видалити подію"
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </div>

                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.time && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {item.time}
                        </span>
                      )}
                      {item.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {item.location}
                        </span>
                      )}
                      {item.subject && <span>{item.subject}</span>}
                    </div>

                    {item.description && (
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.targetTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.targetTab!)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>Перейти до розділу</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Upcoming Timeline Strip */}
      <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Найближчі події та дедлайни
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">Показано: {upcomingItems.length}</span>
        </div>

        {upcomingItems.length === 0 ? (
          <p className="text-xs text-slate-500">Найближчих подій за вибраним фільтром немає.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {upcomingItems.map((item) => {
              const meta = EVENT_TYPE_META[item.type];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedDate(item.date);
                    const [yy, mm] = item.date.split("-").map(Number);
                    if (yy && mm) {
                      setViewYear(yy);
                      setViewMonth(mm - 1);
                    }
                  }}
                  className="academic-card text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${meta.badge}`}>
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {item.date}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white line-clamp-2">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.group} {item.time ? `· ${item.time}` : ""}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Teacher Add Event Modal */}
      {addOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setAddOpen(false)}
        >
          <form
            onSubmit={handleAddSubmit}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-base text-blue-700 dark:text-blue-400">
                Додати академічну подію
              </h3>
              <button type="button" onClick={() => setAddOpen(false)} aria-label="Закрити">
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700 dark:hover:text-white" />
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Назва події або дедлайну
              </label>
              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Напр.: Захист лабораторної №2"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дата
                </label>
                <input
                  type="date"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Час
                </label>
                <input
                  type="time"
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Тип події
                </label>
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as CalendarEventType)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  {(Object.keys(EVENT_TYPE_META) as CalendarEventType[]).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_TYPE_META[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Група
                </label>
                <select
                  value={evGroup}
                  onChange={(e) => setEvGroup(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  {groupChoices.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Дисципліна
                </label>
                <select
                  value={evSubject}
                  onChange={(e) => setEvSubject(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d.id} value={d.title}>
                      {d.title}
                    </option>
                  ))}
                  <option value="Спеціальність 121 ПЗ">Спеціальність 121 ПЗ</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Місце / Формат
                </label>
                <input
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  placeholder="Каб. 58 / Google Meet"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Опис (необов’язково)
              </label>
              <textarea
                rows={2}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Короткі вказівки для студентів…"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-bold"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Зберегти подію
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface DashboardCalendarWidgetProps {
  title?: string;
  defaultGroupCode?: string;
  showConsultButton?: boolean;
}

export function DashboardCalendarWidget({
  title = "Календар подій, дедлайнів та консультацій",
  defaultGroupCode = "Усі",
  showConsultButton = true,
}: DashboardCalendarWidgetProps) {
  const { setActiveTab, setConsultModalOpen } = usePortal();
  const allItems = useUnifiedCalendarItems();

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [todayY, todayM] = todayIso.split("-").map(Number);
  const [viewYear, setViewYear] = useState(todayY || 2026);
  const [viewMonth, setViewMonth] = useState((todayM || 12) - 1);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [scopeGroup, setScopeGroup] = useState<string>(defaultGroupCode);

  const scopedItems = useMemo(() => {
    if (scopeGroup === "Усі") return allItems;
    return allItems.filter((item) => item.group === "Усі" || item.group === scopeGroup);
  }, [allItems, scopeGroup]);

  const itemsByDate = useMemo(() => {
    const map: Record<string, UnifiedCalendarItem[]> = {};
    scopedItems.forEach((item) => {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    });
    return map;
  }, [scopedItems]);

  const miniCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const dayItems = itemsByDate[selectedDate] ?? [];
  const upcomingItems = useMemo(
    () => scopedItems.filter((item) => item.date >= todayIso).slice(0, 4),
    [scopedItems, todayIso]
  );

  return (
    <div className="academic-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Натисніть дату в міні-календарі для перегляду подій, тестів і консультацій
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {defaultGroupCode !== "Усі" && (
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setScopeGroup(defaultGroupCode)}
                className={`academic-tab-btn px-2.5 py-1 rounded-md font-bold ${
                  scopeGroup === defaultGroupCode
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                {defaultGroupCode}
              </button>
              <button
                type="button"
                onClick={() => setScopeGroup("Усі")}
                className={`academic-tab-btn px-2.5 py-1 rounded-md font-bold ${
                  scopeGroup === "Усі"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Усі групи
              </button>
            </div>
          )}

          {showConsultButton && (
            <button
              type="button"
              onClick={() => setConsultModalOpen(true)}
              className="academic-btn px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold flex items-center gap-1.5"
            >
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Консультація</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className="academic-btn px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1"
          >
            <span>Відкрити календар →</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Mini Month Grid */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Попередній місяць"
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const [y, m] = todayIso.split("-").map(Number);
                  setViewYear(y || 2026);
                  setViewMonth((m || 12) - 1);
                  setSelectedDate(todayIso);
                }}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                Сьогодні
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Наступний місяць"
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-0.5">
                {wd}
              </div>
            ))}
          </div>

          <div key={`${viewYear}-${viewMonth}`} className="subtab-fade-in grid grid-cols-7 gap-1">
            {miniCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-8" />;
              const events = itemsByDate[cell.iso] ?? [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`academic-tab-btn h-9 rounded-lg flex flex-col items-center justify-center text-xs font-bold tabular-nums border ${
                    isSelected
                      ? "bg-blue-600 text-white border-blue-600"
                      : isToday
                        ? "bg-amber-400 text-slate-950 border-amber-400"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/70 dark:border-slate-800 hover:border-blue-400"
                  }`}
                >
                  <span>{cell.day}</span>
                  {events.length > 0 && (
                    <span className="flex items-center gap-0.5 mt-0.5">
                      {events.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`w-1 h-1 rounded-full ${
                            isSelected ? "bg-white" : EVENT_TYPE_META[ev.type].dot
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day + Upcoming Events */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900 dark:text-white">
                Події на{" "}
                <span className="text-blue-600 dark:text-blue-400 tabular-nums">{selectedDate}</span>
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {dayItems.length > 0 ? `Знайдено: ${dayItems.length}` : "Немає подій"}
              </span>
            </div>

            <div key={selectedDate} className="subtab-fade-in">
            {dayItems.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
                На цю дату подій не заплановано. Оберіть дату з кольоровою позначкою або перегляньте найближчі події нижче.
              </p>
            ) : (
              <div className="space-y-2">
                {dayItems.map((item) => {
                  const meta = EVENT_TYPE_META[item.type];
                  return (
                    <div
                      key={item.id}
                      className={`academic-row p-2.5 rounded-lg border ${meta.border} bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-3 text-xs`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap gap-2">
                          <span>{item.group}</span>
                          {item.time && <span className="tabular-nums">· {item.time}</span>}
                          {item.location && <span>· {item.location}</span>}
                        </div>
                      </div>

                      {item.targetTab && (
                        <button
                          type="button"
                          onClick={() => setActiveTab(item.targetTab!)}
                          className="academic-btn shrink-0 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-[11px] text-blue-600 dark:text-blue-400 hover:border-blue-500"
                        >
                          Відкрити
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Найближчі дедлайни та консультації
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {upcomingItems.map((item) => {
                const meta = EVENT_TYPE_META[item.type];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedDate(item.date);
                      const [yy, mm] = item.date.split("-").map(Number);
                      if (yy && mm) {
                        setViewYear(yy);
                        setViewMonth(mm - 1);
                      }
                    }}
                    className={`academic-card text-left p-2.5 rounded-xl border text-xs space-y-1 ${
                      selectedDate === item.date
                        ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/30"
                        : "border-slate-200 dark:border-slate-800 hover:border-blue-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {item.date}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.group} {item.time ? `· ${item.time}` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
