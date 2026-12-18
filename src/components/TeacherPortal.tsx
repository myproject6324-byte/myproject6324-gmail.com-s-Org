import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookPlus,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardEdit,
  Download,
  Megaphone,
  Plus,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  computeLetterGrade,
  getRemarkForScore,
} from '../data/mockEthiopianData';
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
  ExamScheduleItem,
  GradeLevel,
  Language,
  ScheduleSlot,
  SchoolAnnouncement,
  SectionLetter,
  Semester,
  SubjectDefinition,
  SubjectResult,
  UserProfile,
} from '../types/academic';
import { AnimatedCounter } from './AnimatedCounter';
import { PageTransition } from './MotionPrimitives';
import { NavItem, PortalShell } from './PortalShell';

interface TeacherPortalProps {
  teacher: UserProfile;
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
  onSaveResults: (updated: SubjectResult[]) => Promise<void>;
  onAddSubject: (subject: SubjectDefinition) => void;
  onDeleteSubject: (subjectId: string) => void;
  onSaveAttendance: (records: AttendanceRecord[]) => void;
  onAddScheduleSlot: (slot: ScheduleSlot) => void;
  onDeleteScheduleSlot: (id: string) => void;
  onAddExamSlot: (exam: ExamScheduleItem) => void;
  onDeleteExamSlot: (id: string) => void;
}

interface DraftMark {
  studentId: string;
  quiz: number;
  assignment: number;
  midExam: number;
  finalExam: number;
  remark: string;
}

interface DraftAttendance {
  studentId: string;
  daysPresent: number;
  totalDays: number;
  conductGrade: 'A' | 'B' | 'C';
}

