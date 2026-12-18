import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { t } from '../i18n/translations';
import {
  generateClassRoster,
  getSubjectsForGrade,
  round1,
  round2,
} from '../services/academicService';
import {
  AcademicYearOption,
  AttendanceRecord,
  GradeLevel,
  Language,
  SchoolAnnouncement,
  SectionLetter,
  Semester,
  SubjectDefinition,
  SubjectResult,
  UserProfile,
  UserRole,
} from '../types/academic';
import { AnimatedCounter } from './AnimatedCounter';
import { PageTransition } from './MotionPrimitives';
import { NavItem, PortalShell } from './PortalShell';

interface AdminDashboardProps {
  admin: UserProfile;
  allUsers: UserProfile[];
  allResults: SubjectResult[];
  allSubjects: SubjectDefinition[];
  allAttendance: AttendanceRecord[];
  announcements: SchoolAnnouncement[];
  academicYears: AcademicYearOption[];
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onSignOut: () => void;
  onAddUser: (newUser: UserProfile) => void;
  onDeleteUser: (userId: string) => void;
  onToggleUserStatus: (userId: string) => void;
  onUpdateUserCredentials: (userId: string, newUserIdCode: string, newPassword: string) => void;
  onAddAnnouncement: (notice: SchoolAnnouncement) => void;
  onDeleteAnnouncement: (id: string) => void;
  onAddAcademicYear: (yearCode: string) => void;
  onSetDefaultAcademicYear: (yearCode: string) => void;
}

