import React, { useMemo, useState } from "react";
import { Bot, CalendarPlus, Download, Printer, Search, Trash2 } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { localizeGroupLabel } from "../i18n/translations";
import { downloadCsvFile } from "../utils/grades";
import { getLocalTodayIso } from "./AcademicCalendarView";

export function AttendanceView() {
  const {
    state,
    updateState,
    cycleAttendance,
    addAttendanceSession,
    showToast,
    openTutorWithPrompt,
  } = usePortal();
  const isTeacher = state.currentUser?.role === "teacher";
  const isEn = state.lang === "en";

  const [selectedGroup, setSelectedGroup] = useState(state.selectedGroup || "K-31");
  const [searchQuery, setSearchQuery] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newDate, setNewDate] = useState(() => getLocalTodayIso());
  const [showAdd, setShowAdd] = useState(false);

  const students = state.studentsData[selectedGroup] ?? [];
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.book.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const sessions = useMemo(
    () => state.attendanceSessions.filter((s) => s.group === selectedGroup),
    [state.attendanceSessions, selectedGroup]
  );

  const summary = useMemo(() => {
    if (students.length === 0 || sessions.length === 0) {
      return { avgPct: 100, lowCount: 0, totalAbsences: 0 };
    }
    let sumPct = 0;
    let lowCount = 0;
    let totalAbsences = 0;
    students.forEach((st) => {
      let present = 0;
      sessions.forEach((sess) => {
        const c = sess.records[st.id] || "П";
        if (c === "П") present++;
        else if (c === "Н") totalAbsences++;
      });
      const pct = Math.round((present / sessions.length) * 100);
      sumPct += pct;
      if (pct < 80) lowCount++;
    });
    return {
      avgPct: Math.round(sumPct / students.length),
      lowCount,
      totalAbsences,
    };
  }, [students, sessions]);

  const displayCode = (code: "П" | "ПП" | "Н") => {
    if (!isEn) return code;
    if (code === "П") return "P";
    if (code === "ПП") return "E";
    return "A";
  };

  const markAllPresent = (sessionId: string) => {
    updateState((prev) => ({
      ...prev,
      attendanceSessions: prev.attendanceSessions.map((sess) => {
        if (sess.id !== sessionId) return sess;
        const nextRecords = { ...sess.records };
        students.forEach((s) => {
          nextRecords[s.id] = "П";
        });
        return { ...sess, records: nextRecords };
      }),
    }));
    showToast(
      isEn ? "All students marked Present (P)" : "Усіх студентів позначено присутніми (П)",
      "success"
    );
  };

  const deleteSession = (sessionId: string) => {
    updateState((prev) => ({
      ...prev,
      attendanceSessions: prev.attendanceSessions.filter((s) => s.id !== sessionId),
    }));
    showToast(
      isEn ? "Session removed from attendance log" : "Заняття вилучено з журналу відвідуваності",
      "info"
    );
  };

  const exportCsv = () => {
    const header = [
      "№",
      isEn ? "Full Name" : "ПІБ",
      ...sessions.map((s) => `"${s.label}"`),
      isEn ? "Attendance %" : "% Відвідування",
    ].join(",");
    const rows = students.map((st, idx) => {
      let present = 0;
      const cols = sessions.map((sess) => {
        const code = (sess.records[st.id] || "П") as "П" | "ПП" | "Н";
        if (code === "П") present++;
        return displayCode(code);
      });
      const pct = sessions.length ? Math.round((present / sessions.length) * 100) : 100;
      return [idx + 1, `"${st.name}"`, ...cols, `${pct}%`].join(",");
    });
    downloadCsvFile(`attendance_${selectedGroup}.csv`, `${header}\n${rows.join("\n")}\n`);
    showToast(
      isEn ? "Attendance report exported to CSV" : "Звіт відвідуваності експортовано у CSV",
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isEn ? "Live Attendance Matrix" : "Жива матриця відвідуваності"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isTeacher
              ? isEn
                ? "Click any cell to cycle status: P (Present) → E (Excused) → A (Absent)"
                : "Натисніть на клітинку, щоб змінити статус: П (Присутній) → ПП (Поважна причина) → Н (Відсутній)"
              : isEn
                ? "Overview of class attendance across recorded sessions"
                : "Огляд відвідуваності занять по датах"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? "Filter student…" : "Пошук студента…"}
              className="pl-8 pr-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white w-44"
            />
          </div>

          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
          >
            {state.groups.map((g) => (
              <option key={g.key} value={g.key}>
                {isEn ? `Group ${localizeGroupLabel(g.code, "en")}` : `Група ${g.code}`}
              </option>
            ))}
          </select>

          {isTeacher && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="academic-btn px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{isEn ? "Add Session" : "Додати заняття"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-stone-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>{isEn ? "Print Sheet (PDF)" : "Друк (PDF)"}</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="academic-btn px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {showAdd && isTeacher && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newLabel.trim()) return;
            addAttendanceSession(selectedGroup, newLabel.trim(), newDate);
            setNewLabel("");
            setShowAdd(false);
          }}
          className="no-print accordion-fade-in academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-end gap-3 text-xs"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block font-bold text-slate-500 mb-1">
              {isEn ? "Session Title" : "Назва заняття"}
            </label>
            <input
              required
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={isEn ? "e.g., 16.12 · Lab #2" : "Напр.: 16.12 · ЛР №2"}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-500 mb-1">
              {isEn ? "Date" : "Дата"}
            </label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="academic-btn px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            {isEn ? "Create Column" : "Створити колонку"}
          </button>
        </form>
      )}

      {/* 4-KPI Summary Strip */}
      <div className="no-print stagger-grid grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Group Average Attendance" : "Середня відвідуваність групи"}
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {summary.avgPct}%
          </div>
        </div>
        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Sessions Recorded" : "Проведено занять у журналі"}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
            {sessions.length}
          </div>
        </div>
        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Needs Attention (<80%)" : "Потребують уваги (<80%)"}
          </div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
            {summary.lowCount} {isEn ? "stud." : "студ."}
          </div>
        </div>
        <div className="academic-card bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-slate-500 font-semibold">
            {isEn ? "Unexcused Absences" : "Пропуски без причини (Н)"}
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {summary.totalAbsences}
          </div>
        </div>
      </div>

      <div className="printable-area academic-panel bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="hidden print:block px-5 py-4 border-b border-stone-200 text-sm font-bold text-slate-900">
          {isEn ? "Attendance Matrix" : "Відомість відвідуваності"} ·{" "}
          {isEn ? `Group ${localizeGroupLabel(selectedGroup, "en")}` : `Група ${selectedGroup}`}
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-3 sticky-col-1 bg-slate-900 text-center border-r border-slate-800">
                  №
                </th>
                <th className="p-3 sticky-col-2 bg-slate-900 min-w-[200px] border-r border-slate-800">
                  {isEn ? "Student" : "Студент"}
                </th>
                {sessions.map((s) => (
                  <th
                    key={s.id}
                    className="p-3 text-center min-w-[110px] border-r border-slate-800 font-semibold"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>{s.label}</span>
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() => deleteSession(s.id)}
                          aria-label={isEn ? `Delete session ${s.label}` : `Видалити заняття ${s.label}`}
                          className="no-print text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => markAllPresent(s.id)}
                        className="no-print mt-1 text-[10px] font-bold text-emerald-300 hover:underline"
                      >
                        {isEn ? "All “P”" : "Усі «П»"}
                      </button>
                    )}
                  </th>
                ))}
                <th className="p-3 text-center min-w-[125px]">
                  {isEn ? "P / E / A" : "П / ПП / Н"}
                </th>
                <th className="p-3 text-center min-w-[110px]">
                  {isEn ? "Attendance" : "Відвідуваність"}
                </th>
                <th className="p-3 text-center min-w-[130px]">
                  {isEn ? "Status" : "Статус"}
                </th>
              </tr>
            </thead>
            <tbody
              key={selectedGroup}
              className="subtab-fade-in divide-y divide-stone-200 dark:divide-slate-800"
            >
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={sessions.length + 5} className="p-8 text-center text-slate-500">
                    {isEn ? "No matching students found." : "Студентів за фільтром не знайдено."}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st, idx) => {
                  let present = 0;
                  let excused = 0;
                  let absent = 0;
                  sessions.forEach((sess) => {
                    const c = sess.records[st.id] || "П";
                    if (c === "П") present++;
                    else if (c === "ПП") excused++;
                    else absent++;
                  });
                  const pct = sessions.length ? Math.round((present / sessions.length) * 100) : 100;
                  return (
                    <tr key={st.id} className="academic-row hover:bg-stone-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 text-center text-slate-400 font-bold sticky-col-1 bg-white dark:bg-slate-900 border-r border-stone-200 dark:border-slate-800 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-white sticky-col-2 bg-white dark:bg-slate-900 border-r border-stone-200 dark:border-slate-800">
                        {st.name}
                      </td>
                      {sessions.map((sess) => {
                        const code = (sess.records[st.id] || "П") as "П" | "ПП" | "Н";
                        const tone =
                          code === "П"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : code === "ПП"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
                        return (
                          <td
                            key={sess.id}
                            className="p-2 text-center border-r border-stone-200 dark:border-slate-800"
                          >
                            <button
                              type="button"
                              disabled={!isTeacher}
                              onClick={() => cycleAttendance(sess.id, st.id)}
                              className={`min-w-[40px] px-2.5 py-1 rounded-lg font-bold ${tone} ${
                                isTeacher ? "cursor-pointer hover:opacity-80" : "cursor-default"
                              }`}
                            >
                              {displayCode(code)}
                            </button>
                          </td>
                        );
                      })}
                      <td className="p-3 text-center tabular-nums text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span className="text-emerald-700 dark:text-emerald-400">{present}</span>
                        {" / "}
                        <span className="text-amber-600 dark:text-amber-400">{excused}</span>
                        {" / "}
                        <span className="text-rose-600 dark:text-rose-400">{absent}</span>
                      </td>
                      <td className="p-3 text-center font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {pct}%
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`text-xs font-bold ${
                              pct >= 80
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {pct >= 80
                              ? isEn
                                ? "Good Standing"
                                : "У нормі"
                              : isEn
                                ? "Needs Attention"
                                : "Потребує уваги"}
                          </span>
                          {isTeacher && pct < 80 && (
                            <button
                              type="button"
                              onClick={() =>
                                openTutorWithPrompt({
                                  mode: "teacher_method",
                                  initialPrompt: isEn
                                    ? `Draft a concise, tactful message to parents and a catch-up plan for missed classes for student ${st.name} (attendance: ${pct}%, unexcused absences: ${absent}, excused: ${excused}).`
                                    : `Підготуй коротке тактовне повідомлення для батьків та план відпрацювання пропущених пар для студента ${st.name} (відвідуваність: ${pct}%, пропусків Н: ${absent}, з поважної причини ПП: ${excused}).`,
                                  openDrawer: true,
                                })
                              }
                              className="no-print inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              <Bot className="w-3 h-3" />
                              <span>{isEn ? "AI Message" : "ШІ-повідомлення"}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
