import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Building2,
  CalendarCheck2,
  Camera,
  Check,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { usePortal } from "../context/PortalContext";
import {
  createStarterTeacherProfile,
  DEFAULT_TEACHER_PROFILE,
  DEFAULT_TEACHER_PROFILE_ID,
} from "../data/initialData";
import type { TeacherProfile } from "../types";
import { compressProfilePhoto } from "../utils/aiClient";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ВП";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0][0] || "") + (parts[1][0] || "")).toUpperCase();
}

export const TeacherProfileView: React.FC = () => {
  const {
    state,
    setConsultModalOpen,
    setActiveTab,
    saveTeacherProfile,
    selectTeacherProfile,
    showToast,
  } = usePortal();

  const isTeacher = state.currentUser?.role === "teacher";
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Collect all teacher profiles (seeded + registered + Firebase)
  const teacherProfilesList = useMemo(() => {
    const map = new Map<string, TeacherProfile>();
    Object.values(state.teacherProfiles ?? {}).forEach((tp) => {
      if (tp && tp.id) map.set(tp.id, tp);
    });
    (state.registeredUsers ?? []).forEach((u) => {
      if (u.role !== "teacher") return;
      const key = String(u.uid || u.id);
      const already =
        map.has(key) ||
        Array.from(map.values()).some(
          (p) =>
            (u.uid && p.ownerUid === u.uid) ||
            p.email.toLowerCase() === u.email.toLowerCase()
        );
      if (!already) {
        map.set(key, createStarterTeacherProfile(u));
      }
    });
    if (map.size === 0) {
      map.set(DEFAULT_TEACHER_PROFILE_ID, DEFAULT_TEACHER_PROFILE);
    }
    return Array.from(map.values());
  }, [state.teacherProfiles, state.registeredUsers]);

  // Identify the logged-in teacher's own profile (if logged in as teacher)
  const ownTeacherProfile = useMemo(() => {
    if (!isTeacher || !state.currentUser) return null;
    const cur = state.currentUser;
    const key = String(cur.uid || cur.id);
    const match = teacherProfilesList.find(
      (p) =>
        p.id === key ||
        (cur.uid && p.ownerUid === cur.uid) ||
        p.email.toLowerCase() === cur.email.toLowerCase()
    );
    return match ?? createStarterTeacherProfile(cur);
  }, [isTeacher, state.currentUser, teacherProfilesList]);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (ownTeacherProfile) return ownTeacherProfile.id;
    return state.activeTeacherProfileId || teacherProfilesList[0]?.id || DEFAULT_TEACHER_PROFILE_ID;
  });

  // Sync selection when a teacher signs in or activeTeacherProfileId changes
  useEffect(() => {
    if (ownTeacherProfile) {
      setSelectedId(ownTeacherProfile.id);
    } else if (
      state.activeTeacherProfileId &&
      teacherProfilesList.some((p) => p.id === state.activeTeacherProfileId)
    ) {
      setSelectedId(state.activeTeacherProfileId);
    }
  }, [ownTeacherProfile?.id, state.activeTeacherProfileId, teacherProfilesList]);

  const selectedProfile = useMemo(() => {
    return (
      teacherProfilesList.find((p) => p.id === selectedId) ??
      ownTeacherProfile ??
      teacherProfilesList[0] ??
      DEFAULT_TEACHER_PROFILE
    );
  }, [teacherProfilesList, selectedId, ownTeacherProfile]);

  const canEditSelected = Boolean(
    isTeacher && ownTeacherProfile && selectedProfile.id === ownTeacherProfile.id
  );

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [newDiscipline, setNewDiscipline] = useState("");
  const [showUrlField, setShowUrlField] = useState(false);
  const [draft, setDraft] = useState<TeacherProfile>(selectedProfile);

  useEffect(() => {
    setImgError(false);
    if (!editing) {
      setDraft(selectedProfile);
    }
  }, [selectedProfile, editing]);

  const startEditing = () => {
    setDraft({
      ...selectedProfile,
      disciplines: [...(selectedProfile.disciplines || [])],
    });
    setNewDiscipline("");
    setShowUrlField(false);
    setImgError(false);
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setDraft(selectedProfile);
    setNewDiscipline("");
    setImgError(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await compressProfilePhoto(file);
      setDraft((prev) => ({ ...prev, photoUrl: dataUrl }));
      setImgError(false);
      const kb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
      showToast(`Фото підготовлено (${kb} КБ). Натисніть «Зберегти профіль»`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Помилка обробки фото", "error");
    } finally {
      setPhotoBusy(false);
    }
  };

  const addDiscipline = () => {
    const clean = newDiscipline.trim();
    if (!clean) return;
    if (draft.disciplines.length >= 15) {
      showToast("Максимум 15 дисциплін у профілі", "error");
      return;
    }
    if (draft.disciplines.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setNewDiscipline("");
      return;
    }
    setDraft((prev) => ({
      ...prev,
      disciplines: [...prev.disciplines, clean],
    }));
    setNewDiscipline("");
  };

  const removeDiscipline = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      disciplines: prev.disciplines.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.name.trim().length < 2) {
      showToast("Вкажіть ПІБ викладача", "error");
      return;
    }
    if (!draft.email.trim()) {
      showToast("Вкажіть контактну електронну пошту", "error");
      return;
    }
    const cleanDisciplines = draft.disciplines.map((d) => d.trim()).filter(Boolean);
    if (cleanDisciplines.length === 0) {
      showToast("Додайте хоча б одну дисципліну", "error");
      return;
    }

    setSaving(true);
    try {
      await saveTeacherProfile({
        ...draft,
        ownerUid: draft.ownerUid || state.currentUser?.uid,
        disciplines: cleanDisciplines,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const activePhoto = editing ? draft.photoUrl : selectedProfile.photoUrl;
  const activeName = editing ? draft.name : selectedProfile.name;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Faculty Directory & Self-Profile Switcher */}
      <section className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Викладачі кафедри та циклової комісії
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Профілі викладачів ({teacherProfilesList.length})
            </h2>
          </div>

          {isTeacher && ownTeacherProfile && (
            <div className="flex flex-wrap items-center gap-2">
              {selectedProfile.id !== ownTeacherProfile.id ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setSelectedId(ownTeacherProfile.id);
                    selectTeacherProfile(ownTeacherProfile.id);
                  }}
                  className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Мій профіль викладача</span>
                </button>
              ) : !editing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="academic-btn px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Редагувати свій профіль і фото</span>
                </button>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1 custom-scrollbar">
          {teacherProfilesList.map((tp) => {
            const isSelected = tp.id === selectedProfile.id;
            const isMine = Boolean(ownTeacherProfile && tp.id === ownTeacherProfile.id);
            return (
              <button
                key={tp.id}
                type="button"
                onClick={() => {
                  if (editing && tp.id !== selectedProfile.id) {
                    setEditing(false);
                  }
                  setSelectedId(tp.id);
                  selectTeacherProfile(tp.id);
                }}
                className={`academic-card flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left shrink-0 min-w-[220px] max-w-[280px] ${
                  isSelected
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-amber-400"
                    : "border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-stone-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {tp.photoUrl ? (
                    <img
                      src={tp.photoUrl}
                      alt={tp.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xs font-bold text-blue-700 dark:text-amber-300">
                      {getInitials(tp.name)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {tp.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isMine ? "Ваш профіль" : tp.position}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Edit Mode Form (Self-Only for Current Teacher) */}
      <div
        key={`${selectedProfile.id}-${editing ? "edit" : "view"}`}
        className="subtab-fade-in space-y-6"
      >
      {editing && canEditSelected ? (
        <form
          onSubmit={handleSave}
          className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-amber-300">
                Особистий кабінет викладача
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                Редагування інформації та фото
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelEditing}
                className="academic-btn px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>Скасувати</span>
              </button>
              <button
                type="submit"
                disabled={saving || photoBusy}
                className="academic-btn px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? "Збереження…" : "Зберегти профіль"}</span>
              </button>
            </div>
          </div>

          {/* Photo & Core Info Row */}
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex flex-col items-center md:items-start gap-3 shrink-0">
              <div className="w-44 h-52 rounded-2xl overflow-hidden border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 flex items-center justify-center relative">
                {activePhoto && !imgError ? (
                  <img
                    src={activePhoto}
                    alt={activeName || "Фото викладача"}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <span className="text-4xl font-extrabold text-blue-700 dark:text-amber-300">
                    {getInitials(activeName)}
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2 w-44">
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{photoBusy ? "Обробка…" : "Завантажити фото"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowUrlField((v) => !v)}
                  className="w-full px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Link2 className="w-3 h-3" />
                  <span>Вказати URL фото</span>
                </button>

                {draft.photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, photoUrl: "" }));
                      setImgError(false);
                    }}
                    className="w-full px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Прибрати фото</span>
                  </button>
                )}
              </div>

              {showUrlField && (
                <div className="w-44">
                  <input
                    type="text"
                    value={draft.photoUrl?.startsWith("data:") ? "" : draft.photoUrl || ""}
                    onChange={(e) => {
                      setImgError(false);
                      setDraft((prev) => ({ ...prev, photoUrl: e.target.value }));
                    }}
                    placeholder="https://… або /assets/…"
                    className="w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Прізвище, ім’я, по батькові *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Наприклад: Іваненко Олена Василівна"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Посада / категорія
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={draft.position}
                  onChange={(e) => setDraft((prev) => ({ ...prev, position: e.target.value }))}
                  placeholder="Викладач вищої категорії"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Електронна пошта *
                </label>
                <input
                  type="email"
                  required
                  maxLength={200}
                  value={draft.email}
                  onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="name@stryi-college.edu.ua"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Циклова комісія / підрозділ
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.department}
                  onChange={(e) => setDraft((prev) => ({ ...prev, department: e.target.value }))}
                  placeholder="Циклова комісія комп’ютерних дисциплін"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Локація / кабінет
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.location}
                  onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="м. Стрий, вул. Львівська, 169 · Кабінет №58"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Про викладача (біографія та напрями роботи)
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={draft.bio}
                  onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Освіта та підвищення кваліфікації
              </label>
              <textarea
                rows={4}
                maxLength={1500}
                value={draft.education}
                onChange={(e) => setDraft((prev) => ({ ...prev, education: e.target.value }))}
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300">
                Дисципліни, що викладаються ({draft.disciplines.length}/15)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={140}
                  value={newDiscipline}
                  onChange={(e) => setNewDiscipline(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addDiscipline();
                    }
                  }}
                  placeholder="Додати дисципліну…"
                  className="flex-1 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={addDiscipline}
                  className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Додати</span>
                </button>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                {draft.disciplines.map((disc, idx) => (
                  <div
                    key={`${disc}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950"
                  >
                    <input
                      type="text"
                      value={disc}
                      maxLength={140}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          disciplines: prev.disciplines.map((item, i) => (i === idx ? val : item)),
                        }));
                      }}
                      className="flex-1 bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeDiscipline(idx)}
                      aria-label={`Видалити ${disc}`}
                      className="text-slate-400 hover:text-rose-600 p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Консультаційні години та формат зустрічей
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={draft.consultationHours}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, consultationHours: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </form>
      ) : (
        /* Editorial Read-Only View (with Self-Edit Entry Point for Owner Teacher) */
        <>
          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
              <div className="relative group shrink-0">
                <div className="w-44 h-52 rounded-2xl overflow-hidden border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 flex items-center justify-center">
                  {selectedProfile.photoUrl && !imgError ? (
                    <img
                      src={selectedProfile.photoUrl}
                      alt={selectedProfile.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <span className="text-4xl font-extrabold text-blue-700 dark:text-amber-300">
                      {getInitials(selectedProfile.name)}
                    </span>
                  )}
                </div>
                {canEditSelected && (
                  <button
                    type="button"
                    onClick={startEditing}
                    title="Змінити власне фото або інформацію"
                    className="mt-2 w-full px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 hover:border-blue-600 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5 text-blue-700 dark:text-amber-300" />
                    <span>Змінити фото</span>
                  </button>
                )}
              </div>

              <div className="flex-1 text-center md:text-left space-y-3">
                <div className="flex flex-wrap items-center justify-center md:justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    {selectedProfile.position} · {selectedProfile.department}
                  </p>
                </div>

                <h2 className="font-display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
                  {selectedProfile.name}
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedProfile.bio}
                </p>

                <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span>{selectedProfile.location}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span>{selectedProfile.email}</span>
                  </span>
                </div>

                <div className="pt-3 flex flex-wrap justify-center md:justify-start gap-3">
                  {canEditSelected && (
                    <button
                      type="button"
                      onClick={startEditing}
                      className="academic-btn px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap"
                    >
                      <Pencil className="w-4 h-4" />
                      <span>Редагувати свій профіль</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConsultModalOpen(true)}
                    className={`academic-btn px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap ${
                      canEditSelected
                        ? "border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800"
                        : "bg-blue-700 hover:bg-blue-800 text-white"
                    }`}
                  >
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>Записатися на консультацію</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("plans")}
                    className="academic-btn px-4 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Навчальні програми
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                <span>Освіта та кваліфікація</span>
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedProfile.education}
              </p>
            </div>

            <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                <span>Дисципліни, що викладаються</span>
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {selectedProfile.disciplines.map((disc, idx) => (
                  <li key={`${disc}-${idx}`} className="flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-700 dark:bg-amber-400 shrink-0" />
                    <span>{disc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="academic-panel rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-start gap-3">
            <Building2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">
                Консультаційні години ({selectedProfile.location}):
              </strong>{" "}
              {selectedProfile.consultationHours}
            </div>
          </div>
        </>
      )}
      </div>
    </div>
  );
};
