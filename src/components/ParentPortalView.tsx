import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Bot, CalendarCheck2, CheckCircle2, FileText, MessageSquare, Printer, Send, ShieldCheck, X } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { getShortTeacherName, resolveActiveTeacherProfile } from "../data/initialData";
import { localizeDiscipline, localizeGroupLabel } from "../i18n/translations";
import { computeStudentAverage, formatScoreValue, getEctsGrade, getScoreTone, toFiveScale } from "../utils/grades";
import { DashboardCalendarWidget } from "./AcademicCalendarView";
import { OfficialPdfReport } from "./OfficialPdfReport";

export const ParentPortalView: React.FC = () => {
  const { state, sendParentMessage, setConsultModalOpen, openTutorWithPrompt } = usePortal();
  const isEn = state.lang === "en";
  const activeTeacher = resolveActiveTeacherProfile(state);
  const [replyText, setReplyText] = useState("");
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("has-print-modal", pdfPreviewOpen);
    return () => {
      document.body.classList.remove("has-print-modal");
    };
  }, [pdfPreviewOpen]);

  const childId =
    state.currentUser?.role === "parent" && state.currentUser.studentId
      ? state.currentUser.studentId
      : 105;

  const { student, groupCode, groupKey } = useMemo(() => {
    for (const [gKey, list] of Object.entries(state.studentsData)) {
      const found = list.find((s) => s.id === childId);
      if (found) {
        const gCode = state.groups.find((g) => g.key === gKey)?.code ?? gKey;
        return { student: found, groupCode: gCode, groupKey: gKey };
      }
    }
    const fallbackList = state.studentsData["K-31"] ?? [];
    return { student: fallbackList[0], groupCode: "К-31", groupKey: "K-31" };
  }, [state.studentsData, state.groups, childId]);

  const displayGroup = localizeGroupLabel(groupCode, state.lang);

  const relevantTopics = useMemo(() => {
    const groupJournals = state.journals.filter((j) => j.group === groupKey).map((j) => j.id);
    const list = state.topics.filter((t) => !t.journalId || groupJournals.includes(t.journalId));
    return list.length > 0 ? list : state.topics;
  }, [state.journals, state.topics, groupKey]);

  const { avg, count } = useMemo(
    () => (student ? computeStudentAverage(student, relevantTopics.map((t) => t.id)) : { avg: 0, count: 0 }),
    [student, relevantTopics]
  );

  // Real attendance % computed from state.attendanceSessions
  const attendanceStats = useMemo(() => {
    const sessions = state.attendanceSessions.filter((s) => s.group === groupKey);
    if (!student || sessions.length === 0) return { pct: 100, present: 0, total: 0 };
    let present = 0;
    for (const sess of sessions) {
      const code = sess.records[student.id] || "П";
      if (code === "П" || code === "ПП") present++;
    }
    return {
      pct: Math.round((present / sessions.length) * 100),
      present,
      total: sessions.length,
    };
  }, [state.attendanceSessions, groupKey, student]);

  const disciplineBreakdown = useMemo(() => {
    if (!student) return [];
    const bySubj = new Map<string, { sum: number; rated: number; total: number }>();
    relevantTopics.forEach((t) => {
      const subj = t.subject?.trim() || "Загальний курс";
      const entry = bySubj.get(subj) ?? { sum: 0, rated: 0, total: 0 };
      entry.total++;
      const val = student.scores[t.id];
      if (typeof val === "number") {
        entry.sum += val;
        entry.rated++;
      }
      bySubj.set(subj, entry);
    });
    return Array.from(bySubj.entries()).map(([subject, data]) => {
      const subjAvg = data.rated > 0 ? Math.round(data.sum / data.rated) : 0;
      return {
        subject,
        avg: subjAvg,
        rated: data.rated,
        total: data.total,
        ects: data.rated > 0 ? getEctsGrade(subjAvg).letter : "—",
      };
    });
  }, [student, relevantTopics]);

  const childTestResults = useMemo(() => {
    return state.assignments
      .filter((a) => a.completedBy?.[childId])
      .map((a) => {
        const t = state.tests.find((x) => x.id === a.testId);
        return {
          id: a.id,
          title: t?.title ?? (isEn ? "Online Quiz" : "Онлайн-тест"),
          discipline: t?.discipline ?? "",
          score: a.completedBy![childId].score,
          completedAt: a.completedBy![childId].completedAt,
        };
      });
  }, [state.assignments, state.tests, childId, isEn]);

  const childSubmissions = useMemo(
    () => state.submissions.filter((s) => s.studentId === childId),
    [state.submissions, childId]
  );

  const ects = getEctsGrade(avg);
  const attested = count > 0 && avg >= 60;

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (sendParentMessage(replyText)) {
      setReplyText("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            {isEn ? "Parent Portal · Academic Progress" : "Батьківський кабінет · Контроль успішності"}
          </p>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1 tracking-tight">
            {student?.name || (isEn ? "Student" : "Студент")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isEn
              ? `Group ${displayGroup} · Record Book ${student?.book || "—"} · Lecturer: ${getShortTeacherName(activeTeacher.name)}`
              : `Група ${displayGroup} · Залікова книжка ${student?.book || "—"} · Викладач: ${getShortTeacherName(activeTeacher.name)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              openTutorWithPrompt({
                mode: "parent_guide",
                initialPrompt: isEn
                  ? `Explain the current academic standing of student ${student?.name || "Group " + displayGroup}: average score ${avg}/100 (ECTS ${ects.letter}), attendance ${attendanceStats.pct}%, status: ${attested ? "attested" : "needs attention"}. What practical steps can parents support at home this week?`
                  : `Поясни поточну академічну ситуацію студента ${student?.name || "групи " + groupCode}: середній бал ${avg}/100 (ECTS ${ects.letter}), відвідуваність ${attendanceStats.pct}%, статус: ${attested ? "атестовано" : "потребує уваги"}. Які практичні кроки варто підтримати вдома цього тижня?`,
              })
            }
            className="academic-btn px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-xs font-bold flex items-center gap-2"
          >
            <Bot className="w-4 h-4" />
            {isEn ? "AI Tutor Advice for Parents" : "Поради ШІ-тьютора для батьків"}
          </button>

          <button
            type="button"
            onClick={() => setConsultModalOpen(true)}
            className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2"
          >
            <CalendarCheck2 className="w-4 h-4" />
            {isEn ? "Book Consultation" : "Записатися на консультацію"}
          </button>

          <button
            type="button"
            onClick={() => setPdfPreviewOpen(true)}
            className="academic-btn no-print px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            {isEn ? "Official PDF Report" : "Офіційний PDF-звіт"}
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="stagger-grid grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {isEn ? "Current Rating" : "Поточний рейтинг"}
          </div>
          <div className="text-3xl font-extrabold text-blue-700 dark:text-blue-400 tabular-nums mt-2">
            {avg} <span className="text-sm font-semibold text-slate-400">/ 100</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isEn ? `ECTS Grade: ${ects.fullText}` : `Рівень ECTS: ${ects.fullText}`}
          </div>
        </div>

        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {isEn ? "Class Attendance" : "Відвідуваність занять"}
          </div>
          <div className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-2">
            {attendanceStats.pct}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {isEn
              ? `Attended ${attendanceStats.present} of ${attendanceStats.total} classes`
              : `Відвідано ${attendanceStats.present} з ${attendanceStats.total} занять`}
          </div>
        </div>

        <div className="academic-card rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {isEn ? "Attestation Status" : "Статус атестації"}
          </div>
          <div
            className={`text-xl font-extrabold mt-2 flex items-center gap-2 ${
              attested ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"
            }`}
          >
            <ShieldCheck className="w-6 h-6" />
            {attested
              ? isEn
                ? "Attested Successfully"
                : "Атестовано успішно"
              : isEn
                ? "Needs Attention"
                : "Потребує уваги"}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isEn ? `Topics graded: ${count}` : `Оцінено тем у журналі: ${count}`}
          </div>
        </div>
      </div>

      {/* Discipline Breakdown */}
      {disciplineBreakdown.length > 0 && (
        <div className="printable-area academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isEn ? "Student Performance by Course" : "Успішність дитини за дисциплінами"}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Current curriculum scores" : "Актуальні бали за програмою"}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {disciplineBreakdown.map((d) => (
              <div
                key={d.subject}
                className="academic-card rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                    {localizeDiscipline(d.subject, state.lang)}
                  </div>
                  <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                    {d.rated > 0 ? `${d.avg} (${d.ects})` : "—"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      d.avg >= 82
                        ? "bg-emerald-600"
                        : d.avg >= 60
                          ? "bg-blue-600"
                          : "bg-amber-500"
                    }`}
                    style={{ width: `${d.rated > 0 ? d.avg : 0}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {isEn ? `Graded: ${d.rated} of ${d.total}` : `Оцінено робіт: ${d.rated} з ${d.total}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grades Table & Tests/Submissions */}
      {student && (
        <div className="printable-area grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {isEn ? "Recent Gradebook Marks" : "Останні оцінки у журналі"}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {isEn ? `${relevantTopics.length} topics` : `${relevantTopics.length} тем`}
              </span>
            </div>
            <div className="overflow-x-auto max-h-72 overflow-y-auto custom-scrollbar">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">{isEn ? "Date" : "Дата"}</th>
                    <th className="px-4 py-2.5">{isEn ? "Topic" : "Тема"}</th>
                    <th className="px-4 py-2.5 text-right">{isEn ? "Score" : "Оцінка"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
                  {relevantTopics.map((t) => {
                    const raw = student.scores[t.id];
                    return (
                      <tr key={t.id} className="academic-row hover:bg-stone-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">
                          {t.date}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                          <div>{t.title}</div>
                          {t.subject && (
                            <div className="text-[11px] font-normal text-slate-500">
                              {localizeDiscipline(t.subject, state.lang)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md font-bold tabular-nums ${getScoreTone(
                              raw
                            )}`}
                          >
                            {formatScoreValue(raw, "100")}
                            {typeof raw === "number" ? ` (${toFiveScale(raw)})` : ""}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {isEn ? "Online Quizzes & Practical Submissions" : "Онлайн-тести та здані практичні роботи"}
              </span>
            </h3>
            <div className="space-y-2.5 text-xs">
              {childTestResults.length === 0 && childSubmissions.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">
                  {isEn
                    ? "No completed quizzes or submitted assignments recorded this semester yet."
                    : "Поки немає зафіксованих тестів або надісланих робіт у цьому семестрі."}
                </p>
              ) : (
                <>
                  {childTestResults.map((r) => (
                    <div
                      key={r.id}
                      className="academic-row flex items-center justify-between rounded-xl border border-stone-200 dark:border-slate-800 px-3.5 py-2.5"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{r.title}</div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {isEn ? "Quiz" : "Тест"} · {localizeDiscipline(r.discipline, state.lang)} ·{" "}
                          {r.completedAt}
                        </div>
                      </div>
                      <span className="font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {r.score} / 100
                      </span>
                    </div>
                  ))}
                  {childSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="academic-row rounded-xl border border-stone-200 dark:border-slate-800 px-3.5 py-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sub.topicTitle}
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            sub.status === "approved"
                              ? "text-emerald-700 dark:text-emerald-400"
                              : sub.status === "revision"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {sub.status === "approved"
                            ? isEn
                              ? `Approved · ${sub.score ?? "—"} pts`
                              : `Зараховано · ${sub.score ?? "—"} б.`
                            : sub.status === "revision"
                              ? isEn
                                ? "Needs Revision"
                                : "На доопрацювання"
                              : isEn
                                ? "Pending Review"
                                : "Очікує перевірки"}
                        </span>
                      </div>
                      {sub.feedback && (
                        <p className="text-slate-500 dark:text-slate-400">
                          {isEn ? "Lecturer Review:" : "Рецензія викладача:"} {sub.feedback}
                        </p>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Academic Calendar Widget */}
      <DashboardCalendarWidget
        title={
          isEn
            ? `Academic Calendar & Consultations (${displayGroup})`
            : `Академічний календар та консультації (${displayGroup})`
        }
        defaultGroupCode={groupCode}
      />

      {/* Messages with Teacher */}
      <div className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          {isEn ? "Messages & Feedback with Lecturer" : "Повідомлення та зворотний зв’язок із викладачем"}
        </h3>

        <form onSubmit={sendMessage} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={
              isEn
                ? "Write a message to the lecturer about studies…"
                : "Напишіть запитання викладачу щодо навчання…"
            }
            className="flex-1 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            {isEn ? "Send" : "Надіслати"}
          </button>
        </form>

        <div className="divide-y divide-stone-200 dark:divide-slate-800">
          {state.parentMessages.map((m) => (
            <div key={m.id} className="academic-row py-3 px-1.5 rounded-lg space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200">{m.sender}</span>
                <span className="text-slate-400 tabular-nums">{m.date}</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{m.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Portaled Official Parent A4 PDF Preview & Print Modal */}
      {pdfPreviewOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="print-modal-backdrop backdrop-fade-in fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setPdfPreviewOpen(false)}
          >
            <div className="print-modal-card modal-fade-in bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-stone-200 dark:border-slate-700 shadow-2xl">
              <div className="no-print px-5 py-3.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold">
                  {isEn
                    ? "Official Parent Academic Report (A4 PDF Preview)"
                    : "Офіційний звіт для батьків (попередній перегляд A4 PDF)"}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{isEn ? "Print / Save as PDF" : "Друкувати / Зберегти PDF"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfPreviewOpen(false)}
                    aria-label={isEn ? "Close" : "Закрити"}
                    className="p-1.5 text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-4 sm:p-6 bg-stone-100 dark:bg-slate-950">
                <OfficialPdfReport
                  variant="parent"
                  lang={state.lang}
                  teacher={activeTeacher}
                  groupCode={groupCode}
                  groupKey={groupKey}
                  subject={relevantTopics[0]?.subject ?? "Загальний курс"}
                  semesterLabel={
                    isEn ? "Fall Semester · 2026–2027" : "Осінній семестр · 2026–2027 н.р."
                  }
                  students={state.studentsData[groupKey] ?? []}
                  selectedStudent={student}
                  topics={relevantTopics}
                  allTopics={relevantTopics}
                  submissions={state.submissions}
                  attendanceSessions={state.attendanceSessions}
                  tests={state.tests}
                  assignments={state.assignments}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
