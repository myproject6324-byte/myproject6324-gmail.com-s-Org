import { MotionConfig } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { LoginScreen } from './components/LoginScreen';
import { StudentPortal } from './components/StudentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { t } from './i18n/translations';
import { supabase } from './lib/supabase';
import {
  authenticateUser,
  buildAcademicYearOption,
  loadLocalAcademicYears,
  loadLocalAnnouncements,
  loadLocalAttendance,
  loadLocalExamTimetable,
  loadLocalResults,
  loadLocalSubjects,
  loadLocalUsers,
  loadLocalWeeklyTimetable,
  persistResultUpsert,
  saveLocalAcademicYears,
  saveLocalAnnouncements,
  saveLocalAttendance,
  saveLocalExamTimetable,
  saveLocalSubjects,
  saveLocalUsers,
  saveLocalWeeklyTimetable,
} from './services/academicService';
import {
  AcademicYearOption,
  AttendanceRecord,
  ExamScheduleItem,
  Language,
  ScheduleSlot,
  SchoolAnnouncement,
  SubjectDefinition,
  SubjectResult,
  UserProfile,
  UserRole,
} from './types/academic';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [users, setUsers] = useState<UserProfile[]>(() => loadLocalUsers());
  const [subjects, setSubjects] = useState<SubjectDefinition[]>(() => loadLocalSubjects());
  const [results, setResults] = useState<SubjectResult[]>(() => loadLocalResults());
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => loadLocalAttendance());
  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>(() =>
    loadLocalAnnouncements()
  );
  const [weeklyTimetable, setWeeklyTimetable] = useState<ScheduleSlot[]>(() =>
    loadLocalWeeklyTimetable()
  );
  const [examTimetable, setExamTimetable] = useState<ExamScheduleItem[]>(() =>
    loadLocalExamTimetable()
  );
  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>(() =>
    loadLocalAcademicYears()
  );
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Cross-tab synchronization so changes made by Teacher/Admin reflect live in Student tabs
  useEffect(() => {
    const syncAll = () => {
      setUsers(loadLocalUsers());
      setSubjects(loadLocalSubjects());
      setResults(loadLocalResults());
      setAttendance(loadLocalAttendance());
      setAnnouncements(loadLocalAnnouncements());
      setWeeklyTimetable(loadLocalWeeklyTimetable());
      setExamTimetable(loadLocalExamTimetable());
      setAcademicYears(loadLocalAcademicYears());
    };
    window.addEventListener('storage', syncAll);
    return () => window.removeEventListener('storage', syncAll);
  }, []);

  const handleLogin = async (
    identifier: string,
    password: string,
    role: UserRole
  ): Promise<{ ok: boolean; errorMessage?: string }> => {
    const { user, errorCode } = await authenticateUser(
      identifier,
      password,
      role,
      users
    );
    if (!user) {
      return {
        ok: false,
        errorMessage:
          errorCode === 'inactive'
            ? t(lang, 'accountInactive')
            : t(lang, 'invalidCredentials'),
      };
    }
    setCurrentUser(user);
    return { ok: true };
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
  };

  const handleSaveResults = async (updated: SubjectResult[]) => {
    const next = await persistResultUpsert(updated, results);
    setResults(next);
  };

  const handleAddSubject = (subject: SubjectDefinition) => {
    const next = [...subjects, subject];
    setSubjects(next);
    saveLocalSubjects(next);
  };

  const handleDeleteSubject = (subjectId: string) => {
    const next = subjects.filter((s) => s.id !== subjectId);
    setSubjects(next);
    saveLocalSubjects(next);
  };

  const handleSaveAttendance = (updatedRecords: AttendanceRecord[]) => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of attendance) {
      map.set(`${r.studentId}::${r.semester}::${r.academicYear ?? '2019'}`, r);
    }
    for (const r of updatedRecords) {
      const year = r.academicYear ?? '2019';
      map.set(`${r.studentId}::${r.semester}::${year}`, { ...r, academicYear: year });
    }
    const next = Array.from(map.values());
    setAttendance(next);
    saveLocalAttendance(next);
  };

  const handleAddAcademicYear = (yearCodeInput: string) => {
    const clean = yearCodeInput.trim().replace(/[^0-9]/g, '');
    if (!clean) return;
    if (academicYears.some((y) => y.code === clean)) return;
    const nextYear = buildAcademicYearOption(clean, false);
    const next = [...academicYears, nextYear].sort((a, b) => Number(a.code) - Number(b.code));
    setAcademicYears(next);
    saveLocalAcademicYears(next);
  };

  const handleSetDefaultAcademicYear = (yearCode: string) => {
    const next = academicYears.map((y) => ({
      ...y,
      isDefault: y.code === yearCode,
    }));
    setAcademicYears(next);
    saveLocalAcademicYears(next);
  };

  const handleAddScheduleSlot = (slot: ScheduleSlot) => {
    const next = [...weeklyTimetable, slot];
    setWeeklyTimetable(next);
    saveLocalWeeklyTimetable(next);
  };

  const handleDeleteScheduleSlot = (id: string) => {
    const next = weeklyTimetable.filter((s) => s.id !== id);
    setWeeklyTimetable(next);
    saveLocalWeeklyTimetable(next);
  };

  const handleAddExamSlot = (exam: ExamScheduleItem) => {
    const next = [...examTimetable, exam];
    setExamTimetable(next);
    saveLocalExamTimetable(next);
  };

  const handleDeleteExamSlot = (id: string) => {
    const next = examTimetable.filter((e) => e.id !== id);
    setExamTimetable(next);
    saveLocalExamTimetable(next);
  };

  const handleAddUser = (newUser: UserProfile) => {
    const nextUsers = [newUser, ...users];
    setUsers(nextUsers);
    saveLocalUsers(nextUsers);
  };

  const handleDeleteUser = (userId: string) => {
    const nextUsers = users.filter((u) => u.id !== userId);
    setUsers(nextUsers);
    saveLocalUsers(nextUsers);
  };

  const handleToggleUserStatus = (userId: string) => {
    const nextUsers: UserProfile[] = users.map((u) =>
      u.id === userId
        ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' }
        : u
    );
    setUsers(nextUsers);
    saveLocalUsers(nextUsers);
  };

  const handleUpdateUserCredentials = (
    userId: string,
    newUserIdCode: string,
    newPassword: string
  ) => {
    const trimmedId = newUserIdCode.trim();
    const nextUsers: UserProfile[] = users.map((u) =>
      u.id === userId
        ? { ...u, userIdCode: trimmedId || u.userIdCode, password: newPassword }
        : u
    );
    setUsers(nextUsers);
    saveLocalUsers(nextUsers);
    if (currentUser?.id === userId) {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              userIdCode: trimmedId || prev.userIdCode,
              password: newPassword,
            }
          : prev
      );
    }
  };

  const handleAddAnnouncement = (notice: SchoolAnnouncement) => {
    const next = [notice, ...announcements];
    setAnnouncements(next);
    saveLocalAnnouncements(next);
  };

  const handleDeleteAnnouncement = (id: string) => {
    const next = announcements.filter((a) => a.id !== id);
    setAnnouncements(next);
    saveLocalAnnouncements(next);
  };

  const activeDefaultYear =
    academicYears.find((y) => y.isDefault) ?? academicYears[0];

  return (
    <MotionConfig reducedMotion="user">
      {!currentUser ? (
        <LoginScreen
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((prev) => !prev)}
          onLogin={handleLogin}
          activeYear={activeDefaultYear}
        />
      ) : currentUser.role === 'student' ? (
        <StudentPortal
          student={currentUser}
          allUsers={users}
          allResults={results}
          allSubjects={subjects}
          allAttendance={attendance}
          announcements={announcements}
          weeklyTimetable={weeklyTimetable}
          examTimetable={examTimetable}
          academicYears={academicYears}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((prev) => !prev)}
          onSignOut={handleSignOut}
        />
      ) : currentUser.role === 'teacher' ? (
        <TeacherPortal
          teacher={currentUser}
          allUsers={users}
          allResults={results}
          allSubjects={subjects}
          allAttendance={attendance}
          announcements={announcements}
          weeklyTimetable={weeklyTimetable}
          examTimetable={examTimetable}
          academicYears={academicYears}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((prev) => !prev)}
          onSignOut={handleSignOut}
          onSaveResults={handleSaveResults}
          onAddSubject={handleAddSubject}
          onDeleteSubject={handleDeleteSubject}
          onSaveAttendance={handleSaveAttendance}
          onAddScheduleSlot={handleAddScheduleSlot}
          onDeleteScheduleSlot={handleDeleteScheduleSlot}
          onAddExamSlot={handleAddExamSlot}
          onDeleteExamSlot={handleDeleteExamSlot}
        />
      ) : (
        <AdminDashboard
          admin={currentUser}
          allUsers={users}
          allResults={results}
          allSubjects={subjects}
          allAttendance={attendance}
          announcements={announcements}
          academicYears={academicYears}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((prev) => !prev)}
          onSignOut={handleSignOut}
          onAddUser={handleAddUser}
          onDeleteUser={handleDeleteUser}
          onToggleUserStatus={handleToggleUserStatus}
          onUpdateUserCredentials={handleUpdateUserCredentials}
          onAddAnnouncement={handleAddAnnouncement}
          onDeleteAnnouncement={handleDeleteAnnouncement}
          onAddAcademicYear={handleAddAcademicYear}
          onSetDefaultAcademicYear={handleSetDefaultAcademicYear}
        />
      )}
    </MotionConfig>
  );
}
