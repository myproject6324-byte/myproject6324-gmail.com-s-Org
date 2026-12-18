import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  FileDown,
  LayoutDashboard,
  Megaphone,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { t } from '../i18n/translations';
import {
  getStudentDetailedResults,
  getSubjectsForGrade,
} from '../services/academicService';
import {
  AcademicYearOption,
  AttendanceRecord,
  ExamScheduleItem,
  Language,
  ScheduleSlot,
  SchoolAnnouncement,
  Semester,
  SubjectDefinition,
  SubjectResult,
  UserProfile,
} from '../types/academic';
import { AnimatedCounter } from './AnimatedCounter';
import { PageTransition, PortalSkeleton } from './MotionPrimitives';
import { PerformanceCharts } from './PerformanceCharts';
import { NavItem, PortalShell } from './PortalShell';
import { PrintableReportCard } from './PrintableReportCard';

interface StudentPortalProps {
  student: UserProfile;
  allUsers: UserProfile[];
  allResults: SubjectResult[];
  allSubjects: SubjectDefinition[];
  allAttendance: AttendanceRecord[];
  announcements: SchoolAnnouncement[];
  weeklyTimetable: ScheduleSlot[];
  examTimetable: ExamScheduleItem[];
  academicYears: AcademicYearOption[];
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onSignOut: () => void;
}

