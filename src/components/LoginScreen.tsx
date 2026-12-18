import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Languages,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { t } from '../i18n/translations';
import { AcademicYearOption, Language, UserRole } from '../types/academic';

interface LoginScreenProps {
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onLogin: (
    identifier: string,
    password: string,
    role: UserRole
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  activeYear?: AcademicYearOption;
}

const CAMPUS_IMAGE = '/src/assets/images/ethiopian_campus_hero_1797553080912.jpg';
const CREST_IMAGE = '/src/assets/images/high_school_crest_1797553860685.jpg';

export function LoginScreen({
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  onLogin,
  activeYear,
}: LoginScreenProps) {
  const activeYearText = activeYear
    ? lang === 'am'
      ? activeYear.labelAm
      : activeYear.labelEn
    : t(lang, 'academicYearLabel');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [campusImgError, setCampusImgError] = useState(false);
  const [crestImgError, setCrestImgError] = useState(false);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setError('');
    setLoading(true);
    const res = await onLogin(identifier, password, selectedRole);
    setLoading(false);
    if (!res.ok) {
      setError(res.errorMessage || t(lang, 'invalidCredentials'));
    }
  };

  const roleCards: Array<{
    role: UserRole;
    title: string;
    desc: string;
    icon: typeof GraduationCap;
    cardGradient: string;
    iconBg: string;
    accentBorder: string;
    glowClass: string;
    idPlaceholder: string;
  }> = [
    {
      role: 'student',
      title: t(lang, 'studentCardTitle'),
      desc: t(lang, 'studentCardDesc'),
      icon: GraduationCap,
      cardGradient: 'from-blue-600 via-blue-800 to-indigo-950',
      iconBg: 'bg-white/15 text-blue-50 ring-1 ring-white/25',
      accentBorder: 'border-blue-300/35 hover:border-blue-200/80',
      glowClass: 'bg-blue-400/25',
      idPlaceholder: 'HS-11B-014',
    },
    {
      role: 'teacher',
      title: t(lang, 'teacherCardTitle'),
      desc: t(lang, 'teacherCardDesc'),
      icon: BookOpen,
      cardGradient: 'from-emerald-600 via-teal-800 to-emerald-950',
      iconBg: 'bg-white/15 text-emerald-50 ring-1 ring-white/25',
      accentBorder: 'border-emerald-300/35 hover:border-emerald-200/80',
      glowClass: 'bg-emerald-400/25',
      idPlaceholder: 'HS-TCH-101',
    },
    {
      role: 'admin',
      title: t(lang, 'adminCardTitle'),
      desc: t(lang, 'adminCardDesc'),
      icon: ShieldCheck,
      cardGradient: 'from-slate-800 via-indigo-900 to-slate-950',
      iconBg: 'bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/30',
      accentBorder: 'border-amber-300/35 hover:border-amber-200/80',
      glowClass: 'bg-amber-400/20',
      idPlaceholder: lang === 'am' ? 'የአስተዳደር መለያ (Admin ID)' : 'Admin ID',
    },
  ];

