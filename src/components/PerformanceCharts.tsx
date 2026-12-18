import { motion } from 'framer-motion';
import { useState } from 'react';
import { t } from '../i18n/translations';
import { CalculatedSubjectResult, Language } from '../types/academic';

interface PerformanceChartsProps {
  rows: CalculatedSubjectResult[];
  lang: Language;
  semester: 1 | 2;
}

export function PerformanceCharts({ rows, lang, semester }: PerformanceChartsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  // Compute progression over assessment milestones for the line chart
  const avgQuizPct =
    rows.length > 0
      ? (rows.reduce((s, r) => s + (r.quiz / 10) * 100, 0) / rows.length)
      : 0;
  const avgAssignPct =
    rows.length > 0
      ? (rows.reduce((s, r) => s + (r.assignment / 15) * 100, 0) / rows.length)
      : 0;
  const avgMidPct =
    rows.length > 0
      ? (rows.reduce((s, r) => s + (r.midExam / 25) * 100, 0) / rows.length)
      : 0;
  const avgFinalPct =
    rows.length > 0
      ? (rows.reduce((s, r) => s + (r.finalExam / 50) * 100, 0) / rows.length)
      : 0;
  const overallAvg =
    rows.length > 0
      ? rows.reduce((s, r) => s + r.total, 0) / rows.length
      : 0;

  const trendPoints = [
    { label: lang === 'am' ? 'ኩዊዝ' : 'Quiz', value: Math.round(avgQuizPct * 10) / 10 },
    { label: lang === 'am' ? 'ክፍል ሥራ' : 'Classwork', value: Math.round(avgAssignPct * 10) / 10 },
    { label: lang === 'am' ? 'ሚድ ፈተና' : 'Mid-Exam', value: Math.round(avgMidPct * 10) / 10 },
    { label: lang === 'am' ? 'ማጠቃለያ' : 'Final Exam', value: Math.round(avgFinalPct * 10) / 10 },
    {
      label: lang === 'am' ? `መንፈቅ ${semester}` : `Sem ${semester} Total`,
      value: Math.round(overallAvg * 10) / 10,
    },
  ];

  // SVG dimensions for Line Chart
  const svgW = 480;
  const svgH = 220;
  const padX = 44;
  const padY = 24;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;
  const minVal = 40;
  const maxVal = 100;

  const coords = trendPoints.map((pt, idx) => {
    const x = padX + (idx / Math.max(trendPoints.length - 1, 1)) * plotW;
    const clamped = Math.max(minVal, Math.min(maxVal, pt.value));
    const y = padY + plotH - ((clamped - minVal) / (maxVal - minVal)) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Subject Score Comparison Bar Chart */}
      <div className="xl:col-span-7 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {t(lang, 'subjectComparisonTitle')}
          </h3>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 dark:bg-blue-500" />
              <span>{t(lang, 'yourScore')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
              <span>{t(lang, 'classAvg')}</span>
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((row, idx) => {
            const subName = lang === 'am' ? row.subject.nameAm : row.subject.name;
            const isHovered = hoveredIdx === idx;
            const delta = Math.round((row.total - row.classAverage) * 10) / 10;

            return (
              <div
                key={row.subjectId}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="group space-y-1.5 p-2 -mx-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                    {subName}
                  </span>
                  <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {row.total}%
                    </span>
                    <span className="text-slate-400 dark:text-slate-500">
                      ({t(lang, 'classAvg')}: {row.classAverage}%)
                    </span>
                    {isHovered && (
                      <span
                        className={`font-semibold ${
                          delta >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {delta >= 0 ? `+${delta}` : delta}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dual Bar Track */}
                <div className="relative h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {/* Class Avg marker */}
                  <div
                    style={{ width: `${Math.min(100, row.classAverage)}%` }}
                    className="absolute inset-y-0 left-0 bg-slate-300/80 dark:bg-slate-600/70 rounded-full"
                  />
                  {/* Student Score animated bar */}
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: 0.55,
                      delay: idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      width: `${Math.min(100, row.total)}%`,
                      transformOrigin: 'left',
                    }}
                    className="relative h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Assessment Progress Over Time Line Chart */}
      <div className="xl:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {t(lang, 'progressTrendTitle')}
          </h3>
          <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
            {Math.round(overallAvg * 10) / 10}%
          </span>
        </div>

        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label={t(lang, 'progressTrendTitle')}
          >
            <defs>
              <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {[40, 60, 80, 100].map((tick) => {
              const y = padY + plotH - ((tick - minVal) / (maxVal - minVal)) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={svgW - padX}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padX - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Area Fill */}
            <motion.path
              d={areaPath}
              fill="url(#trendAreaGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            />

            {/* Animated Line */}
            <motion.path
              d={linePath}
              fill="none"
              strokeWidth={2.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-blue-700 dark:stroke-blue-400"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Interactive Nodes */}
            {coords.map((pt, idx) => {
              const active = hoveredTrendIdx === idx;
              return (
                <g
                  key={pt.label}
                  onMouseEnter={() => setHoveredTrendIdx(idx)}
                  onMouseLeave={() => setHoveredTrendIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={active ? 6.5 : 4.5}
                    className="fill-white dark:fill-slate-900 stroke-blue-700 dark:stroke-blue-400 transition-all"
                    strokeWidth={2.5}
                  />
                  <text
                    x={pt.x}
                    y={svgH - 4}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                  >
                    {pt.label}
                  </text>
                  {active && (
                    <g>
                      <rect
                        x={pt.x - 24}
                        y={pt.y - 30}
                        width={48}
                        height={20}
                        rx={4}
                        className="fill-slate-900 dark:fill-slate-100"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 16}
                        textAnchor="middle"
                        className="fill-white dark:fill-slate-900 text-[10px] font-mono font-semibold"
                      >
                        {pt.value}%
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Summary Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {lang === 'am'
              ? 'በምዘና ደረጃ የተመዘገበ አማካይ አፈጻጸም'
              : 'Normalized performance across assessment weights'}
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
            {rows.length} {lang === 'am' ? 'ትምህርቶች' : 'subjects'}
          </span>
        </div>
      </div>
    </div>
  );
}
