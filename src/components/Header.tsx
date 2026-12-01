import { Globe } from 'lucide-react';
import { translations } from '../data/translations';
import { AppSection, UILang } from '../types';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  lang: UILang;
  onChangeLang: (lang: UILang) => void;
}

export function Header({ activeSection, onNavigate, lang, onChangeLang }: HeaderProps) {
  const t = translations[lang];

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'skills', label: t.nav.skills },
    { id: 'tasks', label: t.nav.tasks },
    { id: 'lessons', label: t.nav.lessons },
    { id: 'progress', label: t.nav.progress },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-violet-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-700 rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-700 rounded ${
                  isActive
                    ? 'text-violet-800'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-violet-700 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher (ES / EN) */}
        <div
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0"
          role="group"
          aria-label={t.langSwitchLabel}
        >
          <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5 hidden sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onChangeLang('es')}
            aria-pressed={lang === 'es'}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              lang === 'es'
                ? 'bg-violet-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ES · Español
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            aria-pressed={lang === 'en'}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              lang === 'en'
                ? 'bg-violet-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EN · English
          </button>
        </div>
      </div>

      {/* Mobile secondary navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-violet-100 text-violet-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
