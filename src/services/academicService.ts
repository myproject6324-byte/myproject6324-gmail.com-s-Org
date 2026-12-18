import {
  computeLetterGrade,
  getRemarkForScore,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_EXAM_TIMETABLE,
  INITIAL_RESULTS,
  INITIAL_SUBJECTS,
  INITIAL_USERS,
  INITIAL_WEEKLY_TIMETABLE,
} from '../data/mockEthiopianData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AcademicYearOption,
  AttendanceRecord,
  CalculatedSubjectResult,
  ExamScheduleItem,
  GradeLevel,
  PromotionStatus,
  RosterEntry,
  ScheduleSlot,
  SchoolAnnouncement,
  SectionLetter,
  Semester,
  SubjectDefinition,
  SubjectResult,
  UserProfile,
  UserRole,
} from '../types/academic';

const STORAGE_USERS_KEY = 'hs_portal_users_v4';
const STORAGE_SUBJECTS_KEY = 'hs_portal_subjects_v3';
const STORAGE_RESULTS_KEY = 'hs_portal_results_v3';
const STORAGE_ATTENDANCE_KEY = 'hs_portal_attendance_v3';
const STORAGE_ANNOUNCEMENTS_KEY = 'hs_portal_announcements_v3';
const STORAGE_WEEKLY_KEY = 'hs_portal_weekly_v3';
const STORAGE_EXAMS_KEY = 'hs_portal_exams_v3';
const STORAGE_YEARS_KEY = 'hs_portal_years_v1';

export function buildAcademicYearOption(codeInput: string, isDefault = false): AcademicYearOption {
  const cleanCode = codeInput.trim().replace(/[^0-9]/g, '') || '2019';
  const ecNum = Number(cleanCode);
  const gcStart = ecNum + 7;
  const gcEndShort = String((gcStart + 1) % 100).padStart(2, '0');
  return {
    id: `yr-${cleanCode}`,
    code: cleanCode,
    labelEn: `${cleanCode} E.C. (${gcStart}/${gcEndShort})`,
    labelAm: `${cleanCode} ዓ.ም`,
    isDefault,
  };
}

export const INITIAL_ACADEMIC_YEARS: AcademicYearOption[] = [
  buildAcademicYearOption('2019', true),
  buildAcademicYearOption('2020', false),
  buildAcademicYearOption('2021', false),
  buildAcademicYearOption('2022', false),
];

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function round1(val: number): number {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

function loadItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function saveItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export const loadLocalUsers = () => loadItem<UserProfile[]>(STORAGE_USERS_KEY, INITIAL_USERS);
export const saveLocalUsers = (u: UserProfile[]) => saveItem(STORAGE_USERS_KEY, u);

export const loadLocalSubjects = () => loadItem<SubjectDefinition[]>(STORAGE_SUBJECTS_KEY, INITIAL_SUBJECTS);
export const saveLocalSubjects = (s: SubjectDefinition[]) => saveItem(STORAGE_SUBJECTS_KEY, s);

export const loadLocalResults = () => loadItem<SubjectResult[]>(STORAGE_RESULTS_KEY, INITIAL_RESULTS);
export const saveLocalResults = (r: SubjectResult[]) => saveItem(STORAGE_RESULTS_KEY, r);

export const loadLocalAttendance = () => loadItem<AttendanceRecord[]>(STORAGE_ATTENDANCE_KEY, INITIAL_ATTENDANCE);
export const saveLocalAttendance = (a: AttendanceRecord[]) => saveItem(STORAGE_ATTENDANCE_KEY, a);

export const loadLocalAnnouncements = () =>
  loadItem<SchoolAnnouncement[]>(STORAGE_ANNOUNCEMENTS_KEY, INITIAL_ANNOUNCEMENTS);
export const saveLocalAnnouncements = (n: SchoolAnnouncement[]) => saveItem(STORAGE_ANNOUNCEMENTS_KEY, n);

export const loadLocalWeeklyTimetable = () =>
  loadItem<ScheduleSlot[]>(STORAGE_WEEKLY_KEY, INITIAL_WEEKLY_TIMETABLE);
export const saveLocalWeeklyTimetable = (w: ScheduleSlot[]) => saveItem(STORAGE_WEEKLY_KEY, w);

export const loadLocalExamTimetable = () =>
  loadItem<ExamScheduleItem[]>(STORAGE_EXAMS_KEY, INITIAL_EXAM_TIMETABLE);
export const saveLocalExamTimetable = (e: ExamScheduleItem[]) => saveItem(STORAGE_EXAMS_KEY, e);

export const loadLocalAcademicYears = () =>
  loadItem<AcademicYearOption[]>(STORAGE_YEARS_KEY, INITIAL_ACADEMIC_YEARS);
export const saveLocalAcademicYears = (y: AcademicYearOption[]) => saveItem(STORAGE_YEARS_KEY, y);

export async function authenticateUser(
  identifier: string,
  password: string,
  expectedRole: UserRole,
  users: UserProfile[]
): Promise<{ user: UserProfile | null; errorCode?: 'invalid' | 'inactive' }> {
  const normalized = identifier.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const matchedProfile = users.find(
      (u) =>
        u.role === expectedRole &&
        (u.userIdCode.toLowerCase() === normalized ||
          u.email.toLowerCase() === normalized)
    );
    const emailToUse = matchedProfile ? matchedProfile.email : identifier.trim();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (!error && data.user) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileRow && profileRow.role === expectedRole) {
        if (profileRow.status === 'inactive') {
          return { user: null, errorCode: 'inactive' };
        }
        return {
          user: {
            id: profileRow.id,
            userIdCode: profileRow.user_id_code,
            email: profileRow.email,
            password,
            fullName: profileRow.full_name,
            fullNameAm: profileRow.full_name_am,
            role: profileRow.role,
            grade: profileRow.grade ?? undefined,
            section: profileRow.section ?? undefined,
            subjectSpecialty: profileRow.subject_specialty ?? undefined,
            academicYear: profileRow.academic_year,
            academicYearAm: profileRow.academic_year_am,
            status: profileRow.status,
          },
        };
      }
    }
  }

  const found = users.find(
    (u) =>
      u.role === expectedRole &&
      (u.userIdCode.toLowerCase() === normalized ||
        u.email.toLowerCase() === normalized) &&
      u.password === password
  );

  if (!found) {
    return { user: null, errorCode: 'invalid' };
  }
  if (found.status === 'inactive') {
    return { user: null, errorCode: 'inactive' };
  }
  return { user: found };
}

