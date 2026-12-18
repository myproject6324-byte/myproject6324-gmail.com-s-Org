import { AnimatePresence, motion } from 'framer-motion';
import {
  GraduationCap,
  Languages,
  Lock,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import { t } from '../i18n/translations';
import { Language, UserProfile } from '../types/academic';

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

interface PortalShellProps {
  user: UserProfile;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const CREST_IMAGE = '/src/assets/images/high_school_crest_1797553860685.jpg';

export function PortalShell({
  user,
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  navItems,
  activeTab,
  onSelectTab,
  onSignOut,
  children,
}: PortalShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestError, setCrestError] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeTab);
  const roleLabel =
    user.role === 'student'
      ? t(lang, 'roleStudent')
      : user.role === 'teacher'
      ? t(lang, 'roleTeacher')
      : t(lang, 'roleAdmin');

  const displayName = lang === 'am' ? user.fullNameAm : user.fullName;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="space-y-6">
        {/* High School Brand Header */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white p-0.5 shrink-0">
            {!crestError ? (
              <img
                src={CREST_IMAGE}
                alt="High School Crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <GraduationCap className="w-full h-full text-blue-800 p-1" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {t(lang, 'schoolFullName')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {roleLabel}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Portal Navigation">
          {navItems.map((item) => {
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-800 text-white dark:bg-blue-700'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer: Authenticated User Info & Sign Out */}
      <div className="space-y-3.5 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="px-2 space-y-0.5">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {displayName}
          </p>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
            {user.userIdCode}
          </p>
        </div>

        {(user.role === 'student' || user.role === 'teacher') && (
          <div className="mx-1 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-start gap-2 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
            <Lock className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <span>{t(lang, 'contactAdminForReset')}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{t(lang, 'signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-68 max-w-[85vw] h-full z-10"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate">
                {roleLabel}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {activeNav?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>{lang === 'en' ? 'አማርኛ' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle dark mode"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