export function StudentPortal({
  student,
  allUsers,
  allResults,
  allSubjects,
  allAttendance,
  announcements,
  weeklyTimetable,
  examTimetable,
  academicYears,
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  onSignOut,
}: StudentPortalProps) {
  const defaultYearCode =
    academicYears.find((y) => y.isDefault)?.code ?? academicYears[0]?.code ?? '2019';
  const [activeTab, setActiveTab] = useState<'overview' | 'results' | 'schedule' | 'notices'>('overview');
  const [selectedYear, setSelectedYear] = useState<string>(defaultYearCode);
  const [semester, setSemester] = useState<Semester>(1);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scheduleView, setScheduleView] = useState<'weekly' | 'exams'>('weekly');
  const [showReportModal, setShowReportModal] = useState(false);
  const [isSwitchingSemester, setIsSwitchingSemester] = useState(false);

  const selectedYearObj = academicYears.find((y) => y.code === selectedYear);
  const selectedYearLabel = selectedYearObj
    ? lang === 'am'
      ? selectedYearObj.labelAm
      : selectedYearObj.labelEn
    : lang === 'am'
    ? student.academicYearAm
    : student.academicYear;

  const navItems: NavItem[] = [
    { id: 'overview', label: t(lang, 'navOverview'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'results', label: t(lang, 'navResults'), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'schedule', label: t(lang, 'navSchedule'), icon: <Calendar className="w-4 h-4" /> },
    { id: 'notices', label: t(lang, 'navNotices'), icon: <Megaphone className="w-4 h-4" /> },
  ];

  const gradeSubjects = useMemo(
    () => getSubjectsForGrade(allSubjects, student.grade ?? 11),
    [allSubjects, student.grade]
  );

  const {
    rows,
    totalScore,
    maxPossibleScore,
    average,
    rank,
    classSize,
    promotionStatus,
    highestSubject,
  } = useMemo(
    () =>
      getStudentDetailedResults(
        student,
        semester,
        allResults,
        allUsers,
        allSubjects,
        selectedYear
      ),
    [student, semester, allResults, allUsers, allSubjects, selectedYear]
  );

  const myAttendance = useMemo(
    () =>
      allAttendance.find(
        (a) =>
          a.studentId === student.id &&
          a.semester === semester &&
          (a.academicYear ?? '2019') === selectedYear
      ),
    [allAttendance, student.id, semester, selectedYear]
  );

  const attendancePct =
    myAttendance && myAttendance.totalDays > 0
      ? ((myAttendance.daysPresent / myAttendance.totalDays) * 100).toFixed(1)
      : '98.5';

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (subjectFilter !== 'all' && r.subjectId !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchEn = r.subject.name.toLowerCase().includes(q);
        const matchAm = r.subject.nameAm.toLowerCase().includes(q);
        return matchEn || matchAm;
      }
      return true;
    });
  }, [rows, subjectFilter, searchQuery]);

  const handleSemesterChange = (next: Semester) => {
    if (next === semester) return;
    setIsSwitchingSemester(true);
    setSemester(next);
    window.setTimeout(() => setIsSwitchingSemester(false), 180);
  };

  const dayLabels: Record<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri', string> = {
    Mon: t(lang, 'dayMon'),
    Tue: t(lang, 'dayTue'),
    Wed: t(lang, 'dayWed'),
    Thu: t(lang, 'dayThu'),
    Fri: t(lang, 'dayFri'),
  };

  const studentSchedule = weeklyTimetable.filter(
    (s) => s.grade === (student.grade ?? 11) && s.section === (student.section ?? 'B')
  );
  const examList = examTimetable.filter(
    (e) =>
      e.grade === (student.grade ?? 11) &&
      (e.academicYear ?? '2019') === selectedYear
  );

  const visibleAnnouncements = announcements.filter(
    (a) => a.audience === 'all' || a.audience === 'students'
  );

  return (
    <>
      <PortalShell
        user={student}
        lang={lang}
        onToggleLang={onToggleLang}
        darkMode={darkMode}
        onToggleDark={onToggleDark}
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={(id) =>
          setActiveTab(id as 'overview' | 'results' | 'schedule' | 'notices')
        }
        onSignOut={onSignOut}
      >
        <div className="space-y-6">
          {/* Student Profile Header */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t(lang, 'privacyNotice')}</span>
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {lang === 'am' ? student.fullNameAm : student.fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <span>
                  {lang === 'am'
                    ? `${student.grade}ኛ ክፍል - ምድብ ${student.section}`
                    : `Grade ${student.grade} - Section ${student.section}`}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  {student.userIdCode}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span>{selectedYearLabel}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-medium">
                  {t(lang, 'conduct')}: {myAttendance?.conductGrade ?? 'A'} ({attendancePct}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <select
                value={selectedYear}
                onChange={(e) => {
                  setIsSwitchingSemester(true);
                  setSelectedYear(e.target.value);
                  window.setTimeout(() => setIsSwitchingSemester(false), 180);
                }}
                aria-label={t(lang, 'academicYearSelect')}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {academicYears.map((yr) => (
                  <option key={yr.id} value={yr.code}>
                    {lang === 'am' ? yr.labelAm : yr.labelEn}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => handleSemesterChange(1)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    semester === 1
                      ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t(lang, 'semester1')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSemesterChange(2)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    semester === 2
                      ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t(lang, 'semester2')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>{t(lang, 'printReportCard')}</span>
              </button>
            </div>
          </div>

          {isSwitchingSemester ? (
            <PortalSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <PageTransition key="overview" className="space-y-6">
                  {/* 4 Animated KPI Overview Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t(lang, 'totalScore')}</span>
                        <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      </div>
                      <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                        <AnimatedCounter value={totalScore} decimals={1} />
                        <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1">
                          / {maxPossibleScore}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {rows.length} {lang === 'am' ? 'የትምህርት ዓይነቶች' : 'subjects'}
                      </p>
                    </motion.div>

                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t(lang, 'overallAverage')}</span>
                        <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      </div>
                      <p className="text-2xl sm:text-3xl font-bold font-mono text-blue-800 dark:text-blue-400">
                        <AnimatedCounter value={average} decimals={1} suffix="%" />
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          promotionStatus === 'Promoted'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {promotionStatus === 'Promoted'
                          ? t(lang, 'promoted')
                          : t(lang, 'unpromoted')}
                      </p>
                    </motion.div>

                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t(lang, 'classRank')}</span>
                        <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                        #<AnimatedCounter value={rank} />
                        <span className="text-sm font-normal text-slate-400 dark:text-slate-500 ml-1.5">
                          {t(lang, 'outOf')} {classSize}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === 'am'
                          ? `${student.grade}ኛ ክፍል - ${student.section}`
                          : `Grade ${student.grade} - Section ${student.section}`}
                      </p>
                    </motion.div>

                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{t(lang, 'highestSubject')}</span>
                        <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                        {highestSubject
                          ? lang === 'am'
                            ? highestSubject.subject.nameAm
                            : highestSubject.subject.name
                          : '—'}
                      </p>
                      <p className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {highestSubject
                          ? `${highestSubject.total} / 100 (${highestSubject.letterGrade})`
                          : '—'}
                      </p>
                    </motion.div>
                  </div>

                  <PerformanceCharts rows={rows} lang={lang} semester={semester} />

                  <ResultsBreakdownTable
                    rows={filteredRows}
                    subjects={gradeSubjects}
                    lang={lang}
                    subjectFilter={subjectFilter}
                    onChangeSubjectFilter={setSubjectFilter}
                    searchQuery={searchQuery}
                    onChangeSearchQuery={setSearchQuery}
                  />
                </PageTransition>
              )}

              {activeTab === 'results' && (
                <PageTransition key="results" className="space-y-6">
                  <ResultsBreakdownTable
                    rows={filteredRows}
                    subjects={gradeSubjects}
                    lang={lang}
                    subjectFilter={subjectFilter}
                    onChangeSubjectFilter={setSubjectFilter}
                    searchQuery={searchQuery}
                    onChangeSearchQuery={setSearchQuery}
                  />
                  <PerformanceCharts rows={rows} lang={lang} semester={semester} />
                </PageTransition>
              )}

              {activeTab === 'schedule' && (
                <PageTransition key="schedule" className="space-y-6">
                  <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {scheduleView === 'weekly'
                          ? t(lang, 'weeklySchedule')
                          : t(lang, 'examTimetable')}
                      </h2>

                      <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => setScheduleView('weekly')}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            scheduleView === 'weekly'
                              ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {t(lang, 'weeklySchedule')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduleView('exams')}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            scheduleView === 'exams'
                              ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {t(lang, 'examTimetable')}
                        </button>
                      </div>
                    </div>

                    {scheduleView === 'weekly' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map((day) => {
                          const slots = studentSchedule.filter((s) => s.day === day);
                          return (
                            <div
                              key={day}
                              className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
                            >
                              <p className="text-xs font-bold text-blue-800 dark:text-blue-400">
                                {dayLabels[day]}
                              </p>
                              <div className="space-y-2.5">
                                {slots.map((slot) => {
                                  const sub = allSubjects.find((sb) => sb.id === slot.subjectId);
                                  return (
                                    <div
                                      key={slot.id}
                                      className="pb-2.5 last:pb-0 border-b last:border-b-0 border-slate-200 dark:border-slate-700 space-y-0.5"
                                    >
                                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                        {lang === 'am' ? sub?.nameAm : sub?.name}
                                      </p>
                                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3 h-3 shrink-0" />
                                        <span>{slot.time}</span>
                                      </p>
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {t(lang, 'room')}: {slot.room}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                              <th className="py-3 px-4 font-semibold">{t(lang, 'subject')}</th>
                              <th className="py-3 px-4 font-semibold">Date</th>
                              <th className="py-3 px-4 font-semibold">Time</th>
                              <th className="py-3 px-4 font-semibold">{t(lang, 'room')}</th>
                              <th className="py-3 px-4 font-semibold">{t(lang, 'invigilator')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {examList.map((exam) => {
                              const sub = allSubjects.find((sb) => sb.id === exam.subjectId);
                              return (
                                <tr
                                  key={exam.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                >
                                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                    {lang === 'am' ? sub?.nameAm : sub?.name}
                                  </td>
                                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                    {exam.date}
                                  </td>
                                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                    {exam.time}
                                  </td>
                                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                    {exam.room}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                    {lang === 'am' ? exam.invigilatorAm : exam.invigilator}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </PageTransition>
              )}

              {activeTab === 'notices' && (
                <PageTransition key="notices" className="space-y-4">
                  <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {t(lang, 'navNotices')}
                    </h2>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {visibleAnnouncements.map((item) => (
                        <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {lang === 'am' ? item.titleAm : item.title}
                            </h3>
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {item.date} · {item.author}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {lang === 'am' ? item.bodyAm : item.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </PageTransition>
              )}
            </AnimatePresence>
          )}
        </div>
      </PortalShell>

      <AnimatePresence>
        {showReportModal && (
          <PrintableReportCard
            student={student}
            semester={semester}
            rows={rows}
            totalScore={totalScore}
            maxPossibleScore={maxPossibleScore}
            average={average}
            rank={rank}
            classSize={classSize}
            promotionStatus={promotionStatus}
            attendance={myAttendance}
            academicYearLabel={selectedYearLabel}
            lang={lang}
            onClose={() => setShowReportModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

interface ResultsBreakdownTableProps {
  rows: ReturnType<typeof getStudentDetailedResults>['rows'];
  subjects: SubjectDefinition[];
  lang: Language;
  subjectFilter: string;
  onChangeSubjectFilter: (id: string) => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
}

function ResultsBreakdownTable({
  rows,
  subjects,
  lang,
  subjectFilter,
  onChangeSubjectFilter,
  searchQuery,
  onChangeSearchQuery,
}: ResultsBreakdownTableProps) {
  return (
    <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {t(lang, 'navResults')}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder={t(lang, 'searchSubject')}
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => onChangeSubjectFilter(e.target.value)}
            aria-label={t(lang, 'selectSubject')}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">{t(lang, 'allSubjects')}</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {lang === 'am' ? sub.nameAm : sub.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(lang, 'emptyResults')}
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeSubjectFilter('all');
              onChangeSearchQuery('');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {t(lang, 'resetFilters')}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 font-semibold">{t(lang, 'subject')}</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t(lang, 'quiz10')}</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t(lang, 'assignment15')}</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t(lang, 'mid25')}</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">{t(lang, 'final50')}</th>
                <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">{t(lang, 'total100')}</th>
                <th className="py-3 px-3 font-semibold text-center whitespace-nowrap">{t(lang, 'gradeLetter')}</th>
                <th className="py-3 px-4 font-semibold">{t(lang, 'remark')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, idx) => (
                <tr
                  key={row.subjectId}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {lang === 'am' ? row.subject.nameAm : row.subject.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {row.subject.code}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.quiz}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.assignment}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.midExam}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.finalExam}
                  </td>
                  <td className="py-3 px-4 text-right min-w-[120px]">
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          row.total >= 50
                            ? 'text-slate-900 dark:text-white'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {row.total}%
                      </span>
                      <div className="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.45,
                            delay: idx * 0.03,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{
                            width: `${Math.min(100, row.total)}%`,
                            transformOrigin: 'left',
                          }}
                          className={`h-full rounded-full ${
                            row.total >= 85
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : row.total >= 50
                              ? 'bg-blue-700 dark:bg-blue-500'
                              : 'bg-red-600 dark:bg-red-500'
                          }`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-blue-800 dark:text-blue-400">
                    {row.letterGrade}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs">
                    {lang === 'am' ? row.remarkAm : row.remark}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
