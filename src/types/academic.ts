export type UserRole = 'student' | 'teacher' | 'admin';
export type Language = 'en' | 'am';
export type Semester = 1 | 2;
export type GradeLevel = 9 | 10 | 11 | 12;
export type SectionLetter = 'A' | 'B';
export type PromotionStatus = 'Promoted' | 'Unpromoted';

export interface UserProfile {
  id: string;
  userIdCode: string; // e.g., HS-11B-014
  email: string;
  password: string;
  fullName: string;
  fullNameAm: string;
  role: UserRole;
  grade?: GradeLevel;
  section?: SectionLetter;
  subjectSpecialty?: string; // for teachers
  academicYear: string;
  academicYearAm: string;
  status: 'active' | 'inactive';
}

export interface SubjectDefinition {
  id: string;
  code: string;
  name: string;
  nameAm: string;
  department: string;
  gradeLevels: GradeLevel[];
  teacherId: string;
  teacherName: string;
  teacherNameAm: string;
  quizMax: number;
  assignmentMax: number;
  midMax: number;
  finalMax: number;
}

export interface AcademicYearOption {
  id: string;
  code: string; // e.g., '2019', '2020', '2021'
  labelEn: string; // e.g., '2019 E.C. (2026/27)'
  labelAm: string; // e.g., '2019 ዓ.ም'
  isDefault?: boolean;
}

export interface SubjectResult {
  id: string;
  studentId: string;
  subjectId: string;
  semester: Semester;
  academicYear?: string; // defaults to '2019' for initial records
  quiz: number;
  assignment: number;
  midExam: number;
  finalExam: number;
  remark: string;
  remarkAm: string;
  updatedAt: string;
}

export interface CalculatedSubjectResult extends SubjectResult {
  subject: SubjectDefinition;
  total: number;
  letterGrade: string;
  classAverage: number;
  passedSubject: boolean;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  semester: Semester;
  academicYear?: string;
  daysPresent: number;
  totalDays: number;
  conductGrade: 'A' | 'B' | 'C';
}

export interface SchoolAnnouncement {
  id: string;
  title: string;
  titleAm: string;
  body: string;
  bodyAm: string;
  date: string;
  audience: 'all' | 'students' | 'teachers';
  author: string;
}

export interface ScheduleSlot {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  time: string;
  subjectId: string;
  grade: GradeLevel;
  section: SectionLetter;
  room: string;
}

export interface ExamScheduleItem {
  id: string;
  subjectId: string;
  grade: GradeLevel;
  semester: Semester;
  academicYear?: string;
  date: string;
  time: string;
  room: string;
  invigilator: string;
  invigilatorAm: string;
}

export interface RosterEntry {
  student: UserProfile;
  subjectTotals: Record<string, number>;
  grandTotal: number;
  average: number;
  rank: number;
  promotionStatus: PromotionStatus;
  attendancePct: number;
  conductGrade: 'A' | 'B' | 'C';
}