export function AdminDashboard({
  admin,
  allUsers,
  allResults,
  allSubjects,
  allAttendance,
  announcements,
  academicYears,
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  onSignOut,
  onAddUser,
  onDeleteUser,
  onToggleUserStatus,
  onUpdateUserCredentials,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onAddAcademicYear,
  onSetDefaultAcademicYear,
}: AdminDashboardProps) {
  const defaultYearCode =
    academicYears.find((y) => y.isDefault)?.code ?? academicYears[0]?.code ?? '2019';
  const [activeTab, setActiveTab] = useState<'overview' | 'roster' | 'users' | 'notices' | 'security'>('overview');
  const [selectedYear, setSelectedYear] = useState<string>(defaultYearCode);
  const [newYearInput, setNewYearInput] = useState('');
  const [yearAddedMsg, setYearAddedMsg] = useState('');
  const [rosterGrade, setRosterGrade] = useState<GradeLevel>(11);
  const [rosterSection, setRosterSection] = useState<SectionLetter>('B');
  const [rosterSemester, setRosterSemester] = useState<Semester>(1);

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editIdCode, setEditIdCode] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [userCredSuccess, setUserCredSuccess] = useState('');

  const [adminIdInput, setAdminIdInput] = useState(admin.userIdCode);
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showAdminPasses, setShowAdminPasses] = useState(false);
  const [adminSecurityFeedback, setAdminSecurityFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [newNameEn, setNewNameEn] = useState('');
  const [newNameAm, setNewNameAm] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('student');
  const [newGrade, setNewGrade] = useState<GradeLevel>(11);
  const [newSection, setNewSection] = useState<SectionLetter>('B');
  const [newUserYear, setNewUserYear] = useState<string>(defaultYearCode);
  const [newSpecialty, setNewSpecialty] = useState('Mathematics');
  const [generatedId, setGeneratedId] = useState('HS-11B-029');
  const [generatedPass, setGeneratedPass] = useState('hs2019');

  const [noticeTitleEn, setNoticeTitleEn] = useState('');
  const [noticeTitleAm, setNoticeTitleAm] = useState('');
  const [noticeBodyEn, setNoticeBodyEn] = useState('');
  const [noticeBodyAm, setNoticeBodyAm] = useState('');
  const [noticeAudience, setNoticeAudience] = useState<'all' | 'students' | 'teachers'>('all');

  const navItems: NavItem[] = [
    { id: 'overview', label: t(lang, 'navAdminOverview'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'roster', label: t(lang, 'navRoster'), icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'users', label: t(lang, 'navUsers'), icon: <Users className="w-4 h-4" /> },
    { id: 'notices', label: t(lang, 'navNotices'), icon: <Megaphone className="w-4 h-4" /> },
    { id: 'security', label: t(lang, 'adminSecurityTitle'), icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const students = useMemo(() => allUsers.filter((u) => u.role === 'student'), [allUsers]);
  const teachers = useMemo(() => allUsers.filter((u) => u.role === 'teacher'), [allUsers]);

  const schoolStats = useMemo(() => {
    const yearResults = allResults.filter((r) => (r.academicYear ?? '2019') === selectedYear);
    const studentAvgs = students.map((stu) => {
      const gradeSubs = getSubjectsForGrade(allSubjects, stu.grade ?? 11);
      if (gradeSubs.length === 0) return 0;
      const sum = round2(
        gradeSubs.reduce((acc, sub) => {
          const rec = yearResults.find(
            (r) => r.studentId === stu.id && r.subjectId === sub.id && r.semester === 1
          );
          return acc + (rec ? round2(rec.quiz + rec.assignment + rec.midExam + rec.finalExam) : 0);
        }, 0)
      );
      return round1(sum / gradeSubs.length);
    });
    const activeScores = studentAvgs.filter((a) => a > 0);
    const passCount = activeScores.filter((a) => a >= 50).length;
    const honorCount = activeScores.filter((a) => a >= 85).length;

    const passRate =
      activeScores.length > 0 ? Math.round((passCount / activeScores.length) * 100) : 0;
    const honorRate =
      activeScores.length > 0 ? Math.round((honorCount / activeScores.length) * 100) : 0;

    const subjectAverages = allSubjects.map((sub) => {
      const subRows = yearResults.filter((r) => r.subjectId === sub.id && r.semester === 1);
      const avg =
        subRows.length > 0
          ? round1(
              subRows.reduce(
                (acc, r) => acc + r.quiz + r.assignment + r.midExam + r.finalExam,
                0
              ) / subRows.length
            )
          : 0;
      return { subject: sub, avg };
    });

    return { passRate, honorRate, subjectAverages };
  }, [students, allResults, allSubjects, selectedYear]);

  const rosterSubjects = useMemo(
    () => getSubjectsForGrade(allSubjects, rosterGrade),
    [allSubjects, rosterGrade]
  );

  const rosterRows = useMemo(
    () =>
      generateClassRoster(
        rosterGrade,
        rosterSection,
        rosterSemester,
        allUsers,
        allResults,
        allSubjects,
        allAttendance,
        selectedYear
      ),
    [rosterGrade, rosterSection, rosterSemester, allUsers, allResults, allSubjects, allAttendance, selectedYear]
  );

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.fullNameAm.toLowerCase().includes(q) ||
          u.userIdCode.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allUsers, roleFilter, userSearch]);

  const handleExportCsv = () => {
    const headers = [
      'Rank',
      'Student ID',
      'Full Name',
      ...rosterSubjects.map((s) => s.name),
      'Grand Total',
      'Average (%)',
      'Attendance (%)',
      'Conduct',
      'Promotion Status',
    ];
    const lines = rosterRows.map((row) => [
      row.rank,
      row.student.userIdCode,
      `"${row.student.fullName}"`,
      ...rosterSubjects.map((s) => row.subjectTotals[s.id] ?? 0),
      row.grandTotal,
      row.average.toFixed(1),
      row.attendancePct,
      row.conductGrade,
      row.promotionStatus,
    ]);
    const csvContent =
      '\uFEFF' + [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HighSchool_${selectedYear}_Grade_${rosterGrade}${rosterSection}_Sem${rosterSemester}_Roster.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const regenerateCredentials = (roleVal: UserRole, g: GradeLevel, sec: SectionLetter) => {
    const rand = Math.floor(100 + Math.random() * 899);
    const prefix =
      roleVal === 'student'
        ? `HS-${g}${sec}-${String(rand).slice(0, 3)}`
        : roleVal === 'teacher'
        ? `HS-TCH-${rand}`
        : `HS-ADM-${rand}`;
    const passNum = Math.floor(1000 + Math.random() * 8999);
    setGeneratedId(prefix);
    setGeneratedPass(`hs#${passNum}`);
  };

  const handleCreateUser = (e: FormEvent) => {
    e.preventDefault();
    if (!newNameEn.trim()) return;
    const slug = newNameEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '');
    const chosenYear = academicYears.find((y) => y.code === newUserYear);
    const user: UserProfile = {
      id: `usr-${Date.now()}`,
      userIdCode: generatedId,
      email: `${slug || 'user'}@highschool.edu.et`,
      password: generatedPass,
      fullName: newNameEn.trim(),
      fullNameAm: newNameAm.trim() || newNameEn.trim(),
      role: newRole,
      grade: newRole === 'student' ? newGrade : undefined,
      section: newRole === 'student' ? newSection : undefined,
      subjectSpecialty: newRole === 'teacher' ? newSpecialty : undefined,
      academicYear: chosenYear?.labelEn ?? '2019 E.C. (2026/27)',
      academicYearAm: chosenYear?.labelAm ?? '2019 ዓ.ም',
      status: 'active',
    };
    onAddUser(user);
    setNewNameEn('');
    setNewNameAm('');
    setShowAddModal(false);
  };

  const handleCreateAcademicYear = (e: FormEvent) => {
    e.preventDefault();
    const clean = newYearInput.trim().replace(/[^0-9]/g, '');
    if (!clean || clean.length < 4) return;
    onAddAcademicYear(clean);
    setSelectedYear(clean);
    setNewYearInput('');
    setYearAddedMsg(`${t(lang, 'yearAddedSuccess')} (${clean})`);
    setTimeout(() => setYearAddedMsg(''), 3500);
  };

  const handlePublishNotice = (e: FormEvent) => {
    e.preventDefault();
    if (!noticeTitleEn.trim() || !noticeBodyEn.trim()) return;
    onAddAnnouncement({
      id: `ann-${Date.now()}`,
      title: noticeTitleEn.trim(),
      titleAm: noticeTitleAm.trim() || noticeTitleEn.trim(),
      body: noticeBodyEn.trim(),
      bodyAm: noticeBodyAm.trim() || noticeBodyEn.trim(),
      date: new Date().toISOString().slice(0, 10),
      audience: noticeAudience,
      author: 'School Administration',
    });
    setNoticeTitleEn('');
    setNoticeTitleAm('');
    setNoticeBodyEn('');
    setNoticeBodyAm('');
  };

  const openEditCredentialsModal = (user: UserProfile) => {
    setEditingUser(user);
    setEditIdCode(user.userIdCode);
    setEditPassword(user.password);
  };

  const handleSaveUserCredentials = (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editIdCode.trim() || !editPassword.trim()) return;
    onUpdateUserCredentials(editingUser.id, editIdCode.trim(), editPassword.trim());
    setUserCredSuccess(
      `${t(lang, 'userCredentialsUpdated')} (${editingUser.fullName} · ${editIdCode.trim()})`
    );
    setEditingUser(null);
    setTimeout(() => setUserCredSuccess(''), 4000);
  };

  const handleUpdateAdminSecurity = (e: FormEvent) => {
    e.preventDefault();
    setAdminSecurityFeedback(null);
    if (currentPassInput !== admin.password) {
      setAdminSecurityFeedback({ type: 'error', text: t(lang, 'adminCurrentPassError') });
      return;
    }
    if (!newPassInput.trim() || newPassInput !== confirmPassInput) {
      setAdminSecurityFeedback({ type: 'error', text: t(lang, 'adminPassMismatch') });
      return;
    }
    if (!adminIdInput.trim()) return;

    onUpdateUserCredentials(admin.id, adminIdInput.trim(), newPassInput.trim());
    setCurrentPassInput('');
    setNewPassInput('');
    setConfirmPassInput('');
    setAdminSecurityFeedback({ type: 'success', text: t(lang, 'adminUpdatedSuccess') });
  };

  return (
    <PortalShell
      user={admin}
      lang={lang}
      onToggleLang={onToggleLang}
      darkMode={darkMode}
      onToggleDark={onToggleDark}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) =>
        setActiveTab(id as 'overview' | 'roster' | 'users' | 'notices' | 'security')
      }
      onSignOut={onSignOut}
    >
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <PageTransition key="admin-overview" className="space-y-6">
              {/* Academic Year Context Bar */}
              <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
                  <Calendar className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span>{t(lang, 'academicYearSelect')}:</span>
                </div>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  aria-label={t(lang, 'academicYearSelect')}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {academicYears.map((yr) => (
                    <option key={yr.id} value={yr.code}>
                      {lang === 'am' ? yr.labelAm : yr.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'totalStudents')}</span>
                    <GraduationCap className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                    <AnimatedCounter value={students.length} />
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'am' ? 'ከ9ኛ–12ኛ ክፍል ንቁ ተማሪዎች' : 'Active across Grades 9–12'}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'totalTeachers')}</span>
                    <Users className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                    <AnimatedCounter value={teachers.length} />
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {allSubjects.length} {lang === 'am' ? 'የትምህርት ዓይነቶች' : 'active subjects'}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'schoolPassRate')}</span>
                    <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    <AnimatedCounter value={schoolStats.passRate} suffix="%" />
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'am' ? '≥ 50% Promoted' : '≥ 50% Promoted threshold'}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'honorRollRate')}</span>
                    <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-blue-800 dark:text-blue-400">
                    <AnimatedCounter value={schoolStats.honorRate} suffix="%" />
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'am' ? 'ከ85% በላይ ያስመዘገቡ' : 'Distinction cohort'}
                  </p>
                </motion.div>
              </div>

              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {t(lang, 'subjectComparisonAdmin')}
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedYear} · {t(lang, 'semester1')}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {schoolStats.subjectAverages.map((item, idx) => (
                    <div key={item.subject.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {lang === 'am' ? item.subject.nameAm : item.subject.name}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {item.avg}%
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.5,
                            delay: idx * 0.04,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{
                            width: `${Math.min(100, item.avg)}%`,
                            transformOrigin: 'left',
                          }}
                          className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Multi-Year (ዓመተ ምህረት) Management Card */}
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {t(lang, 'manageAcademicYears')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t(lang, 'manageAcademicYearsDesc')}
                    </p>
                  </div>

                  <form onSubmit={handleCreateAcademicYear} className="flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={newYearInput}
                      onChange={(e) => setNewYearInput(e.target.value)}
                      placeholder={t(lang, 'yearCodePlaceholder')}
                      className="w-32 px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t(lang, 'addAcademicYearBtn')}</span>
                    </button>
                  </form>
                </div>

                {yearAddedMsg && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{yearAddedMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {academicYears.map((yr) => (
                    <div
                      key={yr.id}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        yr.isDefault
                          ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-700'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                          {lang === 'am' ? yr.labelAm : yr.labelEn}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {lang === 'am' ? yr.labelEn : yr.labelAm}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                        {yr.isDefault ? (
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            {t(lang, 'defaultYearBadge')}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSetDefaultAcademicYear(yr.code)}
                            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {t(lang, 'setDefaultYear')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedYear(yr.code)}
                          className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          {selectedYear === yr.code ? '✓' : 'View'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </PageTransition>
          )}

          {activeTab === 'roster' && (
            <PageTransition key="admin-roster" className="space-y-6">
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {t(lang, 'generateRoster')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'am'
                        ? 'ድምር፣ አማካይ፣ ደረጃ እና Promoted/Unpromoted በራስ-ሰር ይሰላል'
                        : 'Error-free grand total, average, tie-aware rank, and Promoted / Unpromoted status'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      aria-label={t(lang, 'academicYearSelect')}
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {academicYears.map((yr) => (
                        <option key={yr.id} value={yr.code}>
                          {lang === 'am' ? yr.labelAm : yr.labelEn}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rosterGrade}
                      onChange={(e) => setRosterGrade(Number(e.target.value) as GradeLevel)}
                      aria-label={t(lang, 'selectGrade')}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {[9, 10, 11, 12].map((g) => (
                        <option key={g} value={g}>
                          {lang === 'am' ? `${g}ኛ ክፍል` : `Grade ${g}`}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rosterSection}
                      onChange={(e) => setRosterSection(e.target.value as SectionLetter)}
                      aria-label={t(lang, 'selectSection')}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {(['A', 'B'] as SectionLetter[]).map((s) => (
                        <option key={s} value={s}>
                          {lang === 'am' ? `ምድብ ${s}` : `Section ${s}`}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rosterSemester}
                      onChange={(e) => setRosterSemester(Number(e.target.value) as Semester)}
                      aria-label={t(lang, 'selectSemester')}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value={1}>{t(lang, 'semester1')}</option>
                      <option value={2}>{t(lang, 'semester2')}</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={rosterRows.length === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t(lang, 'exportCsv')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      disabled={rosterRows.length === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t(lang, 'printRoster')}</span>
                    </button>
                  </div>
                </div>

                {rosterRows.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {lang === 'am'
                      ? 'ለዚህ ክፍል እና ምድብ ሮስተር ለማዘጋጀት ተማሪዎች የሉም።'
                      : 'No enrolled students in this Grade & Section.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                          <th className="py-2.5 px-3 font-semibold text-center">{t(lang, 'rank')}</th>
                          <th className="py-2.5 px-3 font-semibold">{t(lang, 'studentName')}</th>
                          <th className="py-2.5 px-3 font-semibold">{t(lang, 'studentId')}</th>
                          {rosterSubjects.map((s) => (
                            <th key={s.id} className="py-2.5 px-2.5 font-semibold text-right whitespace-nowrap">
                              {s.code.split('-')[0]}
                            </th>
                          ))}
                          <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'totalScore')}</th>
                          <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'average')}</th>
                          <th className="py-2.5 px-3 font-semibold">{t(lang, 'promotionStatusLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {rosterRows.map((entry) => (
                          <tr
                            key={entry.student.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-800 dark:text-blue-400">
                              #{entry.rank}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {lang === 'am' ? entry.student.fullNameAm : entry.student.fullName}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {entry.student.userIdCode}
                            </td>
                            {rosterSubjects.map((s) => (
                              <td
                                key={s.id}
                                className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                                  (entry.subjectTotals[s.id] ?? 0) < 50
                                    ? 'text-red-700 dark:text-red-400 font-semibold'
                                    : 'text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {entry.subjectTotals[s.id] ?? 0}
                              </td>
                            ))}
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                              {entry.grandTotal}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-blue-800 dark:text-blue-400">
                              {entry.average.toFixed(1)}%
                            </td>
                            <td
                              className={`py-2.5 px-3 font-bold whitespace-nowrap ${
                                entry.promotionStatus === 'Promoted'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-700 dark:text-red-400'
                              }`}
                            >
                              {entry.promotionStatus === 'Promoted'
                                ? t(lang, 'promoted')
                                : t(lang, 'unpromoted')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </PageTransition>
          )}

          {activeTab === 'users' && (
            <PageTransition key="admin-users" className="space-y-6">
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder={t(lang, 'searchUsers')}
                        className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-64"
                      />
                    </div>
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                      aria-label={t(lang, 'role')}
                      className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="all">{t(lang, 'allRoles')}</option>
                      <option value="student">{t(lang, 'roleStudent')}</option>
                      <option value="teacher">{t(lang, 'roleTeacher')}</option>
                      <option value="admin">{t(lang, 'roleAdmin')}</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      regenerateCredentials(newRole, newGrade, newSection);
                      setShowAddModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{t(lang, 'addUser')}</span>
                  </button>
                </div>

                {userCredSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{userCredSuccess}</span>
                  </div>
                )}

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <th className="py-3 px-4 font-semibold">{t(lang, 'studentName')}</th>
                        <th className="py-3 px-3 font-semibold">{t(lang, 'studentId')}</th>
                        <th className="py-3 px-3 font-semibold">{t(lang, 'role')}</th>
                        <th className="py-3 px-3 font-semibold">{t(lang, 'gradeSection')}</th>
                        <th className="py-3 px-3 font-semibold">Password</th>
                        <th className="py-3 px-3 font-semibold">{t(lang, 'status')}</th>
                        <th className="py-3 px-4 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredUsers.map((u) => (
                        <tr
                          key={u.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            <div>{lang === 'am' ? u.fullNameAm : u.fullName}</div>
                            <div className="text-[11px] font-normal text-slate-500">{u.email}</div>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {u.userIdCode}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {u.role === 'student'
                              ? t(lang, 'roleStudent')
                              : u.role === 'teacher'
                              ? t(lang, 'roleTeacher')
                              : t(lang, 'roleAdmin')}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {u.role === 'student'
                              ? `Grade ${u.grade} - ${u.section}`
                              : u.subjectSpecialty ?? 'Administration'}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {u.password}
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => onToggleUserStatus(u.id)}
                              className={`text-xs font-semibold cursor-pointer ${
                                u.status === 'active'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {u.status === 'active' ? t(lang, 'active') : t(lang, 'inactive')}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              {u.id !== admin.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditCredentialsModal(u)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <KeyRound className="w-3 h-3" />
                                    <span>{t(lang, 'editCredentials')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteUser(u.id)}
                                    aria-label="Delete user"
                                    className="p-1 text-red-600 hover:text-red-800 dark:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('security')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>{t(lang, 'adminSecurityTitle')}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {activeTab === 'notices' && (
            <PageTransition key="admin-notices" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'publishNotice')}
                </h2>
                <form onSubmit={handlePublishNotice} className="space-y-3 text-xs sm:text-sm">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'noticeTitleEn')}
                    </label>
                    <input
                      type="text"
                      required
                      value={noticeTitleEn}
                      onChange={(e) => setNoticeTitleEn(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'noticeTitleAm')}
                    </label>
                    <input
                      type="text"
                      value={noticeTitleAm}
                      onChange={(e) => setNoticeTitleAm(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'noticeBodyEn')}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={noticeBodyEn}
                      onChange={(e) => setNoticeBodyEn(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'noticeBodyAm')}
                    </label>
                    <textarea
                      rows={2}
                      value={noticeBodyAm}
                      onChange={(e) => setNoticeBodyAm(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'audience')}
                    </label>
                    <select
                      value={noticeAudience}
                      onChange={(e) =>
                        setNoticeAudience(e.target.value as 'all' | 'students' | 'teachers')
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="all">All Students &amp; Teachers</option>
                      <option value="students">Students Only</option>
                      <option value="teachers">Teachers Only</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t(lang, 'publishNotice')}</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'navNotices')} ({announcements.length})
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {announcements.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {lang === 'am' ? item.titleAm : item.title}
                        </h3>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {item.date} · {item.audience}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteAnnouncement(item.id)}
                            aria-label="Delete announcement"
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {lang === 'am' ? item.bodyAm : item.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </PageTransition>
          )}
          {activeTab === 'security' && (
            <PageTransition key="admin-security" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-6 rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 text-white border border-slate-800 shadow-lg space-y-5">
                <div className="w-12 h-12 rounded-xl bg-amber-400/20 text-amber-200 flex items-center justify-center ring-1 ring-amber-300/30">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold tracking-tight">
                    {t(lang, 'adminSecurityTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {t(lang, 'adminSecurityDesc')}
                  </p>
                </div>
                <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-slate-300">
                  <p>
                    {t(lang, 'newUserId')}:{' '}
                    <span className="font-mono font-bold text-white">{admin.userIdCode}</span>
                  </p>
                  <p>
                    {t(lang, 'role')}:{' '}
                    <span className="font-semibold text-emerald-300">{t(lang, 'roleAdmin')}</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t(lang, 'editUserTitle')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAdminPasses((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 cursor-pointer"
                  >
                    {showAdminPasses ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showAdminPasses ? 'Hide' : 'Show'}</span>
                  </button>
                </div>

                <form onSubmit={handleUpdateAdminSecurity} className="space-y-4 text-xs sm:text-sm">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'newUserId')}
                    </label>
                    <input
                      type="text"
                      required
                      value={adminIdInput}
                      onChange={(e) => setAdminIdInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'currentPassword')}
                    </label>
                    <input
                      type={showAdminPasses ? 'text' : 'password'}
                      required
                      value={currentPassInput}
                      onChange={(e) => setCurrentPassInput(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        {t(lang, 'newPassword')}
                      </label>
                      <input
                        type={showAdminPasses ? 'text' : 'password'}
                        required
                        minLength={4}
                        value={newPassInput}
                        onChange={(e) => setNewPassInput(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        {t(lang, 'confirmNewPassword')}
                      </label>
                      <input
                        type={showAdminPasses ? 'text' : 'password'}
                        required
                        minLength={4}
                        value={confirmPassInput}
                        onChange={(e) => setConfirmPassInput(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  {adminSecurityFeedback && (
                    <div
                      role="alert"
                      className={`p-3 rounded-lg border text-xs font-semibold ${
                        adminSecurityFeedback.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {adminSecurityFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{t(lang, 'saveChanges')}</span>
                  </button>
                </form>
              </div>
            </PageTransition>
          )}
        </AnimatePresence>
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t(lang, 'addUser')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close modal"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="p-6 space-y-4 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'fullNameEn')}
                    </label>
                    <input
                      type="text"
                      required
                      value={newNameEn}
                      onChange={(e) => setNewNameEn(e.target.value)}
                      placeholder="e.g. Tigist Melesse"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'fullNameAm')}
                    </label>
                    <input
                      type="text"
                      value={newNameAm}
                      onChange={(e) => setNewNameAm(e.target.value)}
                      placeholder="ለምሳሌ ትግስት መለሰ"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'role')}
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => {
                        const r = e.target.value as UserRole;
                        setNewRole(r);
                        regenerateCredentials(r, newGrade, newSection);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="student">{t(lang, 'roleStudent')}</option>
                      <option value="teacher">{t(lang, 'roleTeacher')}</option>
                      <option value="admin">{t(lang, 'roleAdmin')}</option>
                    </select>
                  </div>

                  {newRole === 'student' ? (
                    <>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          {t(lang, 'selectGrade')}
                        </label>
                        <select
                          value={newGrade}
                          onChange={(e) => {
                            const g = Number(e.target.value) as GradeLevel;
                            setNewGrade(g);
                            regenerateCredentials(newRole, g, newSection);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {[9, 10, 11, 12].map((g) => (
                            <option key={g} value={g}>
                              Grade {g}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          {t(lang, 'selectSection')}
                        </label>
                        <select
                          value={newSection}
                          onChange={(e) => {
                            const s = e.target.value as SectionLetter;
                            setNewSection(s);
                            regenerateCredentials(newRole, newGrade, s);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="A">Section A</option>
                          <option value="B">Section B</option>
                        </select>
                      </div>
                    </>
                  ) : (
                    <div className="sm:col-span-2 space-y-1">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        Department / Specialty
                      </label>
                      <input
                        type="text"
                        value={newSpecialty}
                        onChange={(e) => setNewSpecialty(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    {t(lang, 'academicYearSelect')}
                  </label>
                  <select
                    value={newUserYear}
                    onChange={(e) => setNewUserYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {academicYears.map((yr) => (
                      <option key={yr.id} value={yr.code}>
                        {lang === 'am' ? yr.labelAm : yr.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <p className="text-slate-500 dark:text-slate-400">
                      ID: <span className="font-mono font-bold text-slate-900 dark:text-white">{generatedId}</span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Password: <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{generatedPass}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => regenerateCredentials(newRole, newGrade, newSection)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{t(lang, 'generateCredentials')}</span>
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {t(lang, 'cancel')}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t(lang, 'createAccount')}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Student / Teacher Credentials Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t(lang, 'editUserTitle')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'am' ? editingUser.fullNameAm : editingUser.fullName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  aria-label="Close modal"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveUserCredentials} className="p-6 space-y-4 text-xs sm:text-sm">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    {t(lang, 'newUserId')}
                  </label>
                  <input
                    type="text"
                    required
                    value={editIdCode}
                    onChange={(e) => setEditIdCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'newPassword')}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditPassword(`hs#${Math.floor(1000 + Math.random() * 8999)}`)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t(lang, 'generateCredentials')}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {t(lang, 'cancel')}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{t(lang, 'saveChanges')}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PortalShell>
  );
}
