import React, { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { resolveActiveTeacherProfile } from "../data/initialData";
import { computeStudentAverage, exportJournalCsv, toFiveScale } from "../utils/grades";
import { OfficialPdfReport, type OfficialReportVariant } from "./OfficialPdfReport";

export const ReportsView: React.FC = () => {
  const { state, showToast, reportPreset, setReportPreset } = usePortal();
  const isEn = state.lang === "en";
  const activeTeacher = resolveActiveTeacherProfile(state);

  const [groupKey, setGroupKey] = useState(state.selectedGroup || state.groups[0]?.key || "K-31");
  const [reportKind, setReportKind] = useState<OfficialReportVariant>("group");
  const [semesterLabel, setSemesterLabel] = useState(
    isEn ? "Fall Semester · 2026–2027" : "Осінній семестр · 2026–2027 н.р."
  );
  const [teacherNote, setTeacherNote] = useState("");

  const groupJournals = useMemo(
    () => state.journals.filter((j) => j.group === groupKey),
    [state.journals, groupKey]
  );

  const [journalId, setJournalId] = useState(
    groupJournals[0]?.id ?? state.activeJournalId ?? "j-default"
  );

  const activeJournal =
    groupJournals.find((j) => j.id === journalId) ?? groupJournals[0] ?? state.journals[0];

  const groupInfo = state.groups.find((g) => g.key === groupKey);
  const students = state.studentsData[groupKey] ?? [];
  const [selectedStudentId, setSelectedStudentId] = useState<number>(students[0]?.id ?? 0);

  // Sync preset when navigated from HomeworkReviewView / Student / Parent action
  useEffect(() => {
    if (!reportPreset) return;
    if (reportPreset.kind) {
      setReportKind(reportPreset.kind);
    }
    if (typeof reportPreset.studentId === "number") {
      for (const [gKey, list] of Object.entries(state.studentsData)) {
        const found = list.find((s) => s.id === reportPreset.studentId);
        if (found) {
          setGroupKey(gKey);
          setSelectedStudentId(found.id);
          const firstJ = state.journals.find((j) => j.group === gKey);
          if (firstJ) setJournalId(firstJ.id);
          break;
        }
      }
    }
    setReportPreset(null);
  }, [reportPreset, setReportPreset, state.studentsData, state.journals]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const topics = useMemo(() => {
    if (!activeJournal) return state.topics;
    const filtered = state.topics.filter((t) => !t.journalId || t.journalId === activeJournal.id);
    return filtered.length > 0 ? filtered : state.topics;
  }, [state.topics, activeJournal]);

  const summary = useMemo(() => {
    const topicIds = topics.map((t) => t.id);
    let exc = 0;
    let good = 0;
    let sumAvg = 0;
    let ratedStudents = 0;
    for (const st of students) {
      const { avg, count } = computeStudentAverage(st, topicIds);
      if (count > 0) {
        sumAvg += avg;
        ratedStudents++;
        const five = toFiveScale(avg);
        if (five === 5) exc++;
        else if (five === 4) good++;
      }
    }
    const groupAvg = ratedStudents > 0 ? Math.round(sumAvg / ratedStudents) : 0;
    const qualityPct =
      students.length > 0 ? Math.round(((exc + good) / students.length) * 100) : 0;
    return { groupAvg, qualityPct };
  }, [students, topics]);

  const handleExport = () => {
    exportJournalCsv(
      groupInfo?.code ?? groupKey,
      activeJournal?.subject ?? "Дисципліна",
      students,
      topics
    );
    showToast(
      isEn ? "Gradebook exported to CSV (Excel)" : "Відомість експортовано у CSV (Excel)",
      "success"
    );
  };

  const printButtonLabel =
    reportKind === "group"
      ? isEn
        ? "Print / Save N-5.01 (PDF)"
        : "Друкувати Н-5.01 (PDF)"
      : reportKind === "submissions"
        ? isEn
          ? "Print / Save Protocol (PDF)"
          : "Друкувати протокол (PDF)"
        : reportKind === "parent"
          ? isEn
            ? "Print / Save Parent Report (PDF)"
            : "Друкувати звіт для батьків (PDF)"
          : isEn
            ? "Print / Save Transcript (PDF)"
            : "Друкувати виписку (PDF)";

  return (
    <div className="space-y-6">
      {/* Editorial Controls */}
      <div className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {isEn
                ? "Official Academic Statements & Parent Reports (A4 PDF)"
                : "Офіційна звітність для викладача та батьків у форматі A4 PDF"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-2.5">
              <FileSpreadsheet className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>
                {isEn
                  ? "Official PDF Reports & Statements"
                  : "Відомості успішності та офіційні PDF-звіти"}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="academic-btn px-3.5 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? "Export CSV" : "Експорт CSV"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>{printButtonLabel}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center p-1 rounded-xl bg-stone-100 dark:bg-slate-950 border border-stone-200 dark:border-slate-800 text-xs">
              {(
                [
                  ["group", isEn ? "Group N-5.01" : "Відомість Н-5.01"],
                  ["submissions", isEn ? "Grading Protocol" : "Протокол робіт"],
                  ["student", isEn ? "Student Transcript" : "Виписка студента"],
                  ["parent", isEn ? "Parent PDF Report" : "Звіт для батьків"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReportKind(id)}
                  className={`academic-tab-btn px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                    reportKind === id
                      ? "bg-white dark:bg-slate-800 text-blue-800 dark:text-amber-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              value={groupKey}
              onChange={(e) => {
                const g = e.target.value;
                setGroupKey(g);
                const firstJ = state.journals.find((j) => j.group === g);
                if (firstJ) setJournalId(firstJ.id);
                const firstSt = state.studentsData[g]?.[0];
                if (firstSt) setSelectedStudentId(firstSt.id);
              }}
              aria-label={isEn ? "Academic group" : "Навчальна група"}
              className="rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
            >
              {state.groups.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.name}
                </option>
              ))}
            </select>

            {(reportKind === "group" || reportKind === "student") && (
              <select
                value={activeJournal?.id || ""}
                onChange={(e) => setJournalId(e.target.value)}
                aria-label={isEn ? "Discipline" : "Дисципліна"}
                className="rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
              >
                {groupJournals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.subject}
                  </option>
                ))}
              </select>
            )}

            {(reportKind === "student" || reportKind === "parent") && students.length > 0 && (
              <select
                value={selectedStudent?.id ?? ""}
                onChange={(e) => setSelectedStudentId(Number(e.target.value))}
                aria-label={isEn ? "Student" : "Студент"}
                className="rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isEn ? "Group Avg:" : "Середній бал групи:"}{" "}
            <strong className="text-slate-900 dark:text-white">{summary.groupAvg}</strong> ·{" "}
            {isEn ? "Quality:" : "Якість знань:"}{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">{summary.qualityPct}%</strong>
          </div>
        </div>

        {/* Document customization fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
          <div>
            <label className="block font-semibold text-slate-500 mb-1">
              {isEn ? "Academic Period / Semester" : "Навчальний період / семестр"}
            </label>
            <input
              type="text"
              value={semesterLabel}
              onChange={(e) => setSemesterLabel(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-500 mb-1">
              {isEn
                ? "Lecturer Comment / Recommendation in PDF (optional)"
                : "Коментар або рекомендація викладача у PDF (необов’язково)"}
            </label>
            <input
              type="text"
              value={teacherNote}
              onChange={(e) => setTeacherNote(e.target.value)}
              placeholder={
                isEn
                  ? "e.g., Recommended to attend Wednesday consultation at 14:30…"
                  : "Напр.: Рекомендовано відвідати консультацію у середу о 14:30…"
              }
              className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Live Printable Official A4 PDF Sheet */}
      <div
        key={`${reportKind}-${groupKey}-${activeJournal?.id ?? ""}-${selectedStudent?.id ?? ""}`}
        className="subtab-fade-in"
      >
        <OfficialPdfReport
          variant={reportKind}
          lang={state.lang}
          teacher={activeTeacher}
          groupCode={groupInfo?.code ?? groupKey}
          groupKey={groupKey}
          subject={activeJournal?.subject ?? "WEB-технології та WEB-дизайн"}
          semesterLabel={semesterLabel}
          teacherNote={teacherNote}
          students={students}
          selectedStudent={selectedStudent}
          topics={topics}
          allTopics={state.topics}
          submissions={state.submissions}
          attendanceSessions={state.attendanceSessions}
          tests={state.tests}
          assignments={state.assignments}
        />
      </div>
    </div>
  );
};