  const activeCard = roleCards.find((c) => c.role === selectedRole);

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-slate-950 text-white">
      {/* Full-bleed High School Campus Backdrop + Layered Atmospheric Lighting */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {!campusImgError ? (
          <img
            src={CAMPUS_IMAGE}
            alt="High School Campus"
            referrerPolicy="no-referrer"
            onError={() => setCampusImgError(true)}
            className="w-full h-full object-cover scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/88 via-blue-950/78 to-slate-950/94" />

        {/* Subtle architectural coordinate grid */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        {/* Animated atmospheric depth orbs */}
        <motion.div
          animate={{ x: [0, 36, 0], y: [0, -24, 0], opacity: [0.24, 0.4, 0.24] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 w-[30rem] h-[30rem] rounded-full bg-blue-500/30 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -28, 0], y: [0, 28, 0], opacity: [0.2, 0.36, 0.2] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-28 -right-24 w-[32rem] h-[32rem] rounded-full bg-emerald-500/25 blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.12, 0.22, 0.12] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[36rem] h-[20rem] rounded-full bg-indigo-500/20 blur-3xl"
        />
      </div>

      {/* Top Navigation Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl overflow-hidden bg-white p-1 shrink-0 shadow-lg ring-2 ring-white/20">
            {!crestImgError ? (
              <img
                src={CREST_IMAGE}
                alt="High School Crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <GraduationCap className="w-full h-full text-blue-900 p-1" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
              {t(lang, 'schoolFullName')}
            </p>
            <p className="text-xs text-slate-300 truncate">
              {activeYearText} · {t(lang, 'campusBadge')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-4 h-4 text-emerald-300" />
            <span>{lang === 'en' ? 'አማርኛ' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Animated Centerpiece */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-8 w-full max-w-6xl mx-auto">
        <AnimatePresence mode="wait">
          {!selectedRole ? (
            /* STEP 1: LARGE VIBRANT ROLE SELECTION CARDS */
            <motion.div
              key="role-selection-stage"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full space-y-10"
            >
              <div className="text-center max-w-3xl mx-auto space-y-3">
                <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tracking-wide text-emerald-300">
                  <Sparkles className="w-4 h-4" />
                  <span>{t(lang, 'portalSubtitle')}</span>
                </p>
                <h1
                  className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight drop-shadow-sm"
                  style={{ textWrap: 'balance' }}
                >
                  {t(lang, 'selectRoleHeading')}
                </h1>
                <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto">
                  {t(lang, 'selectRoleSubheading')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                {roleCards.map((card, index) => {
                  const Icon = card.icon;
                  return (
                    <motion.button
                      key={card.role}
                      type="button"
                      onClick={() => handleSelectRole(card.role)}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.38,
                        delay: index * 0.09,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -8, scale: 1.02 }}
                      whileTap={{ scale: 0.99 }}
                      className={`group relative flex flex-col justify-between text-left p-8 sm:p-9 min-h-[296px] rounded-2xl bg-gradient-to-br ${card.cardGradient} border ${card.accentBorder} shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] transition-colors cursor-pointer overflow-hidden`}
                    >
                      {/* Decorative corner aura inside each role card */}
                      <div
                        className={`absolute -top-12 -right-12 w-44 h-44 rounded-full ${card.glowClass} blur-2xl opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`}
                      />

                      <div className="space-y-6 relative z-10">
                        <div
                          className={`w-16 h-16 rounded-2xl ${card.iconBg} flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105`}
                        >
                          <Icon className="w-8 h-8" />
                        </div>

                        <div className="space-y-2.5">
                          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                            {card.title}
                          </h2>
                          <p className="text-sm text-slate-100/90 leading-relaxed">
                            {card.desc}
                          </p>
                        </div>
                      </div>

                      <div className="relative z-10 pt-6 mt-5 border-t border-white/15 flex items-center justify-between gap-2 text-sm font-semibold text-white">
                        <span className="truncate">
                          {t(lang, 'continueAs')} {card.title}
                        </span>
                        <ArrowRight className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1.5" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            /* STEP 2: ID & PASSWORD CREDENTIAL ENTRY AFTER ROLE SELECTION */
            <motion.div
              key={`login-form-${selectedRole}`}
              initial={{ opacity: 0, scale: 0.97, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl text-slate-900 dark:text-slate-100 border border-white/25 dark:border-slate-700/80 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.7)] overflow-hidden"
            >
              {/* Selected Role Header Banner */}
              {activeCard && (
                <div
                  className={`p-6 sm:p-7 bg-gradient-to-r ${activeCard.cardGradient} text-white flex items-center justify-between gap-4`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl ${activeCard.iconBg} flex items-center justify-center shrink-0`}
                    >
                      <activeCard.icon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-200 truncate">
                        {t(lang, 'schoolFullName')}
                      </p>
                      <h2 className="text-xl font-bold tracking-tight truncate">
                        {activeCard.title}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRole(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t(lang, 'changeRole')}</span>
                  </button>
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-6">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t(lang, 'signInTitle')}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    {t(lang, 'signInSubtitle')}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-id"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t(lang, 'userIdOrEmail')}
                    </label>
                    <input
                      id="login-id"
                      type="text"
                      required
                      autoFocus
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={activeCard?.idPlaceholder ?? t(lang, 'userIdPlaceholder')}
                      className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-pass"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t(lang, 'password')}
                    </label>
                    <div className="relative">
                      <input
                        id="login-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-3 pr-11 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs font-medium text-red-700 dark:text-red-300"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-xl shadow-md transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>{loading ? t(lang, 'signingIn') : t(lang, 'signInButton')}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </form>

                {/* Admin-only Credential Governance Notice */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {t(lang, 'contactAdminForReset')}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>{t(lang, 'schoolFullName')} · {activeYearText}</span>
        <span>{t(lang, 'privacyNotice')}</span>
      </footer>
    </div>
  );
}
