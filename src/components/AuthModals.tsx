import React, { useState } from "react";
import { Cloud, Eye, EyeOff, MessageSquare, UserPlus, X } from "lucide-react";
import { ACCOUNTS, resolveActiveTeacherProfile } from "../data/initialData";
import { usePortal } from "../context/PortalContext";
import type { UserAccount } from "../types";

export function AuthModals() {
  const {
    state,
    authModalOpen,
    setAuthModalOpen,
    registerModalOpen,
    setRegisterModalOpen,
    consultModalOpen,
    setConsultModalOpen,
    quickLogin,
    loginAs,
    registerUser,
    sendConsultationRequest,
    showToast,
    signInWithGoogle,
    cloudBusy,
    firebaseUid,
  } = usePortal();

  const [loginRole, setLoginRole] = useState<"teacher" | "student" | "parent">("teacher");
  const [loginEmail, setLoginEmail] = useState(ACCOUNTS.teacher.email);
  const [loginPass, setLoginPass] = useState("password123");
  const [showPass, setShowPass] = useState(false);

  // Registration state
  const [regRole, setRegRole] = useState<"student" | "parent" | "teacher">("student");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regGroup, setRegGroup] = useState("K-31");
  const [regChildId, setRegChildId] = useState<number>(105);
  const [regDept, setRegDept] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regPass2, setRegPass2] = useState("");
  const [regAgree, setRegAgree] = useState(false);
  const [regError, setRegError] = useState("");

  // Consultation state
  const [consultDate, setConsultDate] = useState(new Date().toISOString().slice(0, 10));
  const [consultFormat, setConsultFormat] = useState("Офлайн (Каб. 58)");
  const [consultTopic, setConsultTopic] = useState("");

  const isEn = state.lang === "en";

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = loginEmail.trim().toLowerCase();
    const regUser = state.registeredUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (regUser) {
      if (regUser.password && regUser.password !== loginPass) {
        showToast(isEn ? "Incorrect password" : "Невірний пароль", "error");
        return;
      }
      loginAs(regUser);
      return;
    }
    const demoKey = (Object.keys(ACCOUNTS) as Array<"teacher" | "student" | "parent">).find(
      (k) => ACCOUNTS[k].email.toLowerCase() === cleanEmail
    );
    quickLogin(demoKey ?? loginRole);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = regName.trim().replace(/\s+/g, " ");
    const cleanEmail = regEmail.trim().toLowerCase();
    if (cleanName.split(" ").length < 2) {
      setRegError(isEn ? "Enter at least last name and first name." : "Вкажіть щонайменше прізвище та ім’я.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRegError(isEn ? "Enter a valid email address." : "Введіть коректну електронну пошту.");
      return;
    }
    if (regPass.length < 6) {
      setRegError(isEn ? "Password must be at least 6 characters." : "Пароль має містити щонайменше 6 символів.");
      return;
    }
    if (regPass !== regPass2) {
      setRegError(isEn ? "Passwords do not match." : "Паролі не збігаються.");
      return;
    }
    if (!regAgree) {
      setRegError(
        isEn
          ? "Consent to store academic data in the portal is required."
          : "Потрібна згода на обробку даних у межах навчального порталу."
      );
      return;
    }
    const exists =
      Object.values(ACCOUNTS).some((a) => a.email.toLowerCase() === cleanEmail) ||
      state.registeredUsers.some((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) {
      setRegError(isEn ? "An account with this email already exists." : "Акаунт із такою поштою вже існує.");
      return;
    }

    const parts = cleanName.split(" ");
    const avatar = ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
    const allStudents = Object.values(state.studentsData).flat();
    const selectedChild = allStudents.find((s) => s.id === regChildId);
    const groupInfo = state.groups.find((g) => g.key === regGroup);
    const groupList = state.studentsData[regGroup] ?? [];

    const newUser: UserAccount = {
      id: regRole === "student" ? Date.now() : `u-${Date.now()}`,
      email: cleanEmail,
      name: cleanName,
      password: regPass,
      role: regRole,
      roleLabel: regRole === "student" ? "Студент" : regRole === "parent" ? "Батьки" : "Викладач",
      avatar,
      ...(regRole === "student"
        ? {
            group: regGroup,
            book: `${(groupInfo?.code || regGroup).replace(/\s+/g, "")}${String(
              groupList.length + 1
            ).padStart(2, "0")}`,
          }
        : {}),
      ...(regRole === "parent"
        ? {
            studentId: regChildId,
            studentName: selectedChild?.name ?? "",
          }
        : {}),
      ...(regRole === "teacher" ? { department: regDept.trim() } : {}),
    };

    setRegError("");
    registerUser(newUser, regRole === "student" ? regGroup : undefined);
    setRegName("");
    setRegEmail("");
    setRegPass("");
    setRegPass2("");
    setRegAgree(false);
  };

  return (
    <>
      {authModalOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setAuthModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {isEn ? "Portal Sign-In" : "Авторизація в порталі"}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isEn
                    ? "Firebase cloud sync or local demo workspace"
                    : "Хмарна синхронізація Firebase або локальний демо-перегляд"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label={isEn ? "Close" : "Закрити"}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl gap-1 text-xs font-bold">
              {(["teacher", "student", "parent"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setLoginRole(r);
                    setLoginEmail(ACCOUNTS[r].email);
                  }}
                  className={`academic-tab-btn py-2 rounded-lg ${
                    loginRole === r
                      ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-white shadow-xs ring-1 ring-stone-900/5 dark:ring-white/10"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {r === "teacher"
                    ? isEn
                      ? "Lecturer"
                      : "Викладач"
                    : r === "student"
                      ? isEn
                        ? "Student"
                        : "Студент"
                      : isEn
                        ? "Parent"
                        : "Батьки"}
                </button>
              ))}
            </div>

            {/* Google Cloud Sign-In */}
            <button
              type="button"
              disabled={cloudBusy}
              onClick={() => void signInWithGoogle(loginRole)}
              className="academic-btn w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-600 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <Cloud className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>
                {firebaseUid
                  ? isEn
                    ? "Refresh Google Sign-In (Firebase)"
                    : "Оновити вхід через Google (Firebase)"
                  : cloudBusy
                    ? isEn
                      ? "Connecting to Google…"
                      : "Підключення до Google…"
                    : isEn
                      ? "Sign in with Google (Cloud Sync)"
                      : "Увійти через Google (Хмарний запис)"}
              </span>
            </button>

            <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs pt-1">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Email address" : "Електронна пошта"}
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Password" : "Пароль"}
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400"
                    aria-label={isEn ? "Toggle password" : "Показати пароль"}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition-colors"
              >
                {isEn ? "Sign in to Workspace" : "Увійти у кабінет"}
              </button>
            </form>

            <div className="text-center text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "No account yet?" : "Немає акаунта?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  setRegisterModalOpen(true);
                }}
                className="font-bold text-blue-700 dark:text-amber-400 hover:underline"
              >
                {isEn ? "Create account" : "Зареєструватися"}
              </button>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
                {isEn ? "Quick Demo Access" : "Швидкий демо-вхід для ознайомлення"}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => quickLogin("teacher")}
                  className="academic-btn py-2 rounded-xl bg-amber-100 dark:bg-amber-400 text-amber-900 dark:text-slate-950 hover:bg-amber-200"
                >
                  {isEn ? "Lecturer" : "Викладач"}
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin("student")}
                  className="academic-btn py-2 rounded-xl bg-blue-700 text-white hover:bg-blue-800"
                >
                  {isEn ? "Student" : "Студент"}
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin("parent")}
                  className="academic-btn py-2 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800"
                >
                  {isEn ? "Parent" : "Батьки"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {registerModalOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRegisterModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-700 dark:text-amber-400" />
                <span>{isEn ? "Portal Registration" : "Реєстрація в порталі"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setRegisterModalOpen(false)}
                aria-label={isEn ? "Close" : "Закрити"}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl gap-1 text-xs font-bold">
              {(["student", "parent", "teacher"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegRole(r)}
                  className={`academic-tab-btn py-2 rounded-lg ${
                    regRole === r
                      ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-white shadow-xs ring-1 ring-stone-900/5 dark:ring-white/10"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {r === "student"
                    ? isEn
                      ? "Student"
                      : "Студент"
                    : r === "parent"
                      ? isEn
                        ? "Parent"
                        : "Батьки"
                      : isEn
                        ? "Lecturer"
                        : "Викладач"}
                </button>
              ))}
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Full Name" : "ПІБ"}
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={isEn ? "Last First Middle Name" : "Прізвище Ім’я По батькові"}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Email address" : "Електронна пошта"}
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              {regRole === "student" && (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {isEn ? "Study Group" : "Навчальна група"}
                  </label>
                  <select
                    value={regGroup}
                    onChange={(e) => setRegGroup(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                  >
                    {state.groups.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {regRole === "parent" && (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {isEn ? "Student" : "Студент (дитина)"}
                  </label>
                  <select
                    value={regChildId}
                    onChange={(e) => setRegChildId(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                  >
                    {state.groups.map((g) => (
                      <optgroup key={g.key} label={g.name}>
                        {(state.studentsData[g.key] ?? []).map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              )}

              {regRole === "teacher" && (
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {isEn ? "Discipline / Department" : "Дисципліна / комісія"}
                  </label>
                  <input
                    type="text"
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    placeholder={isEn ? "e.g., Computer Science & Databases" : "Наприклад: Інформатика та БД"}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {isEn ? "Password (min 6)" : "Пароль (мін. 6)"}
                  </label>
                  <input
                    type="password"
                    value={regPass}
                    onChange={(e) => setRegPass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                    {isEn ? "Confirm Password" : "Повторіть пароль"}
                  </label>
                  <input
                    type="password"
                    value={regPass2}
                    onChange={(e) => setRegPass2(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regAgree}
                  onChange={(e) => setRegAgree(e.target.checked)}
                  className="mt-0.5 accent-blue-700"
                />
                <span>
                  {isEn
                    ? "I consent to storing academic records within the portal"
                    : "Погоджуюсь зі збереженням навчальних даних у межах порталу"}
                </span>
              </label>

              {regError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-semibold">
                  {regError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl"
              >
                {isEn ? "Register" : "Зареєструватися"}
              </button>
            </form>
          </div>
        </div>
      )}

      {consultModalOpen && (
        <div
          className="backdrop-fade-in fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConsultModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!consultTopic.trim()) return;
              sendConsultationRequest(consultDate, consultFormat, consultTopic.trim());
              setConsultTopic("");
            }}
            className="modal-fade-in bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-700 dark:text-amber-400" />
                <span>{isEn ? "Request Consultation" : "Запит на консультацію"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setConsultModalOpen(false)}
                aria-label={isEn ? "Close" : "Закрити"}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
              <div>
                {isEn ? "Lecturer:" : "Викладач:"}{" "}
                <strong className="text-slate-900 dark:text-white">
                  {resolveActiveTeacherProfile(state).name}
                </strong>
              </div>
              <div>
                {isEn ? "Office Hours:" : "Консультаційні години:"}{" "}
                <strong className="text-slate-900 dark:text-white">
                  {resolveActiveTeacherProfile(state).consultationHours}
                </strong>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const slots: Array<{ label: string; iso: string }> = [];
                  const d = new Date();
                  for (let i = 0; i < 21 && slots.length < 3; i++) {
                    const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
                    const dow = candidate.getDay(); // 2 = Tue, 4 = Thu
                    if (dow === 2 || dow === 4) {
                      const y = candidate.getFullYear();
                      const m = String(candidate.getMonth() + 1).padStart(2, "0");
                      const day = String(candidate.getDate()).padStart(2, "0");
                      slots.push({
                        label: `${dow === 2 ? (isEn ? "Tue" : "Вт") : isEn ? "Thu" : "Чт"} · ${day}.${m}`,
                        iso: `${y}-${m}-${day}`,
                      });
                    }
                  }
                  return slots;
                })().map((slot) => (
                  <button
                    key={slot.iso}
                    type="button"
                    onClick={() => setConsultDate(slot.iso)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                      consultDate === slot.iso
                        ? "bg-blue-700 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Preferred Date" : "Бажана дата"}
                </label>
                <input
                  type="date"
                  required
                  value={consultDate}
                  onChange={(e) => setConsultDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  {isEn ? "Format" : "Формат"}
                </label>
                <select
                  value={consultFormat}
                  onChange={(e) => setConsultFormat(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="Офлайн (Каб. 58)">{isEn ? "In-person (Lab #58)" : "Офлайн (Каб. 58)"}</option>
                  <option value="Онлайн (Google Meet)">{isEn ? "Online (Google Meet)" : "Онлайн (Google Meet)"}</option>
                  <option value="Телефоном">{isEn ? "Phone" : "Телефоном"}</option>
                </select>
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                {isEn ? "Topic or Question" : "Тема або запитання"}
              </label>
              <textarea
                required
                rows={3}
                value={consultTopic}
                onChange={(e) => setConsultTopic(e.target.value)}
                placeholder={
                  isEn
                    ? "e.g., exam prep, progress check, lab assignment…"
                    : "Наприклад: підготовка до МКР, успішність, лабораторна робота…"
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConsultModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                {isEn ? "Cancel" : "Скасувати"}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
              >
                {isEn ? "Send Request" : "Надіслати запит"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