export async function persistResultUpsert(
  updated: SubjectResult[],
  allResults: SubjectResult[]
): Promise<SubjectResult[]> {
  const map = new Map<string, SubjectResult>();
  for (const r of allResults) {
    map.set(`${r.studentId}::${r.subjectId}::${r.semester}::${r.academicYear ?? '2019'}`, r);
  }
  for (const r of updated) {
    const year = r.academicYear ?? '2019';
    const total = round2(r.quiz + r.assignment + r.midExam + r.finalExam);
    const remarks = getRemarkForScore(total);
    map.set(`${r.studentId}::${r.subjectId}::${r.semester}::${year}`, {
      ...r,
      academicYear: year,
      quiz: round2(r.quiz),
      assignment: round2(r.assignment),
      midExam: round2(r.midExam),
      finalExam: round2(r.finalExam),
      remark: r.remark.trim() ? r.remark : remarks.en,
      remarkAm: r.remarkAm.trim() ? r.remarkAm : remarks.am,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  }

  const nextResults = Array.from(map.values());

  if (isSupabaseConfigured && supabase) {
    await supabase.from('student_results').upsert(
      updated.map((r) => ({
        student_id: r.studentId,
        subject_id: r.subjectId,
        semester: r.semester,
        quiz: r.quiz,
        assignment: r.assignment,
        mid_exam: r.midExam,
        final_exam: r.finalExam,
        remark: r.remark,
        remark_am: r.remarkAm,
      })),
      { onConflict: 'student_id,subject_id,semester' }
    );
  }

  saveLocalResults(nextResults);
  return nextResults;
}

export function assignCompetitionRanks<T extends { grandTotal: number }>(
  sortedDesc: T[]
): Array<T & { rank: number }> {
  let currentRank = 1;
  return sortedDesc.map((item, idx) => {
    if (idx > 0 && item.grandTotal < sortedDesc[idx - 1].grandTotal) {
      currentRank = idx + 1;
    }
    return { ...item, rank: currentRank };
  });
}

export function getPromotionStatus(average: number): PromotionStatus {
  return average >= 50 ? 'Promoted' : 'Unpromoted';
}

export function getSubjectsForGrade(
  subjects: SubjectDefinition[],
  grade: GradeLevel
): SubjectDefinition[] {
  return subjects.filter((s) => s.gradeLevels.includes(grade));
}

export function getStudentDetailedResults(
  student: UserProfile,
  semester: Semester,
  allResults: SubjectResult[],
  allUsers: UserProfile[],
  allSubjects: SubjectDefinition[],
  academicYear: string = '2019'
): {
  rows: CalculatedSubjectResult[];
  totalScore: number;
  maxPossibleScore: number;
  average: number;
  rank: number;
  classSize: number;
  promotionStatus: PromotionStatus;
  highestSubject: CalculatedSubjectResult | null;
} {
  const grade = student.grade ?? 11;
  const activeSubjects = getSubjectsForGrade(allSubjects, grade);
  const yearResults = allResults.filter((r) => (r.academicYear ?? '2019') === academicYear);

  const classmates = allUsers.filter(
    (u) =>
      u.role === 'student' &&
      u.grade === student.grade &&
      u.section === student.section
  );
  const classmateIds = new Set(classmates.map((c) => c.id));

  const rows: CalculatedSubjectResult[] = activeSubjects.map((subject) => {
    const mine = yearResults.find(
      (r) =>
        r.studentId === student.id &&
        r.subjectId === subject.id &&
        r.semester === semester
    );

    const peerScores = yearResults
      .filter(
        (r) =>
          classmateIds.has(r.studentId) &&
          r.subjectId === subject.id &&
          r.semester === semester
      )
      .map((r) => round2(r.quiz + r.assignment + r.midExam + r.finalExam));

    const classAverage =
      peerScores.length > 0
        ? round1(peerScores.reduce((acc, v) => acc + v, 0) / peerScores.length)
        : 0;

    const quiz = mine?.quiz ?? 0;
    const assignment = mine?.assignment ?? 0;
    const midExam = mine?.midExam ?? 0;
    const finalExam = mine?.finalExam ?? 0;
    const total = round2(quiz + assignment + midExam + finalExam);

    return {
      id: mine?.id ?? `${student.id}-${subject.id}-s${semester}`,
      studentId: student.id,
      subjectId: subject.id,
      semester,
      quiz,
      assignment,
      midExam,
      finalExam,
      remark: mine?.remark ?? getRemarkForScore(total).en,
      remarkAm: mine?.remarkAm ?? getRemarkForScore(total).am,
      updatedAt: mine?.updatedAt ?? '2026-12-15',
      subject,
      total,
      letterGrade: computeLetterGrade(total),
      classAverage,
      passedSubject: total >= 50,
    };
  });

  const totalScore = round2(rows.reduce((sum, r) => sum + r.total, 0));
  const maxPossibleScore = activeSubjects.length * 100;
  const average = activeSubjects.length > 0 ? round1(totalScore / activeSubjects.length) : 0;

  const peerSummaries = classmates
    .map((peer) => {
      const peerTotal = round2(
        activeSubjects.reduce((sum, sub) => {
          const rec = yearResults.find(
            (r) =>
              r.studentId === peer.id &&
              r.subjectId === sub.id &&
              r.semester === semester
          );
          return (
            sum +
            (rec ? round2(rec.quiz + rec.assignment + rec.midExam + rec.finalExam) : 0)
          );
        }, 0)
      );
      return { studentId: peer.id, grandTotal: peerTotal };
    })
    .sort((a, b) => b.grandTotal - a.grandTotal);

  const rankedPeers = assignCompetitionRanks(peerSummaries);
  const myRank = rankedPeers.find((p) => p.studentId === student.id)?.rank ?? 1;

  const highestSubject =
    rows.length > 0
      ? rows.reduce((best, curr) => (curr.total > best.total ? curr : best), rows[0])
      : null;

  return {
    rows,
    totalScore,
    maxPossibleScore,
    average,
    rank: myRank,
    classSize: Math.max(classmates.length, 1),
    promotionStatus: getPromotionStatus(average),
    highestSubject,
  };
}

export function generateClassRoster(
  grade: GradeLevel,
  section: SectionLetter,
  semester: Semester,
  allUsers: UserProfile[],
  allResults: SubjectResult[],
  allSubjects: SubjectDefinition[],
  allAttendance: AttendanceRecord[],
  academicYear: string = '2019'
): RosterEntry[] {
  const activeSubjects = getSubjectsForGrade(allSubjects, grade);
  const yearResults = allResults.filter((r) => (r.academicYear ?? '2019') === academicYear);
  const yearAttendance = allAttendance.filter((a) => (a.academicYear ?? '2019') === academicYear);
  const students = allUsers.filter(
    (u) => u.role === 'student' && u.grade === grade && u.section === section
  );

  const rawEntries = students.map((student) => {
    const subjectTotals: Record<string, number> = {};
    let grandTotal = 0;

    for (const sub of activeSubjects) {
      const rec = yearResults.find(
        (r) =>
          r.studentId === student.id &&
          r.subjectId === sub.id &&
          r.semester === semester
      );
      const total = rec
        ? round2(rec.quiz + rec.assignment + rec.midExam + rec.finalExam)
        : 0;
      subjectTotals[sub.id] = total;
      grandTotal = round2(grandTotal + total);
    }

    const average = activeSubjects.length > 0 ? round1(grandTotal / activeSubjects.length) : 0;
    const att = yearAttendance.find(
      (a) => a.studentId === student.id && a.semester === semester
    );
    const attendancePct =
      att && att.totalDays > 0 ? round1((att.daysPresent / att.totalDays) * 100) : 95;

    return {
      student,
      subjectTotals,
      grandTotal,
      average,
      promotionStatus: getPromotionStatus(average),
      attendancePct,
      conductGrade: att?.conductGrade ?? 'A',
    };
  });

  rawEntries.sort((a, b) => b.grandTotal - a.grandTotal);
  return assignCompetitionRanks(rawEntries);
}