export function TeacherPortal({
  teacher,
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
  onSaveResults,
  onAddSubject,
  onDeleteSubject,
  onSaveAttendance,
  onAddScheduleSlot,
  onDeleteScheduleSlot,
  onAddExamSlot,
  onDeleteExamSlot,
}: TeacherPortalProps) {
  const defaultYearCode =
    academicYears.find((y) => y.isDefault)?.code ?? academicYears[0]?.code ?? '2019';
  const [activeTab, setActiveTab] = useState<
    'entry' | 'subjects' | 'attendance' | 'schedule' | 'summary' | 'notices'
  >('entry');
  const [selectedYear, setSelectedYear] = useState<string>(defaultYearCode);
  const [grade, setGrade] = useState<GradeLevel>(11);
  const [section, setSection] = useState<SectionLetter>('B');
  const [semester, setSemester] = useState<Semester>(1);

  const selectedYearObj = academicYears.find((y) => y.code === selectedYear);
  const selectedYearLabel = selectedYearObj
    ? lang === 'am'
      ? selectedYearObj.labelAm
      : selectedYearObj.labelEn
    : lang === 'am'
    ? teacher.academicYearAm
    : teacher.academicYear;

  const gradeSubjects = useMemo(
    () => getSubjectsForGrade(allSubjects, grade),
    [allSubjects, grade]
  );

  const [subjectId, setSubjectId] = useState<string>('phys');
  const [drafts, setDrafts] = useState<Record<string, DraftMark>>({});
  const [attDrafts, setAttDrafts] = useState<Record<string, DraftAttendance>>({});
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState(false);
  const [attSavedBanner, setAttSavedBanner] = useState(false);

  // Subject Creation State
  const [newSubNameEn, setNewSubNameEn] = useState('');
  const [newSubNameAm, setNewSubNameAm] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubDept, setNewSubDept] = useState('Natural Sciences');
  const [newSubGrades, setNewSubGrades] = useState<GradeLevel[]>([11]);
  const [quizMax, setQuizMax] = useState(10);
  const [assignmentMax, setAssignmentMax] = useState(15);
  const [midMax, setMidMax] = useState(25);
  const [finalMax, setFinalMax] = useState(50);
  const [subError, setSubError] = useState('');

  // Timetable & Exam Manager State
  const [slotDay, setSlotDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri'>('Mon');
  const [slotTime, setSlotTime] = useState('08:00 – 08:50');
  const [slotRoom, setSlotRoom] = useState('Room 11B');
  const [examDate, setExamDate] = useState('2027-01-28');
  const [examTime, setExamTime] = useState('08:30 – 10:30');
  const [examRoom, setExamRoom] = useState('Main Hall A');

  const navItems: NavItem[] = [
    { id: 'entry', label: t(lang, 'navGradeEntry'), icon: <ClipboardEdit className="w-4 h-4" /> },
    { id: 'subjects', label: t(lang, 'navSubjects'), icon: <BookPlus className="w-4 h-4" /> },
    { id: 'attendance', label: t(lang, 'navAttendance'), icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'schedule', label: t(lang, 'navSchedule'), icon: <Calendar className="w-4 h-4" /> },
    { id: 'summary', label: t(lang, 'navClassSummary'), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'notices', label: t(lang, 'navNotices'), icon: <Megaphone className="w-4 h-4" /> },
  ];

  useEffect(() => {
    if (gradeSubjects.length > 0 && !gradeSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(gradeSubjects[0].id);
    }
  }, [gradeSubjects, subjectId]);

  const selectedSubject =
    gradeSubjects.find((s) => s.id === subjectId) ?? gradeSubjects[0];

  const sectionStudents = useMemo(
    () =>
      allUsers.filter(
        (u) => u.role === 'student' && u.grade === grade && u.section === section
      ),
    [allUsers, grade, section]
  );

  useEffect(() => {
    const nextDrafts: Record<string, DraftMark> = {};
    const nextAtt: Record<string, DraftAttendance> = {};
    for (const stu of sectionStudents) {
      const existing = allResults.find(
        (r) =>
          r.studentId === stu.id &&
          r.subjectId === subjectId &&
          r.semester === semester &&
          (r.academicYear ?? '2019') === selectedYear
      );
      nextDrafts[stu.id] = {
        studentId: stu.id,
        quiz: existing?.quiz ?? 0,
        assignment: existing?.assignment ?? 0,
        midExam: existing?.midExam ?? 0,
        finalExam: existing?.finalExam ?? 0,
        remark: existing?.remark ?? '',
      };

      const att = allAttendance.find(
        (a) =>
          a.studentId === stu.id &&
          a.semester === semester &&
          (a.academicYear ?? '2019') === selectedYear
      );
      nextAtt[stu.id] = {
        studentId: stu.id,
        daysPresent: att?.daysPresent ?? 85,
        totalDays: att?.totalDays ?? 90,
        conductGrade: att?.conductGrade ?? 'A',
      };
    }
    setDrafts(nextDrafts);
    setAttDrafts(nextAtt);
  }, [sectionStudents, allResults, allAttendance, subjectId, semester, selectedYear]);

  const updateField = (
    studentId: string,
    field: 'quiz' | 'assignment' | 'midExam' | 'finalExam',
    rawVal: string,
    maxVal: number
  ) => {
    const parsed = Number(rawVal);
    const clamped = Number.isNaN(parsed)
      ? 0
      : round2(Math.max(0, Math.min(maxVal, parsed)));
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? {
          studentId,
          quiz: 0,
          assignment: 0,
          midExam: 0,
          finalExam: 0,
          remark: '',
        }),
        [field]: clamped,
      },
    }));
    setSaveBanner(false);
  };

  const updateRemark = (studentId: string, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? {
          studentId,
          quiz: 0,
          assignment: 0,
          midExam: 0,
          finalExam: 0,
          remark: '',
        }),
        remark: value,
      },
    }));
    setSaveBanner(false);
  };

  const handleSaveAll = async () => {
    if (!selectedSubject) return;
    setSaving(true);
    const payload: SubjectResult[] = sectionStudents.map((stu) => {
      const d = drafts[stu.id] ?? {
        studentId: stu.id,
        quiz: 0,
        assignment: 0,
        midExam: 0,
        finalExam: 0,
        remark: '',
      };
      const total = round2(d.quiz + d.assignment + d.midExam + d.finalExam);
      const remarks = getRemarkForScore(total);
      return {
        id: `${stu.id}-${selectedSubject.id}-s${semester}-${selectedYear}`,
        studentId: stu.id,
        subjectId: selectedSubject.id,
        semester,
        academicYear: selectedYear,
        quiz: d.quiz,
        assignment: d.assignment,
        midExam: d.midExam,
        finalExam: d.finalExam,
        remark: d.remark.trim() || remarks.en,
        remarkAm: d.remark.trim() || remarks.am,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    await onSaveResults(payload);
    setSaving(false);
    setSaveBanner(true);
    window.setTimeout(() => setSaveBanner(false), 3500);
  };

  const handleExportSectionSheet = () => {
    if (!selectedSubject) return;
    const headers = [
      'Student ID',
      'Student Name',
      `Quiz (${selectedSubject.quizMax})`,
      `Classwork (${selectedSubject.assignmentMax})`,
      `Mid-Exam (${selectedSubject.midMax})`,
      `Final Exam (${selectedSubject.finalMax})`,
      'Total (100%)',
      'Grade',
      'Status',
      'Remark',
    ];
    const lines = sectionStudents.map((stu) => {
      const d = drafts[stu.id];
      const total = d ? round2(d.quiz + d.assignment + d.midExam + d.finalExam) : 0;
      const letter = computeLetterGrade(total);
      const status = total >= 50 ? 'Promoted' : 'Unpromoted';
      const rem = d?.remark.trim() || getRemarkForScore(total).en;
      return [
        stu.userIdCode,
        `"${stu.fullName}"`,
        d?.quiz ?? 0,
        d?.assignment ?? 0,
        d?.midExam ?? 0,
        d?.finalExam ?? 0,
        total,
        letter,
        status,
        `"${rem}"`,
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedSubject.code}_${selectedYear}_Grade_${grade}${section}_Sem${semester}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAttendance = () => {
    const payload: AttendanceRecord[] = sectionStudents.map((stu) => {
      const d = attDrafts[stu.id] ?? {
        studentId: stu.id,
        daysPresent: 85,
        totalDays: 90,
        conductGrade: 'A' as const,
      };
      return {
        id: `${stu.id}-att-s${semester}-${selectedYear}`,
        studentId: stu.id,
        semester,
        academicYear: selectedYear,
        daysPresent: Math.min(d.daysPresent, d.totalDays),
        totalDays: Math.max(1, d.totalDays),
        conductGrade: d.conductGrade,
      };
    });
    onSaveAttendance(payload);
    setAttSavedBanner(true);
    window.setTimeout(() => setAttSavedBanner(false), 3500);
  };

  const handleCreateSubject = (e: FormEvent) => {
    e.preventDefault();
    setSubError('');
    const weightSum = quizMax + assignmentMax + midMax + finalMax;
    if (weightSum !== 100) {
      setSubError(
        lang === 'am'
          ? `የምዘና ነጥቦች ድምር 100 መሆን አለበት (አሁን ${weightSum} ነው)።`
          : `Assessment weights must sum to exactly 100 (currently ${weightSum}).`
      );
      return;
    }
    if (newSubGrades.length === 0) {
      setSubError(
        lang === 'am'
          ? 'ቢያንስ አንድ የክፍል ደረጃ ይምረጡ።'
          : 'Select at least one Grade Level.'
      );
      return;
    }
    const idSlug = `${newSubNameEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const created: SubjectDefinition = {
      id: idSlug,
      code:
        newSubCode.trim().toUpperCase() ||
        `${newSubNameEn.trim().slice(0, 4).toUpperCase()}-${newSubGrades[0]}`,
      name: newSubNameEn.trim(),
      nameAm: newSubNameAm.trim() || newSubNameEn.trim(),
      department: newSubDept,
      gradeLevels: newSubGrades,
      teacherId: teacher.id,
      teacherName: newSubDept,
      teacherNameAm: newSubDept,
      quizMax,
      assignmentMax,
      midMax,
      finalMax,
    };

    onAddSubject(created);
    setNewSubNameEn('');
    setNewSubNameAm('');
    setNewSubCode('');
    setSubjectId(created.id);
    if (!newSubGrades.includes(grade)) {
      setGrade(newSubGrades[0]);
    }
    setActiveTab('entry');
  };

  const handleAddWeeklySlot = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) return;
    onAddScheduleSlot({
      id: `ws-${Date.now()}`,
      day: slotDay,
      time: slotTime.trim() || '08:00 – 08:50',
      subjectId: selectedSubject.id,
      grade,
      section,
      room: slotRoom.trim() || `Room ${grade}${section}`,
    });
  };

  const handleAddExamItem = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) return;
    onAddExamSlot({
      id: `ex-${Date.now()}`,
      subjectId: selectedSubject.id,
      grade,
      semester,
      academicYear: selectedYear,
      date: examDate,
      time: examTime.trim() || '08:30 – 10:30',
      room: examRoom.trim() || 'Main Hall A',
      invigilator: 'Subject Supervisor',
      invigilatorAm: 'የፈተና ተቆጣጣሪ',
    });
  };

  const liveMergedResults = useMemo(() => {
    if (!selectedSubject) return allResults;
    const map = new Map<string, SubjectResult>();
    for (const r of allResults) {
      map.set(`${r.studentId}::${r.subjectId}::${r.semester}::${r.academicYear ?? '2019'}`, r);
    }
    for (const stu of sectionStudents) {
      const d = drafts[stu.id];
      if (d) {
        const total = round2(d.quiz + d.assignment + d.midExam + d.finalExam);
        const rem = getRemarkForScore(total);
        map.set(`${stu.id}::${selectedSubject.id}::${semester}::${selectedYear}`, {
          id: `${stu.id}-${selectedSubject.id}-s${semester}-${selectedYear}`,
          studentId: stu.id,
          subjectId: selectedSubject.id,
          semester,
          academicYear: selectedYear,
          quiz: d.quiz,
          assignment: d.assignment,
          midExam: d.midExam,
          finalExam: d.finalExam,
          remark: d.remark.trim() || rem.en,
          remarkAm: d.remark.trim() || rem.am,
          updatedAt: '2026-12-17',
        });
      }
    }
    return Array.from(map.values());
  }, [allResults, drafts, sectionStudents, selectedSubject, semester, selectedYear]);

  const liveSectionRoster = useMemo(
    () =>
      generateClassRoster(
        grade,
        section,
        semester,
        allUsers,
        liveMergedResults,
        allSubjects,
        allAttendance,
        selectedYear
      ),
    [grade, section, semester, allUsers, liveMergedResults, allSubjects, allAttendance, selectedYear]
  );

  const analytics = useMemo(() => {
    const entries = liveSectionRoster.map((entry) => ({
      student: entry.student,
      total: entry.average,
      grandTotal: entry.grandTotal,
      rank: entry.rank,
      promotionStatus: entry.promotionStatus,
      letter: computeLetterGrade(entry.average),
    }));

    if (entries.length === 0) {
      return {
        avg: 0,
        highest: 0,
        lowest: 0,
        passRate: 0,
        supportNeeded: [] as typeof entries,
        honorRoll: [] as typeof entries,
      };
    }

    const avg = round1(entries.reduce((s, e) => s + e.total, 0) / entries.length);
    const highest = Math.max(...entries.map((e) => e.total));
    const lowest = Math.min(...entries.map((e) => e.total));
    const promotedCount = entries.filter((e) => e.total >= 50).length;
    const passRate = Math.round((promotedCount / entries.length) * 100);
    const supportNeeded = entries
      .filter((e) => e.total < 60)
      .sort((a, b) => a.total - b.total);
    const honorRoll = entries.filter((e) => e.total >= 85);

    return { avg, highest, lowest, passRate, supportNeeded, honorRoll };
  }, [liveSectionRoster]);

  const toggleGradeSelection = (g: GradeLevel) => {
    setNewSubGrades((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g].sort()
    );
  };

  const sectionWeeklySlots = weeklyTimetable.filter(
    (s) => s.grade === grade && s.section === section
  );
  const gradeExams = examTimetable.filter(
    (e) => e.grade === grade && (e.academicYear ?? '2019') === selectedYear
  );
  const visibleNotices = announcements.filter(
    (a) => a.audience === 'all' || a.audience === 'teachers'
  );

  return (
    <PortalShell
      user={teacher}
      lang={lang}
      onToggleLang={onToggleLang}
      darkMode={darkMode}
      onToggleDark={onToggleDark}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) =>
        setActiveTab(
          id as 'entry' | 'subjects' | 'attendance' | 'schedule' | 'summary' | 'notices'
        )
      }
      onSignOut={onSignOut}
    >
      <div className="space-y-6">
        {/* Workspace Filter Bar */}
        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t(lang, 'teacherCardTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {teacher.subjectSpecialty ?? 'Faculty Workspace'} ·{' '}
                {selectedYearLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                aria-label={t(lang, 'academicYearSelect')}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {academicYears.map((yr) => (
                  <option key={yr.id} value={yr.code}>
                    {lang === 'am' ? yr.labelAm : yr.labelEn}
                  </option>
                ))}
              </select>

              <select
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value) as GradeLevel)}
                aria-label={t(lang, 'selectGrade')}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {[9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    {lang === 'am' ? `${g}ኛ ክፍል` : `Grade ${g}`}
                  </option>
                ))}
              </select>

              <select
                value={section}
                onChange={(e) => setSection(e.target.value as SectionLetter)}
                aria-label={t(lang, 'selectSection')}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {(['A', 'B'] as SectionLetter[]).map((sec) => (
                  <option key={sec} value={sec}>
                    {lang === 'am' ? `ምድብ ${sec}` : `Section ${sec}`}
                  </option>
                ))}
              </select>

              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                aria-label={t(lang, 'selectSubject')}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {gradeSubjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {lang === 'am' ? sub.nameAm : sub.name}
                  </option>
                ))}
              </select>

              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value) as Semester)}
                aria-label={t(lang, 'selectSemester')}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value={1}>{t(lang, 'semester1')}</option>
                <option value={2}>{t(lang, 'semester2')}</option>
              </select>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'entry' && (
            <PageTransition key="entry" className="space-y-6">
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {lang === 'am' ? selectedSubject?.nameAm : selectedSubject?.name} ·{' '}
                      {lang === 'am' ? `${grade}ኛ ክፍል - ${section}` : `Grade ${grade} - Section ${section}`}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sectionStudents.length} {t(lang, 'studentsCount')} ·{' '}
                      {selectedSubject
                        ? `${t(lang, 'quiz10')} (${selectedSubject.quizMax}%) · ${t(lang, 'assignment15')} (${selectedSubject.assignmentMax}%) · ${t(lang, 'mid25')} (${selectedSubject.midMax}%) · ${t(lang, 'final50')} (${selectedSubject.finalMax}%)`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {saveBanner && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t(lang, 'savedSuccess')}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleExportSectionSheet}
                      disabled={sectionStudents.length === 0 || !selectedSubject}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t(lang, 'exportCsv')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('subjects')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookPlus className="w-3.5 h-3.5" />
                      <span>{t(lang, 'addSubjectTitle')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAll}
                      disabled={saving || sectionStudents.length === 0 || !selectedSubject}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t(lang, 'saveAllMarks')}</span>
                    </button>
                  </div>
                </div>

                {sectionStudents.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {lang === 'am'
                      ? 'በዚህ ክፍል እና ምድብ ውስጥ የተመዘገበ ተማሪ የለም።'
                      : 'No students enrolled in this grade & section yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                          <th className="py-3 px-4 font-semibold">{t(lang, 'studentName')}</th>
                          <th className="py-3 px-3 font-semibold">{t(lang, 'studentId')}</th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                            {t(lang, 'quiz10')} ({selectedSubject?.quizMax ?? 10})
                          </th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                            {t(lang, 'assignment15')} ({selectedSubject?.assignmentMax ?? 15})
                          </th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                            {t(lang, 'mid25')} ({selectedSubject?.midMax ?? 25})
                          </th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                            {t(lang, 'final50')} ({selectedSubject?.finalMax ?? 50})
                          </th>
                          <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">{t(lang, 'total100')}</th>
                          <th className="py-3 px-3 font-semibold text-center whitespace-nowrap">{t(lang, 'gradeLetter')}</th>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">{t(lang, 'status')}</th>
                          <th className="py-3 px-4 font-semibold">{t(lang, 'remark')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {sectionStudents.map((stu) => {
                          const d = drafts[stu.id] ?? {
                            studentId: stu.id,
                            quiz: 0,
                            assignment: 0,
                            midExam: 0,
                            finalExam: 0,
                            remark: '',
                          };
                          const total = round2(d.quiz + d.assignment + d.midExam + d.finalExam);
                          const letter = computeLetterGrade(total);
                          const passedSub = total >= 50;

                          return (
                            <tr
                              key={stu.id}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                {lang === 'am' ? stu.fullNameAm : stu.fullName}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {stu.userIdCode}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={selectedSubject?.quizMax ?? 10}
                                  step={0.5}
                                  value={d.quiz}
                                  onChange={(e) =>
                                    updateField(stu.id, 'quiz', e.target.value, selectedSubject?.quizMax ?? 10)
                                  }
                                  className="w-16 px-2 py-1 text-right font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={selectedSubject?.assignmentMax ?? 15}
                                  step={0.5}
                                  value={d.assignment}
                                  onChange={(e) =>
                                    updateField(stu.id, 'assignment', e.target.value, selectedSubject?.assignmentMax ?? 15)
                                  }
                                  className="w-16 px-2 py-1 text-right font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={selectedSubject?.midMax ?? 25}
                                  step={0.5}
                                  value={d.midExam}
                                  onChange={(e) =>
                                    updateField(stu.id, 'midExam', e.target.value, selectedSubject?.midMax ?? 25)
                                  }
                                  className="w-16 px-2 py-1 text-right font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={selectedSubject?.finalMax ?? 50}
                                  step={0.5}
                                  value={d.finalExam}
                                  onChange={(e) =>
                                    updateField(stu.id, 'finalExam', e.target.value, selectedSubject?.finalMax ?? 50)
                                  }
                                  className="w-16 px-2 py-1 text-right font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                                {total}%
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-800 dark:text-blue-400">
                                {letter}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-xs font-semibold whitespace-nowrap ${
                                  passedSub
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-red-700 dark:text-red-400'
                                }`}
                              >
                                {passedSub ? t(lang, 'promoted') : t(lang, 'unpromoted')}
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="text"
                                  value={d.remark}
                                  onChange={(e) => updateRemark(stu.id, e.target.value)}
                                  placeholder="Auto remark"
                                  className="w-40 px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {liveSectionRoster.length > 0 && (
                <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {t(lang, 'liveSectionRanking')}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {gradeSubjects.length} {lang === 'am' ? 'ትምህርቶች · ≥50% Promoted' : 'subjects · ≥50% Promoted / <50% Unpromoted'}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                          <th className="py-2.5 px-3 font-semibold text-center">{t(lang, 'rank')}</th>
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'studentName')}</th>
                          <th className="py-2.5 px-3 font-semibold">{t(lang, 'studentId')}</th>
                          <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'totalScore')}</th>
                          <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'average')}</th>
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'promotionStatusLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {liveSectionRoster.map((entry) => (
                          <tr
                            key={entry.student.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-800 dark:text-blue-400">
                              #{entry.rank}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {lang === 'am' ? entry.student.fullNameAm : entry.student.fullName}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                              {entry.student.userIdCode}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                              {entry.grandTotal} / {gradeSubjects.length * 100}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-blue-800 dark:text-blue-400">
                              {entry.average.toFixed(1)}%
                            </td>
                            <td
                              className={`py-2.5 px-4 font-bold text-xs whitespace-nowrap ${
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
                </div>
              )}
            </PageTransition>
          )}

          {activeTab === 'subjects' && (
            <PageTransition key="subjects" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'addSubjectTitle')}
                </h2>

                <form onSubmit={handleCreateSubject} className="space-y-4 text-xs sm:text-sm">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'subjectNameEn')}
                    </label>
                    <input
                      type="text"
                      required
                      value={newSubNameEn}
                      onChange={(e) => setNewSubNameEn(e.target.value)}
                      placeholder="e.g. Economics"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'subjectNameAm')}
                    </label>
                    <input
                      type="text"
                      value={newSubNameAm}
                      onChange={(e) => setNewSubNameAm(e.target.value)}
                      placeholder="ለምሳሌ ኢኮኖሚክስ"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        {t(lang, 'subjectCode')}
                      </label>
                      <input
                        type="text"
                        value={newSubCode}
                        onChange={(e) => setNewSubCode(e.target.value)}
                        placeholder="ECON-11"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        {t(lang, 'department')}
                      </label>
                      <select
                        value={newSubDept}
                        onChange={(e) => setNewSubDept(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="Natural Sciences">Natural Sciences</option>
                        <option value="Social Studies">Social Studies</option>
                        <option value="Languages">Languages</option>
                        <option value="Technology">Technology</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      {t(lang, 'selectGrade')}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {([9, 10, 11, 12] as GradeLevel[]).map((g) => {
                        const selected = newSubGrades.includes(g);
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => toggleGradeSelection(g)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-blue-800 text-white border-blue-800'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {lang === 'am' ? `${g}ኛ ክፍል` : `Grade ${g}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Quiz</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={quizMax}
                        onChange={(e) => setQuizMax(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Classwork</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={assignmentMax}
                        onChange={(e) => setAssignmentMax(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Mid</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={midMax}
                        onChange={(e) => setMidMax(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500">Final</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={finalMax}
                        onChange={(e) => setFinalMax(Number(e.target.value))}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                      />
                    </div>
                  </div>

                  {subError && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {subError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t(lang, 'createSubjectBtn')}</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'navSubjects')} ({allSubjects.length})
                </h2>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <th className="py-2.5 px-4 font-semibold">{t(lang, 'subject')}</th>
                        <th className="py-2.5 px-3 font-semibold">{t(lang, 'subjectCode')}</th>
                        <th className="py-2.5 px-3 font-semibold">{t(lang, 'selectGrade')}</th>
                        <th className="py-2.5 px-3 font-semibold">Weights</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {allSubjects.map((sub) => (
                        <tr key={sub.id}>
                          <td className="py-2.5 px-4">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {lang === 'am' ? sub.nameAm : sub.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {sub.department}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {sub.code}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                            {sub.gradeLevels.join(', ')}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {sub.quizMax}/{sub.assignmentMax}/{sub.midMax}/{sub.finalMax}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {allSubjects.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteSubject(sub.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 dark:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t(lang, 'deleteSubject')}</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {activeTab === 'attendance' && (
            <PageTransition key="attendance" className="space-y-6">
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {t(lang, 'navAttendance')} ·{' '}
                    {lang === 'am' ? `${grade}ኛ ክፍል - ${section}` : `Grade ${grade} - Section ${section}`}
                  </h2>

                  <div className="flex items-center gap-3">
                    {attSavedBanner && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t(lang, 'attendanceSaved')}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={sectionStudents.length === 0}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t(lang, 'saveAttendance')}</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <th className="py-3 px-4 font-semibold">{t(lang, 'studentName')}</th>
                        <th className="py-3 px-3 font-semibold">{t(lang, 'studentId')}</th>
                        <th className="py-3 px-3 font-semibold text-right">{t(lang, 'attendanceDaysPresent')}</th>
                        <th className="py-3 px-3 font-semibold text-right">{t(lang, 'attendanceTotalDays')}</th>
                        <th className="py-3 px-3 font-semibold text-right">%</th>
                        <th className="py-3 px-4 font-semibold">{t(lang, 'conductGradeLabel')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {sectionStudents.map((stu) => {
                        const att = attDrafts[stu.id] ?? {
                          studentId: stu.id,
                          daysPresent: 85,
                          totalDays: 90,
                          conductGrade: 'A' as const,
                        };
                        const pct =
                          att.totalDays > 0
                            ? round1((att.daysPresent / att.totalDays) * 100)
                            : 0;
                        return (
                          <tr key={stu.id}>
                            <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                              {lang === 'am' ? stu.fullNameAm : stu.fullName}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-500">
                              {stu.userIdCode}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={att.totalDays}
                                value={att.daysPresent}
                                onChange={(e) =>
                                  setAttDrafts((prev) => ({
                                    ...prev,
                                    [stu.id]: {
                                      ...att,
                                      daysPresent: Math.max(0, Number(e.target.value)),
                                    },
                                  }))
                                }
                                className="w-20 px-2 py-1 text-right font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            </td>
                            <td className="py-2 px-3 text-right">
                              <input
                                type="number"
                                min={1}
                                max={220}
                                value={att.totalDays}
                                onChange={(e) =>
                                  setAttDrafts((prev) => ({
                                    ...prev,
                                    [stu.id]: {
                                      ...att,
                                      totalDays: Math.max(1, Number(e.target.value)),
                                    },
                                  }))
                                }
                                className="w-20 px-2 py-1 text-right font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold">
                              {pct}%
                            </td>
                            <td className="py-2 px-4">
                              <select
                                value={att.conductGrade}
                                onChange={(e) =>
                                  setAttDrafts((prev) => ({
                                    ...prev,
                                    [stu.id]: {
                                      ...att,
                                      conductGrade: e.target.value as 'A' | 'B' | 'C',
                                    },
                                  }))
                                }
                                className="px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              >
                                <option value="A">A — Exemplary</option>
                                <option value="B">B — Good</option>
                                <option value="C">C — Needs Guidance</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {activeTab === 'schedule' && (
            <PageTransition key="schedule" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Weekly Class Timetable Editor */}
              <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'weeklySchedule')} · Grade {grade}{section}
                </h2>
                <form onSubmit={handleAddWeeklySlot} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <select
                    value={slotDay}
                    onChange={(e) =>
                      setSlotDay(e.target.value as 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri')
                    }
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Mon">{t(lang, 'dayMon')}</option>
                    <option value="Tue">{t(lang, 'dayTue')}</option>
                    <option value="Wed">{t(lang, 'dayWed')}</option>
                    <option value="Thu">{t(lang, 'dayThu')}</option>
                    <option value="Fri">{t(lang, 'dayFri')}</option>
                  </select>
                  <input
                    type="text"
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    placeholder="08:00 – 08:50"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="text"
                    value={slotRoom}
                    onChange={(e) => setSlotRoom(e.target.value)}
                    placeholder="Room"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {sectionWeeklySlots.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">No periods scheduled yet.</p>
                  ) : (
                    sectionWeeklySlots.map((slot) => {
                      const sub = allSubjects.find((s) => s.id === slot.subjectId);
                      return (
                        <div
                          key={slot.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {slot.day} · {lang === 'am' ? sub?.nameAm : sub?.name}
                            </p>
                            <p className="text-slate-500 font-mono">
                              {slot.time} · {slot.room}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteScheduleSlot(slot.id)}
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                            aria-label="Remove slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Exam Timetable Editor */}
              <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'examTimetable')} · Grade {grade}
                </h2>
                <form onSubmit={handleAddExamItem} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="text"
                    value={examTime}
                    onChange={(e) => setExamTime(e.target.value)}
                    placeholder="08:30 – 10:30"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <input
                    type="text"
                    value={examRoom}
                    onChange={(e) => setExamRoom(e.target.value)}
                    placeholder="Main Hall"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {gradeExams.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">No exams scheduled for this grade yet.</p>
                  ) : (
                    gradeExams.map((ex) => {
                      const sub = allSubjects.find((s) => s.id === ex.subjectId);
                      return (
                        <div
                          key={ex.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {lang === 'am' ? sub?.nameAm : sub?.name}
                            </p>
                            <p className="text-slate-500 font-mono">
                              {ex.date} · {ex.time} · {ex.room}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteExamSlot(ex.id)}
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                            aria-label="Remove exam"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </PageTransition>
          )}

          {activeTab === 'summary' && (
            <PageTransition key="summary" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'classAverage')}</span>
                    <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                    <AnimatedCounter value={analytics.avg} decimals={1} suffix="%" />
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'highestScore')}</span>
                    <TrendingUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    <AnimatedCounter value={analytics.highest} decimals={1} suffix="%" />
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'lowestScore')}</span>
                    <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-700 dark:text-amber-400">
                    <AnimatedCounter value={analytics.lowest} decimals={1} suffix="%" />
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{t(lang, 'passRate')}</span>
                    <Award className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white">
                    <AnimatedCounter value={analytics.passRate} suffix="%" />
                  </p>
                </motion.div>
              </div>

              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {t(lang, 'supportNeededTitle')}
                  </h2>
                </div>

                {analytics.supportNeeded.length === 0 ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                    {t(lang, 'noSupportNeeded')}
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'rank')}</th>
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'studentName')}</th>
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'studentId')}</th>
                          <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'overallAverage')}</th>
                          <th className="py-2.5 px-4 font-semibold text-center">{t(lang, 'gradeLetter')}</th>
                          <th className="py-2.5 px-4 font-semibold">{t(lang, 'promotionStatusLabel')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {analytics.supportNeeded.map((item) => (
                          <tr key={item.student.id}>
                            <td className="py-2.5 px-4 font-mono font-bold">#{item.rank}</td>
                            <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                              {lang === 'am' ? item.student.fullNameAm : item.student.fullName}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                              {item.student.userIdCode}
                            </td>
                            <td
                              className={`py-2.5 px-4 text-right font-mono tabular-nums font-bold ${
                                item.total < 50
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {item.total}%
                            </td>
                            <td className="py-2.5 px-4 text-center font-mono font-bold">
                              {item.letter}
                            </td>
                            <td
                              className={`py-2.5 px-4 text-xs font-bold ${
                                item.promotionStatus === 'Unpromoted'
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {item.promotionStatus === 'Unpromoted'
                                ? t(lang, 'unpromoted')
                                : 'Academic Watch'}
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

          {activeTab === 'notices' && (
            <PageTransition key="teacher-notices" className="space-y-4">
              <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(lang, 'navNotices')}
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {visibleNotices.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {lang === 'am' ? item.titleAm : item.title}
                        </h3>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {item.date}
                        </span>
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
        </AnimatePresence>
      </div>
    </PortalShell>
  );
}
