import React, { useMemo, useState } from "react";
import { Award, Printer } from "lucide-react";
import { usePortal } from "../context/PortalContext";
import { resolveActiveTeacherProfile } from "../data/initialData";
import { localizeDiscipline, localizeGroupLabel } from "../i18n/translations";
import { computeStudentAverage, getEctsGrade } from "../utils/grades";

const DEFAULT_REASON_UA =
  "за відмінні успіхи у вивченні WEB-технологій, високу культуру коду та активну участь у житті Кабінету №58";
const DEFAULT_REASON_EN =
  "for outstanding excellence in Web Technologies, exemplary code quality, and active leadership in Lab #58";

export const CertificatesView: React.FC = () => {
  const { state } = usePortal();
  const isEn = state.lang === "en";
  const activeTeacher = resolveActiveTeacherProfile(state);

  const allStudents = useMemo(() => {
    const list: Array<{ id: number; name: string; groupCode: string; avg: number }> = [];
    for (const [gKey, arr] of Object.entries(state.studentsData)) {
      const gCode = state.groups.find((g) => g.key === gKey)?.code ?? gKey;
      for (const st of arr) {
        const { avg } = computeStudentAverage(st);
        list.push({ id: st.id, name: st.name, groupCode: gCode, avg });
      }
    }
    return list;
  }, [state.studentsData, state.groups]);

  const [selectedId, setSelectedId] = useState<number>(allStudents[0]?.id ?? 105);
  const [customReason, setCustomReason] = useState<string | null>(null);
  const [certDate, setCertDate] = useState(new Date().toISOString().slice(0, 10));

  const reason = customReason ?? (isEn ? DEFAULT_REASON_EN : DEFAULT_REASON_UA);

  const selectedStudent =
    allStudents.find((s) => s.id === selectedId) ??
    allStudents[0] ?? { id: 105, name: "Петренко Артем Володимирович", groupCode: "К-31", avg: 92 };

  const ects = getEctsGrade(selectedStudent.avg);
  const displayGroup = localizeGroupLabel(selectedStudent.groupCode, state.lang);

  return (
    <div className="space-y-6">
      <div className="no-print academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5 tracking-tight">
              <Award className="w-6 h-6 text-amber-500" />
              {isEn ? "Honors Certificates Generator" : "Генератор почесних грамот і сертифікатів"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isEn
                ? "Select a student, customize the citation, and print a formal PDF certificate."
                : "Оберіть студента, налаштуйте формулювання та надрукуйте офіційну грамоту у PDF."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="academic-btn px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            {isEn ? "Print Certificate" : "Друкувати грамоту"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              {isEn ? "Student" : "Студент"}
            </label>
            <select
              value={selectedStudent.id}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({localizeGroupLabel(s.groupCode, state.lang)} · {s.avg}{" "}
                  {isEn ? "pts" : "б."})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              {isEn ? "Award Date" : "Дата вручення"}
            </label>
            <input
              type="date"
              value={certDate}
              onChange={(e) => setCertDate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              {isEn ? "Award Citation" : "Формулювання нагородження"}
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setCustomReason(e.target.value)}
              className="w-full rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Honor Certificate Sheet (Preserves classical ivory/gold styling for print) */}
      <div
        key={selectedStudent.id}
        className="subtab-fade-in printable-area max-w-4xl mx-auto rounded-2xl border-8 border-double border-amber-500 bg-[#fffaf0] text-slate-900 p-10 md:p-14 shadow-md text-center space-y-6 relative overflow-hidden"
      >
        <div className="w-full h-2 rounded-full bg-gradient-to-r from-blue-700 via-blue-600 to-amber-400" />

        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-900">
            {isEn ? "Stryi Vocational College of LNUP" : "ВСП «Стрийський фаховий коледж ЛНУП»"}
          </p>
          <p className="text-xs text-slate-600">
            {localizeDiscipline(activeTeacher.department, state.lang)} ·{" "}
            {localizeDiscipline(activeTeacher.location, state.lang)}
          </p>
        </div>

        <h3 className="text-4xl md:text-5xl font-serif font-extrabold tracking-widest text-amber-700 uppercase">
          {isEn ? "Certificate of Honor" : "Грамота"}
        </h3>

        <p className="text-sm uppercase tracking-widest text-slate-600">
          {isEn ? "Awarded to" : "Нагороджується"}
        </p>

        <div className="text-2xl md:text-3xl font-serif font-bold text-blue-950 border-b-2 border-amber-400/70 pb-3 max-w-xl mx-auto">
          {selectedStudent.name}
        </div>

        <p className="text-base text-slate-700 max-w-2xl mx-auto leading-relaxed">
          {isEn ? (
            <>
              student of academic group <strong>{displayGroup}</strong> — {reason}.
            </>
          ) : (
            <>
              студент(ка) навчальної групи <strong>{displayGroup}</strong> — {reason}.
            </>
          )}
        </p>

        <div className="inline-flex items-center gap-4 px-6 py-2.5 rounded-lg border border-amber-400/70 bg-amber-50/70 text-sm font-bold text-slate-800 tabular-nums">
          <span>
            {isEn ? `Final Score: ${selectedStudent.avg} / 100` : `Підсумковий рейтинг: ${selectedStudent.avg} / 100`}
          </span>
          <span>·</span>
          <span>{isEn ? `ECTS Grade: ${ects.fullText}` : `Рівень ECTS: ${ects.fullText}`}</span>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-700 max-w-2xl mx-auto">
          <div className="text-left">
            <div className="font-bold">
              {isEn ? "Lecturer" : activeTeacher.position}
            </div>
            <div className="text-xs text-slate-500 mt-1">{activeTeacher.name}</div>
          </div>
          <div className="w-20 h-20 rounded-full border-2 border-dashed border-blue-800/50 flex items-center justify-center text-[10px] font-bold uppercase text-blue-900/70">
            {isEn ? "Seal Lab #58" : "Печатка К-58"}
          </div>
          <div className="text-right tabular-nums">
            <div className="font-bold">{isEn ? "Stryi, Ukraine" : "м. Стрий"}</div>
            <div className="text-xs text-slate-500 mt-1">{certDate}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
