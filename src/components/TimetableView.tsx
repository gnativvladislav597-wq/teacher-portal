import React, { useMemo, useState } from "react";
import { Calendar, CalendarPlus, Clock, Download, ExternalLink, MapPin, Plus, Trash2, X } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { localizeDiscipline, localizeGroupLabel } from "../i18n/translations";
import { buildTimetableIcs, downloadIcsContent } from "../utils/icalExport";
import type { TimetableItem } from "../types";

const DAY_LABELS_EN: Record<string, string> = {
  Понеділок: "Monday",
  Вівторок: "Tuesday",
  Середа: "Wednesday",
  Четвер: "Thursday",
  "П’ятниця": "Friday",
  "П'ятниця": "Friday",
};

export const TimetableView: React.FC = () => {
  const { state, updateState, setActiveTab, showToast } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const isEn = state.lang === "en";

  const [groupFilter, setGroupFilter] = useState("Усі");
  const [showAdd, setShowAdd] = useState(false);
  const [dayInput, setDayInput] = useState("Середа");
  const [numInput, setNumInput] = useState(2);
  const [timeInput, setTimeInput] = useState("10:15 – 11:35");
  const [subjectInput, setSubjectInput] = useState("Вебтехнології та вебдизайн");
  const [groupInput, setGroupInput] = useState(state.groups[0]?.code || "К-31");
  const [roomInput, setRoomInput] = useState("Кабінет №58");
  const [linkInput, setLinkInput] = useState("https://meet.google.com/new");

  // iCal (.ics) Export Modal State
  const [icsModalOpen, setIcsModalOpen] = useState(false);
  const [icsScope, setIcsScope] = useState<"filtered" | "all">("filtered");
  const [icsRepeatWeeks, setIcsRepeatWeeks] = useState<1 | 4 | 16>(16);
  const [icsReminderMin, setIcsReminderMin] = useState<0 | 10 | 15 | 30>(15);
  const [icsIncludeDeadlines, setIcsIncludeDeadlines] = useState(true);

  const groups = useMemo(() => {
    const set = new Set<string>();
    state.timetable.forEach((t) => set.add(t.group));
    return ["Усі", ...Array.from(set)];
  }, [state.timetable]);

  const filteredTimetable = useMemo(() => {
    if (groupFilter === "Усі") return state.timetable;
    return state.timetable.filter((t) => t.group === groupFilter);
  }, [state.timetable, groupFilter]);

  const liveCount = useMemo(
    () => filteredTimetable.filter((t) => t.status === "live").length,
    [filteredTimetable]
  );

  const cycleClassStatus = (id: string) => {
    const order: TimetableItem["status"][] = ["next", "live", "completed"];
    updateState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
        return { ...item, status: nextStatus };
      }),
    }));
    showToast(isEn ? "Class status updated" : "Статус заняття оновлено", "info");
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectInput.trim() || !timeInput.trim()) return;
    const newItem: TimetableItem = {
      id: `tt-${Date.now()}`,
      day: dayInput.trim() || "Понеділок",
      num: Number(numInput) || 1,
      time: timeInput.trim(),
      subject: subjectInput.trim(),
      group: groupInput.trim() || "К-31",
      room: roomInput.trim() || "Кабінет №58",
      teacher: state.currentUser?.name || getShortTeacherName(resolveActiveTeacherProfile(state).name),
      status: "next",
      link: linkInput.trim() || "https://meet.google.com/new",
    };
    updateState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, newItem],
    }));
    setShowAdd(false);
    showToast(isEn ? "Class added to schedule" : "Пару додано до розкладу", "success");
  };

  const removeClass = (id: string) => {
    updateState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((item) => item.id !== id),
    }));
    showToast(isEn ? "Class removed from schedule" : "Пару видалено з розкладу", "info");
  };

  const deadlines = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      due: string;
      kind: string;
      subject: string;
      tab: "materials" | "student-tests";
    }> = [];
    state.topics.forEach((t) => {
      if (t.deadline) {
        items.push({
          id: `t-${t.id}`,
          title: t.title,
          due: t.deadline,
          kind:
            t.type === "exam"
              ? isEn
                ? "Exam"
                : "Контрольна"
              : t.type === "lab"
                ? isEn
                  ? "Lab"
                  : "Лабораторна"
                : isEn
                  ? "Task"
                  : "Завдання",
          subject: localizeDiscipline(t.subject || "Дисципліна", state.lang),
          tab: "materials",
        });
      }
    });
    state.assignments.forEach((a) => {
      const test = state.tests.find((x) => x.id === a.testId);
      items.push({
        id: `a-${a.id}`,
        title: test
          ? `${test.title} (${localizeGroupLabel(a.targetVal, state.lang)})`
          : `${isEn ? "Quiz" : "Тест"} (${localizeGroupLabel(a.targetVal, state.lang)})`,
        due: a.deadline,
        kind: isEn ? "Online Quiz" : "Онлайн-тест",
        subject: localizeDiscipline(test?.discipline || (isEn ? "Assessment" : "Тестування"), state.lang),
        tab: "student-tests",
      });
    });
    return items.sort((a, b) => a.due.localeCompare(b.due));
  }, [state.topics, state.assignments, state.tests, state.lang, isEn]);

  const openIcsModal = () => {
    setIcsScope("filtered");
    setIcsModalOpen(true);
  };

  const handleExportScheduleIcs = () => {
    const targetItems = icsScope === "all" ? state.timetable : filteredTimetable;
    if (targetItems.length === 0 && !(icsIncludeDeadlines && deadlines.length > 0)) {
      showToast(
        isEn ? "No classes or deadlines to export" : "Немає занять чи дедлайнів для експорту",
        "error"
      );
      return;
    }
    const scopeLabel =
      icsScope === "all" ? (isEn ? "all" : "all-groups") : groupFilter.replace(/[^a-zA-Z0-9а-яА-ЯіІїЇєЄ_-]/g, "");
    const calendarName =
      icsScope === "all" || groupFilter === "Усі"
        ? isEn
          ? "Class Schedule — LNUP Stryi College"
          : "Розклад занять — Стрийський коледж ЛНУП"
        : isEn
          ? `Class Schedule (${localizeGroupLabel(groupFilter, "en")})`
          : `Розклад занять (${groupFilter})`;

    const ics = buildTimetableIcs({
      items: targetItems,
      deadlines,
      includeDeadlines: icsIncludeDeadlines,
      repeatWeeks: icsRepeatWeeks,
      reminderMinutes: icsReminderMin,
      lang: state.lang,
      calendarName,
    });
    const todayStamp = new Date().toISOString().slice(0, 10);
    downloadIcsContent(ics, `rozklad_${scopeLabel || "schedule"}_${todayStamp}.ics`);
    setIcsModalOpen(false);
    showToast(
      isEn
        ? "Schedule exported to .ICS for Google & Apple Calendar"
        : "Розклад експортовано у .ICS для Google та Apple Calendar",
      "success"
    );
  };

  const handleExportSingleClassIcs = (item: TimetableItem) => {
    const subject = localizeDiscipline(item.subject, state.lang);
    const ics = buildTimetableIcs({
      items: [item],
      repeatWeeks: 16,
      reminderMinutes: 15,
      lang: state.lang,
      calendarName: `${subject} (${localizeGroupLabel(item.group, state.lang)})`,
    });
    downloadIcsContent(ics, `class_${item.group}_${item.id}.ics`);
    showToast(
      isEn
        ? "Class exported to .ICS for Google & Apple Calendar"
        : "Пару експортовано у .ICS для Google / Apple Calendar",
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5 tracking-tight">
            <Calendar className="w-6 h-6 text-blue-700 dark:text-blue-400" />
            {isEn ? "Class Schedule & Deadlines" : "Розклад занять і календар дедлайнів"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEn
              ? "Current week classes in Lab #58 and active assignment submission deadlines."
              : "Поточний тиждень занять у Кабінеті №58 та актуальні терміни здачі робіт."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`academic-tab-btn px-3 py-1.5 rounded-lg ${
                  groupFilter === g
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {localizeGroupLabel(g, state.lang)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={openIcsModal}
            className="academic-btn px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isEn ? "Export .ICS" : "Експорт .ICS"}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className="academic-btn px-4 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50"
          >
            {isEn ? "Events Calendar →" : "Календар подій →"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("teacher-profile")}
            className="academic-btn px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
          >
            {isEn ? "Lecturer Contacts" : "Контакти викладача"}
          </button>
          {isTeacher && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="academic-btn px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              {showAdd ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>
                {showAdd
                  ? isEn
                    ? "Close Form"
                    : "Закрити форму"
                  : isEn
                    ? "Add Class"
                    : "Додати пару"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 4-KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Weekly Classes" : "Занять у розкладі"}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
            {filteredTimetable.length}
          </div>
        </div>
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Live Right Now" : "Зараз тривають"}
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {liveCount}
          </div>
        </div>
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Active Deadlines" : "Активних дедлайнів"}
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {deadlines.length}
          </div>
        </div>
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Group Filter" : "Обрана група"}
          </div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 mt-1">
            {localizeGroupLabel(groupFilter, state.lang)}
          </div>
        </div>
      </div>

      {isTeacher && showAdd && (
        <form
          onSubmit={handleAddClass}
          className="accordion-fade-in academic-panel rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs"
        >
          <div className="font-bold text-sm text-slate-900 dark:text-white">
            {isEn ? "New Class Session" : "Нова пара у розкладі"}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Day of Week" : "День тижня"}
              </label>
              <select
                value={dayInput}
                onChange={(e) => setDayInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                {["Понеділок", "Вівторок", "Середа", "Четвер", "П’ятниця"].map((d) => (
                  <option key={d} value={d}>
                    {isEn ? DAY_LABELS_EN[d] ?? d : d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Period #" : "№ пари"}
              </label>
              <input
                type="number"
                min={1}
                max={8}
                value={numInput}
                onChange={(e) => setNumInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Time" : "Час"}
              </label>
              <input
                required
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                placeholder="10:15 – 11:35"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Group" : "Група"}
              </label>
              <select
                value={groupInput}
                onChange={(e) => setGroupInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                {state.groups.map((g) => (
                  <option key={g.key} value={g.code}>
                    {localizeGroupLabel(g.code, state.lang)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Course / Topic" : "Дисципліна / тема"}
              </label>
              <input
                required
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Room" : "Аудиторія"}
              </label>
              <input
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">
                {isEn ? "Meeting Link" : "Посилання на зустріч"}
              </label>
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-lg border border-stone-200 dark:border-slate-700 font-bold"
            >
              {isEn ? "Cancel" : "Скасувати"}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              {isEn ? "Save Class" : "Зберегти пару"}
            </button>
          </div>
        </form>
      )}

      {/* Timetable list */}
      <div
        key={groupFilter}
        className="subtab-fade-in stagger-grid grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        {filteredTimetable.map((item) => {
          const statusLabel =
            item.status === "live"
              ? isEn
                ? "In Progress"
                : "Зараз триває"
              : item.status === "completed"
                ? isEn
                  ? "Completed"
                  : "Завершено"
                : isEn
                  ? "Upcoming"
                  : "Наступна пара";
          const statusColor =
            item.status === "live"
              ? "text-emerald-700 dark:text-emerald-400"
              : item.status === "completed"
                ? "text-slate-400"
                : "text-blue-700 dark:text-blue-400";

          return (
            <div
              key={item.id}
              className={`academic-card rounded-2xl border p-5 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4 ${
                item.status === "live"
                  ? "border-emerald-500/60"
                  : "border-stone-200 dark:border-slate-800"
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {isEn ? DAY_LABELS_EN[item.day] ?? item.day : item.day} ·{" "}
                    {isEn ? `Period ${item.num}` : `${item.num} пара`}
                  </span>
                  <div className="flex items-center gap-2">
                    {isTeacher ? (
                      <button
                        type="button"
                        onClick={() => cycleClassStatus(item.id)}
                        title={isEn ? "Click to cycle class status" : "Натисніть, щоб змінити статус пари"}
                        className={`${statusColor} hover:underline`}
                      >
                        {statusLabel}
                      </button>
                    ) : (
                      <span className={statusColor}>{statusLabel}</span>
                    )}
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => removeClass(item.id)}
                        aria-label={isEn ? "Delete class" : "Видалити пару"}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                  {localizeDiscipline(item.subject, state.lang)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  {isEn
                    ? `Group ${localizeGroupLabel(item.group, "en")}`
                    : `Група ${item.group}`}{" "}
                  · {item.teacher}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {item.time}
                </span>
                <span className="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {localizeDiscipline(item.room, state.lang)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                  className="academic-btn flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-blue-700 hover:text-white text-xs font-bold text-slate-700 dark:text-slate-200 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {isEn ? "Join Video Meeting" : "Посилання на відеозустріч"}
                </a>
                <button
                  type="button"
                  onClick={() => handleExportSingleClassIcs(item)}
                  title={
                    isEn
                      ? "Download .ICS for Google or Apple Calendar"
                      : "Завантажити .ICS для Google або Apple Calendar"
                  }
                  aria-label={
                    isEn
                      ? "Export class to iCal (.ics)"
                      : "Експортувати пару у формат iCal (.ics)"
                  }
                  className="academic-btn inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 shrink-0"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>.ics</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upcoming Deadlines Calendar Strip */}
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
          {isEn ? "Upcoming Deadlines" : "Найближчі дедлайни"}
        </h3>
        {deadlines.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isEn ? "No active deadlines found." : "Активних дедлайнів не знайдено."}
          </p>
        ) : (
          <div className="divide-y divide-stone-200 dark:divide-slate-800">
            {deadlines.map((d) => (
              <div
                key={d.id}
                className="academic-row py-3 px-1.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{d.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {d.kind} · {d.subject}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {isEn ? `Due ${d.due}` : `До ${d.due}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab(d.tab)}
                    className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {isEn ? "Open →" : "Відкрити →"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* iCal (.ICS) Export Modal */}
      {icsModalOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ical-export-title"
          onClick={() => setIcsModalOpen(false)}
        >
          <div
            className="modal-fade-in academic-panel w-full max-w-lg rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="ical-export-title"
                  className="font-display text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
                >
                  <CalendarPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    {isEn
                      ? "Export Schedule to iCal (.ics)"
                      : "Експорт розкладу у формат iCal (.ics)"}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isEn
                    ? "Import weekly classes and deadlines directly into Google Calendar or Apple Calendar."
                    : "Легке додавання щотижневих пар та дедлайнів у Google Calendar або Apple Calendar."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIcsModalOpen(false)}
                aria-label={isEn ? "Close" : "Закрити"}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Scope */}
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  {isEn ? "Classes to Include" : "Які заняття експортувати"}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIcsScope("filtered")}
                    className={`academic-tab-btn px-3 py-2.5 rounded-xl border text-left font-semibold ${
                      icsScope === "filtered"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200"
                        : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <div className="font-bold">
                      {isEn
                        ? `Current Filter (${localizeGroupLabel(groupFilter, "en")})`
                        : `Поточний фільтр (${groupFilter})`}
                    </div>
                    <div className="text-[11px] opacity-75 tabular-nums mt-0.5">
                      {isEn
                        ? `${filteredTimetable.length} classes`
                        : `${filteredTimetable.length} пар`}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIcsScope("all")}
                    className={`academic-tab-btn px-3 py-2.5 rounded-xl border text-left font-semibold ${
                      icsScope === "all"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200"
                        : "border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <div className="font-bold">
                      {isEn ? "Entire Schedule" : "Усі групи разом"}
                    </div>
                    <div className="text-[11px] opacity-75 tabular-nums mt-0.5">
                      {isEn
                        ? `${state.timetable.length} classes`
                        : `${state.timetable.length} пар`}
                    </div>
                  </button>
                </div>
              </div>

              {/* Recurrence */}
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  {isEn ? "Weekly Recurrence" : "Повторення за тижнями"}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { weeks: 1 as const, ua: "1 тиждень", en: "1 week only" },
                    { weeks: 4 as const, ua: "4 тижні", en: "4 weeks" },
                    { weeks: 16 as const, ua: "Семестр (16)", en: "Semester (16)" },
                  ]).map((opt) => (
                    <button
                      key={opt.weeks}
                      type="button"
                      onClick={() => setIcsRepeatWeeks(opt.weeks)}
                      className={`academic-tab-btn px-3 py-2 rounded-xl border font-bold text-center ${
                        icsRepeatWeeks === opt.weeks
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200"
                          : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {isEn ? opt.en : opt.ua}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reminder */}
              <div>
                <div className="font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  {isEn ? "Reminder Before Class" : "Сповіщення перед парою"}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {([
                    { min: 0 as const, ua: "Вимкнено", en: "None" },
                    { min: 10 as const, ua: "За 10 хв", en: "10 min" },
                    { min: 15 as const, ua: "За 15 хв", en: "15 min" },
                    { min: 30 as const, ua: "За 30 хв", en: "30 min" },
                  ]).map((opt) => (
                    <button
                      key={opt.min}
                      type="button"
                      onClick={() => setIcsReminderMin(opt.min)}
                      className={`academic-tab-btn px-2.5 py-2 rounded-xl border font-bold text-center ${
                        icsReminderMin === opt.min
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200"
                          : "border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {isEn ? opt.en : opt.ua}
                    </button>
                  ))}
                </div>
              </div>

              {/* Include Deadlines */}
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-800/50 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    {isEn ? "Include active deadlines" : "Додати активні дедлайни до календаря"}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {isEn
                      ? `${deadlines.length} upcoming lab & quiz deadlines`
                      : `${deadlines.length} найближчих термінів здачі робіт та тестів`}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={icsIncludeDeadlines}
                  onChange={(e) => setIcsIncludeDeadlines(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
              </label>

              {/* Compatibility Tips */}
              <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-800/40 p-3.5 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">Apple Calendar:</span>{" "}
                  {isEn
                    ? "Double-click the downloaded .ics file on macOS/iOS or choose File → Import."
                    : "Двічі натисніть завантажений .ics файл на macOS/iOS або оберіть «Файл → Імпортувати»."}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-bold text-slate-900 dark:text-white">Google Calendar:</span>{" "}
                    {isEn
                      ? "Settings → Import & Export → Select .ics file."
                      : "Налаштування → «Імпорт та експорт» → оберіть .ics файл."}
                  </span>
                  <a
                    href="https://calendar.google.com/calendar/r/settings/export"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {isEn ? "Open Google Import" : "Імпорт Google"}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIcsModalOpen(false)}
                className="academic-btn px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
              >
                {isEn ? "Cancel" : "Скасувати"}
              </button>
              <button
                type="button"
                onClick={handleExportScheduleIcs}
                className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isEn ? "Download .ics File" : "Завантажити .ics файл"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
