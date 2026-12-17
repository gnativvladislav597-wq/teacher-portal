import React, { useMemo } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import type {
  AttendanceSession,
  PortalLang,
  StudentRecord,
  SubmissionItem,
  TeacherProfile,
  TestAssignment,
  TestItem,
  TopicItem,
} from "../types";
import { getShortTeacherName } from "../data/initialData";
import { localizeDiscipline, localizeGroupLabel } from "../i18n/translations";
import { computeStudentAverage, formatScoreValue, getEctsGrade, toFiveScale } from "../utils/grades";
import { makeReportRegNumber } from "../utils/instantGrading";

export type OfficialReportVariant = "group" | "submissions" | "student" | "parent";

interface OfficialPdfReportProps {
  variant: OfficialReportVariant;
  lang: PortalLang;
  teacher: TeacherProfile;
  groupCode: string;
  groupKey: string;
  subject: string;
  semesterLabel: string;
  teacherNote?: string;
  students: StudentRecord[];
  selectedStudent?: StudentRecord;
  topics: TopicItem[];
  allTopics: TopicItem[];
  submissions: SubmissionItem[];
  attendanceSessions: AttendanceSession[];
  tests: TestItem[];
  assignments: TestAssignment[];
}

export const OfficialPdfReport: React.FC<OfficialPdfReportProps> = ({
  variant,
  lang,
  teacher,
  groupCode,
  groupKey,
  subject,
  semesterLabel,
  teacherNote,
  students,
  selectedStudent,
  topics,
  allTopics,
  submissions,
  attendanceSessions,
  tests,
  assignments,
}) => {
  const isEn = lang === "en";
  const displayGroup = localizeGroupLabel(groupCode, lang);
  const displaySubject = localizeDiscipline(subject, lang);
  const todayStr = new Date().toLocaleDateString(isEn ? "en-GB" : "uk-UA");

  const regCode = useMemo(() => {
    const prefix =
      variant === "group"
        ? "H501"
        : variant === "submissions"
          ? "PRK"
          : variant === "parent"
            ? "PRT"
            : "TRN";
    const seed = selectedStudent && (variant === "student" || variant === "parent")
      ? `${groupCode}${selectedStudent.book}`
      : groupCode;
    return makeReportRegNumber(prefix, seed);
  }, [variant, groupCode, selectedStudent]);

  // Group N-5.01 stats
  const groupSessions = useMemo(
    () => attendanceSessions.filter((s) => s.group === groupKey),
    [attendanceSessions, groupKey]
  );

  const groupRows = useMemo(() => {
    const topicIds = topics.map((t) => t.id);
    return students.map((st, idx) => {
      const { avg, count } = computeStudentAverage(st, topicIds);
      const five = count > 0 ? toFiveScale(avg) : 2;
      const ects = getEctsGrade(avg);

      let attPresent = 0;
      groupSessions.forEach((sess) => {
        const code = sess.records[st.id] || "П";
        if (code === "П" || code === "ПП") attPresent++;
      });
      const attPct = groupSessions.length > 0 ? Math.round((attPresent / groupSessions.length) * 100) : 100;
      const approvedLabs = submissions.filter(
        (sub) => sub.studentId === st.id && sub.status === "approved"
      ).length;

      return { idx: idx + 1, student: st, avg, count, five, ects, attPct, approvedLabs };
    });
  }, [students, topics, groupSessions, submissions]);

  const groupSummary = useMemo(() => {
    let exc = 0;
    let good = 0;
    let sat = 0;
    let fail = 0;
    let sumAvg = 0;
    let ratedStudents = 0;
    for (const r of groupRows) {
      if (r.count > 0) {
        sumAvg += r.avg;
        ratedStudents++;
      }
      if (r.count === 0 || r.avg < 60) fail++;
      else if (r.five === 5) exc++;
      else if (r.five === 4) good++;
      else sat++;
    }
    const groupAvg = ratedStudents > 0 ? Math.round(sumAvg / ratedStudents) : 0;
    const qualityPct = groupRows.length > 0 ? Math.round(((exc + good) / groupRows.length) * 100) : 0;
    return { exc, good, sat, fail, groupAvg, qualityPct };
  }, [groupRows]);

  // Submissions protocol rows (filtered to students in group if matched, otherwise all)
  const protocolSubmissions = useMemo(() => {
    const groupIds = new Set(students.map((s) => s.id));
    const groupMatched = submissions.filter((s) => groupIds.has(s.studentId));
    return groupMatched.length > 0 ? groupMatched : submissions;
  }, [submissions, students]);

  const protocolSummary = useMemo(() => {
    const approved = protocolSubmissions.filter((s) => s.status === "approved");
    const pending = protocolSubmissions.filter((s) => s.status === "pending");
    const revision = protocolSubmissions.filter((s) => s.status === "revision");
    const scored = protocolSubmissions.filter((s) => typeof s.score === "number");
    const avg =
      scored.length > 0
        ? Math.round(scored.reduce((acc, s) => acc + (s.score ?? 0), 0) / scored.length)
        : 0;
    return {
      total: protocolSubmissions.length,
      approved: approved.length,
      pending: pending.length,
      revision: revision.length,
      avg,
    };
  }, [protocolSubmissions]);

  // Individual / Parent data
  const studentTopics = useMemo(() => {
    return variant === "parent" ? allTopics : topics;
  }, [variant, allTopics, topics]);

  const studentStats = useMemo(() => {
    if (!selectedStudent) return { avg: 0, count: 0 };
    return computeStudentAverage(
      selectedStudent,
      studentTopics.map((t) => t.id)
    );
  }, [selectedStudent, studentTopics]);

  const studentAttendance = useMemo(() => {
    if (!selectedStudent || groupSessions.length === 0) {
      return { pct: 100, present: 0, excused: 0, absent: 0, total: 0 };
    }
    let present = 0;
    let excused = 0;
    let absent = 0;
    groupSessions.forEach((sess) => {
      const code = sess.records[selectedStudent.id] || "П";
      if (code === "П") present++;
      else if (code === "ПП") excused++;
      else absent++;
    });
    const pct = Math.round(((present + excused) / groupSessions.length) * 100);
    return { pct, present, excused, absent, total: groupSessions.length };
  }, [selectedStudent, groupSessions]);

  const studentDisciplineBreakdown = useMemo(() => {
    if (!selectedStudent) return [];
    const bySubj = new Map<string, { sum: number; rated: number; total: number }>();
    allTopics.forEach((t) => {
      const subj = t.subject?.trim() || "Загальний курс";
      const entry = bySubj.get(subj) ?? { sum: 0, rated: 0, total: 0 };
      entry.total++;
      const val = selectedStudent.scores[t.id];
      if (typeof val === "number") {
        entry.sum += val;
        entry.rated++;
      }
      bySubj.set(subj, entry);
    });
    return Array.from(bySubj.entries()).map(([subj, data]) => {
      const subjAvg = data.rated > 0 ? Math.round(data.sum / data.rated) : 0;
      return {
        subject: subj,
        avg: subjAvg,
        rated: data.rated,
        total: data.total,
        five: data.rated > 0 ? toFiveScale(subjAvg) : 2,
        ects: data.rated > 0 ? getEctsGrade(subjAvg).letter : "—",
      };
    });
  }, [selectedStudent, allTopics]);

  const studentSubmissions = useMemo(
    () =>
      selectedStudent
        ? submissions.filter((s) => s.studentId === selectedStudent.id)
        : [],
    [submissions, selectedStudent]
  );

  const studentTestResults = useMemo(() => {
    if (!selectedStudent) return [];
    return assignments
      .filter((a) => a.completedBy?.[selectedStudent.id])
      .map((a) => {
        const t = tests.find((x) => x.id === a.testId);
        return {
          id: a.id,
          title: t?.title ?? (isEn ? "Online Test" : "Онлайн-тест"),
          discipline: t?.discipline ?? "",
          score: a.completedBy![selectedStudent.id].score,
          completedAt: a.completedBy![selectedStudent.id].completedAt,
        };
      });
  }, [assignments, tests, selectedStudent, isEn]);

  const ects = getEctsGrade(studentStats.avg);
  const attested = studentStats.count > 0 && studentStats.avg >= 60;

  return (
    <article className="printable-area rounded-2xl border border-stone-300 dark:border-slate-700 bg-white text-slate-900 p-7 sm:p-9 shadow-xs space-y-6">
      {/* Official Institutional Header */}
      <header className="border-b-2 border-slate-900 pb-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-semibold">
          <span>
            {isEn
              ? "MINISTRY OF EDUCATION AND SCIENCE OF UKRAINE"
              : "МІНІСТЕРСТВО ОСВІТИ І НАУКИ УКРАЇНИ"}
          </span>
          <span className="font-mono tabular-nums">
            {isEn ? "Reg. No:" : "Реєстр. №"} {regCode} · {todayStr}
          </span>
        </div>

        <div className="text-center space-y-1 pt-1">
          <p className="text-xs font-bold text-slate-700">
            {isEn
              ? "Separated Structural Subdivision «Stryi Vocational College of Lviv National University of Nature Management»"
              : "ВСП «Стрийський фаховий коледж Львівського національного університету природокористування»"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
            {variant === "group" &&
              (isEn
                ? "Summary Semester Grade Sheet (Form N-5.01)"
                : "Зведена семестрово-залікова відомість № Н-5.01")}
            {variant === "submissions" &&
              (isEn
                ? "Instant Practical Assignment Grading Protocol"
                : "Протокол миттєвого оцінювання практичних робіт")}
            {variant === "student" &&
              (isEn
                ? "Official Individual Academic Transcript"
                : "Індивідуальна виписка успішності студента")}
            {variant === "parent" &&
              (isEn
                ? "Official Academic Progress & Attendance Report for Parents"
                : "Офіційний звіт успішності та відвідуваності студента (для батьків)")}
          </h2>
          <p className="text-xs text-slate-600">
            {semesterLabel} · {teacher.department} · {teacher.location}
          </p>
        </div>

        {/* Contextual Metadata Line */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs text-slate-700 border-t border-slate-200">
          {(variant === "group" || variant === "submissions") && (
            <>
              <div>
                <span className="text-slate-500">{isEn ? "Discipline:" : "Дисципліна:"}</span>{" "}
                <strong>{displaySubject}</strong>
              </div>
              <div className="sm:text-right">
                <span className="text-slate-500">{isEn ? "Academic Group:" : "Навчальна група:"}</span>{" "}
                <strong>{displayGroup}</strong> ·{" "}
                <span className="text-slate-500">{isEn ? "Lecturer:" : "Викладач:"}</span>{" "}
                <strong>{teacher.name}</strong>
              </div>
            </>
          )}

          {(variant === "student" || variant === "parent") && selectedStudent && (
            <>
              <div>
                <span className="text-slate-500">{isEn ? "Student:" : "Студент:"}</span>{" "}
                <strong>{selectedStudent.name}</strong> ·{" "}
                <span className="text-slate-500">{isEn ? "Group:" : "Група:"}</span>{" "}
                <strong>{displayGroup}</strong> ·{" "}
                <span className="text-slate-500">{isEn ? "Record Book:" : "Залікова книжка:"}</span>{" "}
                <strong className="font-mono">{selectedStudent.book}</strong>
              </div>
              <div className="sm:text-right">
                {variant === "student" ? (
                  <>
                    <span className="text-slate-500">{isEn ? "Course:" : "Дисципліна:"}</span>{" "}
                    <strong>{displaySubject}</strong> ·{" "}
                  </>
                ) : null}
                <span className="text-slate-500">{isEn ? "Lecturer:" : "Викладач:"}</span>{" "}
                <strong>{teacher.name}</strong>
              </div>
            </>
          )}
        </div>
      </header>

      {/* VARIANT 1: GROUP N-5.01 */}
      {variant === "group" && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center print-break-avoid">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Group Avg" : "Середній бал"}</div>
              <div className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                {groupSummary.groupAvg}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Excellent (5/A)" : "Відмінно (5/A)"}</div>
              <div className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                {groupSummary.exc}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Good (4/B-C)" : "Добре (4/B-C)"}</div>
              <div className="font-mono text-xl font-extrabold text-blue-700 tabular-nums">
                {groupSummary.good}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Satisf. (3/D-E)" : "Задов. (3/D-E)"}</div>
              <div className="font-mono text-xl font-extrabold text-amber-700 tabular-nums">
                {groupSummary.sat}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Fail / FX" : "Н/А (FX)"}</div>
              <div className="font-mono text-xl font-extrabold text-rose-700 tabular-nums">
                {groupSummary.fail}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-800 text-[11px] uppercase">
                  <th className="border border-slate-300 px-2.5 py-2 text-center w-10">№</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    {isEn ? "Student Full Name" : "Прізвище, ім’я, по батькові"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Record Book" : "№ залікової"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Attendance" : "Відвід."}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Avg (100)" : "Бал (100)"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "National Scale" : "Національна шкала"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">ECTS</th>
                </tr>
              </thead>
              <tbody>
                {groupRows.map((r) => (
                  <tr key={r.student.id}>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                      {r.idx}
                    </td>
                    <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                      {r.student.name}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                      {r.student.book}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                      {r.attPct}%
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold tabular-nums">
                      {r.count > 0 ? r.avg : "—"}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                      {r.count > 0
                        ? r.five === 5
                          ? isEn
                            ? "Excellent (5)"
                            : "Відмінно (5)"
                          : r.five === 4
                            ? isEn
                              ? "Good (4)"
                              : "Добре (4)"
                            : r.five === 3
                              ? isEn
                                ? "Satisfactory (3)"
                                : "Задовільно (3)"
                              : isEn
                                ? "Unsatisfactory (2)"
                                : "Незадовільно (2)"
                        : isEn
                          ? "N/A"
                          : "Н/А"}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold">
                      {r.count > 0 ? r.ects.letter : "FX"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VARIANT 2: SUBMISSIONS EVALUATION PROTOCOL */}
      {variant === "submissions" && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center print-break-avoid">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">
                {isEn ? "Total Submissions" : "Усього робіт"}
              </div>
              <div className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                {protocolSummary.total}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">{isEn ? "Approved" : "Зараховано"}</div>
              <div className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                {protocolSummary.approved}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">
                {isEn ? "Pending / Revision" : "Черга / Доопр."}
              </div>
              <div className="font-mono text-xl font-extrabold text-amber-700 tabular-nums">
                {protocolSummary.pending + protocolSummary.revision}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">
                {isEn ? "Average Score" : "Середній бал"}
              </div>
              <div className="font-mono text-xl font-extrabold text-blue-700 tabular-nums">
                {protocolSummary.avg || "—"}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-800 text-[11px] uppercase">
                  <th className="border border-slate-300 px-2.5 py-2 text-center w-10">№</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    {isEn ? "Student" : "Студент"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">
                    {isEn ? "Practical Assignment" : "Назва практичної роботи"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Format" : "Формат"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Date" : "Дата"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Status" : "Статус"}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center">
                    {isEn ? "Score / ECTS" : "Бал / ECTS"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {protocolSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-slate-300 p-6 text-center text-slate-500">
                      {isEn ? "No submissions recorded." : "Немає зафіксованих практичних робіт."}
                    </td>
                  </tr>
                ) : (
                  protocolSubmissions.map((sub, idx) => (
                    <tr key={sub.id}>
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 font-semibold">
                        {sub.studentName}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2">
                        <div className="font-semibold">{sub.topicTitle}</div>
                        {sub.feedback && (
                          <div className="text-[11px] text-slate-600 mt-0.5">{sub.feedback}</div>
                        )}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-mono">
                        {sub.kind === "sandbox" ? "Sandbox" : "GitHub"}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums">
                        {sub.date}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                        {sub.status === "approved"
                          ? isEn
                            ? "Approved"
                            : "Зараховано"
                          : sub.status === "revision"
                            ? isEn
                              ? "Revision"
                              : "Доопрацювання"
                            : isEn
                              ? "Pending"
                              : "Очікує"}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-mono font-bold tabular-nums">
                        {sub.score !== null
                          ? `${sub.score} (${toFiveScale(sub.score)} / ${getEctsGrade(sub.score).letter})`
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VARIANT 3 & 4: INDIVIDUAL TRANSCRIPT & PARENT OFFICIAL REPORT */}
      {(variant === "student" || variant === "parent") && (
        <>
          {selectedStudent ? (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center print-break-avoid">
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500">
                    {isEn ? "Overall Rating (100)" : "Рейтинг (100)"}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-blue-700 tabular-nums">
                    {studentStats.count > 0 ? studentStats.avg : "—"}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500">
                    {isEn ? "National · ECTS" : "Національна · ECTS"}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                    {studentStats.count > 0
                      ? `${toFiveScale(studentStats.avg)} · ${ects.letter}`
                      : "Н/А"}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500">
                    {isEn ? "Attendance" : "Відвідуваність"}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                    {studentAttendance.pct}%
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500">
                    {isEn ? "Graded Topics" : "Оцінено робіт"}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                    {studentStats.count} / {studentTopics.length}
                  </div>
                </div>
              </div>

              {/* Parent Attestation & Attendance Breakdown Box */}
              {variant === "parent" && (
                <div className="rounded-xl border border-slate-300 p-4 space-y-2 print-break-avoid">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {attested ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-700" />
                      )}
                      <span>
                        {attested
                          ? isEn
                            ? "Academic Standing: Attested Successfully"
                            : "Академічний статус: Атестовано успішно"
                          : isEn
                            ? "Academic Standing: Requires Parent Attention & Consultation"
                            : "Академічний статус: Потребує уваги батьків та консультації"}
                      </span>
                    </div>
                    <span className="text-xs text-slate-600 tabular-nums">
                      {isEn
                        ? `Present: ${studentAttendance.present} · Excused: ${studentAttendance.excused} · Unexcused: ${studentAttendance.absent}`
                        : `Присутній: ${studentAttendance.present} · Поважна (ПП): ${studentAttendance.excused} · Пропуски (Н): ${studentAttendance.absent}`}
                    </span>
                  </div>

                  {studentDisciplineBreakdown.length > 0 && (
                    <table className="w-full text-xs border-collapse border border-slate-300 mt-2">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 text-[11px] uppercase">
                          <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                            {isEn ? "Discipline" : "Дисципліна"}
                          </th>
                          <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                            {isEn ? "Graded" : "Оцінено"}
                          </th>
                          <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                            {isEn ? "Avg (100)" : "Середній (100)"}
                          </th>
                          <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                            {isEn ? "Scale 5 / ECTS" : "Шкала 5 / ECTS"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentDisciplineBreakdown.map((d) => (
                          <tr key={d.subject}>
                            <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                              {localizeDiscipline(d.subject, lang)}
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                              {d.rated}/{d.total}
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold tabular-nums">
                              {d.rated > 0 ? d.avg : "—"}
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold tabular-nums">
                              {d.rated > 0 ? `${d.five} · ${d.ects}` : "Н/А"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* Topic-by-topic Grades Table */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  {isEn ? "Detailed Gradebook Statement" : "Детальна відомість оцінок за темами"}
                </h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 text-[11px] uppercase">
                      <th className="border border-slate-300 px-2.5 py-1.5 text-center w-10">№</th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                        {isEn ? "Date" : "Дата"}
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                        {isEn ? "Topic / Practical Assignment" : "Тема / Завдання"}
                      </th>
                      <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                        {isEn ? "Score (100 / 5)" : "Оцінка (100 / 5)"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentTopics.map((t, idx) => {
                      const val = selectedStudent.scores[t.id];
                      return (
                        <tr key={t.id}>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {t.date}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                            {t.title}
                            {variant === "parent" && t.subject ? (
                              <span className="font-normal text-slate-500">
                                {" "}
                                · {localizeDiscipline(t.subject, lang)}
                              </span>
                            ) : null}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold tabular-nums">
                            {typeof val === "number"
                              ? `${val} (${toFiveScale(val)})`
                              : formatScoreValue(val, "100")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Practical Submissions & Online Quizzes Summary */}
              {(studentSubmissions.length > 0 || studentTestResults.length > 0) && (
                <div className="space-y-2 print-break-avoid">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                    {isEn
                      ? "Practical Works & Online Test Assessments"
                      : "Практичні роботи та результати онлайн-тестування"}
                  </h3>
                  <table className="w-full text-xs border-collapse border border-slate-300">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 text-[11px] uppercase">
                        <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                          {isEn ? "Work / Test" : "Назва роботи / тесту"}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                          {isEn ? "Date" : "Дата"}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                          {isEn ? "Result" : "Результат"}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-left">
                          {isEn ? "Lecturer Note" : "Коментар викладача"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentSubmissions.map((sub) => (
                        <tr key={sub.id}>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                            {sub.topicTitle}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {sub.date}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold tabular-nums">
                            {sub.score !== null
                              ? `${sub.score}/100 (${getEctsGrade(sub.score).letter})`
                              : sub.status === "revision"
                                ? isEn
                                  ? "Revision"
                                  : "Доопр."
                                : isEn
                                  ? "Pending"
                                  : "Очікує"}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600">
                            {sub.feedback || "—"}
                          </td>
                        </tr>
                      ))}
                      {studentTestResults.map((tr) => (
                        <tr key={tr.id}>
                          <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                            {tr.title}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums">
                            {tr.completedAt}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold tabular-nums">
                            {tr.score}/100 ({getEctsGrade(tr.score).letter})
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600">
                            {localizeDiscipline(tr.discipline, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-center text-slate-500">
              {isEn ? "No student selected." : "У групі немає студентів."}
            </p>
          )}
        </>
      )}

      {/* Optional Lecturer Remark & Official Signatures */}
      {teacherNote?.trim() && (
        <div className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700 print-break-avoid">
          <strong className="text-slate-900">
            {isEn ? "Lecturer Comment & Recommendations:" : "Висновок та рекомендації викладача:"}
          </strong>{" "}
          {teacherNote.trim()}
        </div>
      )}

      <footer className="pt-5 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-700 print-break-avoid">
        <div className="space-y-1">
          <div>
            {isEn ? "Generated on:" : "Дата формування:"} <strong>{todayStr}</strong>
          </div>
          <div className="text-[11px] text-slate-500">
            {isEn ? "Consultations:" : "Консультації:"} {teacher.consultationHours}
          </div>
        </div>

        <div className="space-y-2 sm:text-center">
          <div>{isEn ? "Lecturer Signature:" : "Викладач:"}</div>
          <div className="pt-2">____________________ {getShortTeacherName(teacher.name)}</div>
        </div>

        <div className="space-y-2 sm:text-right">
          <div>
            {variant === "parent"
              ? isEn
                ? "Parent / Guardian Acknowledgment:"
                : "Ознайомлено (батьки / опікуни):"
              : isEn
                ? "Head of Department / Stamp:"
                : "Завідувач відділення / М.П.:"}
          </div>
          <div className="pt-2">____________________</div>
        </div>
      </footer>
    </article>
  );
};
