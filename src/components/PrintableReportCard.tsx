import { motion } from 'framer-motion';
import { GraduationCap, Printer, X } from 'lucide-react';
import { useState } from 'react';
import { t } from '../i18n/translations';
import {
  AttendanceRecord,
  CalculatedSubjectResult,
  Language,
  PromotionStatus,
  Semester,
  UserProfile,
} from '../types/academic';

interface PrintableReportCardProps {
  student: UserProfile;
  semester: Semester;
  rows: CalculatedSubjectResult[];
  totalScore: number;
  maxPossibleScore: number;
  average: number;
  rank: number;
  classSize: number;
  promotionStatus: PromotionStatus;
  attendance?: AttendanceRecord;
  academicYearLabel?: string;
  lang: Language;
  onClose: () => void;
}

const CREST_IMAGE = '/src/assets/images/high_school_crest_1797553860685.jpg';

export function PrintableReportCard({
  student,
  semester,
  rows,
  totalScore,
  maxPossibleScore,
  average,
  rank,
  classSize,
  promotionStatus,
  attendance,
  academicYearLabel,
  lang,
  onClose,
}: PrintableReportCardProps) {
  const [crestErr, setCrestErr] = useState(false);

  const attendancePct =
    attendance && attendance.totalDays > 0
      ? ((attendance.daysPresent / attendance.totalDays) * 100).toFixed(1)
      : '98.5';
  const conductGrade = attendance?.conductGrade ?? 'A';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-4xl bg-white text-slate-900 rounded-xl border border-slate-200 shadow-2xl overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 border-b border-slate-200 no-print">
          <p className="text-sm font-semibold text-slate-900">
            {t(lang, 'reportCardTitle')}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t(lang, 'printNow')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(lang, 'close')}</span>
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Institutional Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-blue-900">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 p-1 shrink-0 bg-white">
                {!crestErr ? (
                  <img
                    src={CREST_IMAGE}
                    alt="High School Crest"
                    referrerPolicy="no-referrer"
                    onError={() => setCrestErr(true)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <GraduationCap className="w-full h-full text-blue-900 p-2" />
                )}
              </div>
              <div className="space-y-0.5">
                <h2 className="text-xl font-bold tracking-tight text-blue-950">
                  {t(lang, 'schoolFullName')}
                </h2>
                <p className="text-xs text-slate-600">
                  {t(lang, 'reportCardMinistry')}
                </p>
                <p className="text-xs font-semibold text-slate-800">
                  {t(lang, 'reportCardTitle')} ·{' '}
                  {semester === 1 ? t(lang, 'semester1') : t(lang, 'semester2')}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-slate-600 space-y-0.5">
              <p className="font-semibold text-slate-900">
                {academicYearLabel ??
                  (lang === 'am' ? student.academicYearAm : student.academicYear)}
              </p>
              <p className="font-mono">
                {t(lang, 'studentId')}: {student.userIdCode}
              </p>
            </div>
          </div>

          {/* Student Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <div>
              <p className="text-slate-500">{t(lang, 'studentName')}</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {lang === 'am' ? student.fullNameAm : student.fullName}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{t(lang, 'gradeSection')}</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {lang === 'am'
                  ? `${student.grade}ኛ ክፍል - ${student.section}`
                  : `Grade ${student.grade} - Section ${student.section}`}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{t(lang, 'overallAverage')}</p>
              <p className="font-mono tabular-nums font-bold text-blue-900 mt-0.5">
                {average.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-slate-500">{t(lang, 'classRank')}</p>
              <p className="font-mono tabular-nums font-bold text-emerald-700 mt-0.5">
                {rank} / {classSize}
              </p>
            </div>
          </div>

          {/* Transcript Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="py-2.5 px-3 font-semibold">{t(lang, 'subject')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'quiz10')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'assignment15')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'mid25')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'final50')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'total100')}</th>
                  <th className="py-2.5 px-3 font-semibold text-center">{t(lang, 'gradeLetter')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t(lang, 'remark')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row) => (
                  <tr key={row.subjectId}>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {lang === 'am' ? row.subject.nameAm : row.subject.name}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.quiz}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.assignment}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.midExam}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.finalExam}</td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums font-bold ${
                        row.total >= 50 ? 'text-slate-900' : 'text-red-700'
                      }`}
                    >
                      {row.total}
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-semibold text-blue-900">
                      {row.letterGrade}
                    </td>
                    <td className="py-2 px-3 text-slate-600">
                      {lang === 'am' ? row.remarkAm : row.remark}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold">
                  <td className="py-2.5 px-3 text-slate-900" colSpan={5}>
                    {t(lang, 'totalScore')} &amp; {t(lang, 'overallAverage')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-900">
                    {totalScore} / {maxPossibleScore}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-blue-900">
                    {average.toFixed(1)}%
                  </td>
                  <td
                    className={`py-2.5 px-3 font-bold ${
                      promotionStatus === 'Promoted' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {promotionStatus === 'Promoted'
                      ? t(lang, 'promoted')
                      : t(lang, 'unpromoted')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="space-y-4 text-xs text-slate-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-slate-900">{t(lang, 'conduct')}:</strong>{' '}
                {conductGrade} · {attendancePct}%
              </span>
              <span>{t(lang, 'gradingScale')}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6">
              <div className="pt-10 border-t border-slate-300">
                <p className="font-semibold text-slate-900">{t(lang, 'homeroomTeacher')}</p>
              </div>
              <div className="pt-10 border-t border-slate-300">
                <p className="font-semibold text-slate-900">{t(lang, 'principalSignature')}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
