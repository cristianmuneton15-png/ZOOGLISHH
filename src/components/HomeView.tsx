import { ArrowRight, BookOpen, CheckSquare, Flame, Gamepad2, Headphones, Mic, PenTool, Trophy } from 'lucide-react';
import { getRankLabel, translations } from '../data/translations';
import { AppSection, SkillType, UILang, UserProfile } from '../types';
import { MascotIllustration } from './MascotIllustration';

interface HomeViewProps {
  lang: UILang;
  profile: UserProfile;
  onNavigate: (section: AppSection, options?: { skill?: SkillType; subTab?: string }) => void;
}

export function HomeView({ lang, profile, onNavigate }: HomeViewProps) {
  const t = translations[lang];
  const accuracy =
    profile.attemptCount > 0
      ? Math.round((profile.correctCount / profile.attemptCount) * 100)
      : 0;
  const totalCompleted =
    profile.completedSkillIds.length +
    profile.completedBlankIds.length +
    profile.completedSentenceIds.length +
    profile.completedMatchIds.length;

  const skillCounts: { key: SkillType; prefix: string; icon: typeof Mic }[] = [
    { key: 'speaking', prefix: 'spk-', icon: Mic },
    { key: 'reading', prefix: 'read-', icon: BookOpen },
    { key: 'listening', prefix: 'list-', icon: Headphones },
    { key: 'writing', prefix: 'writ-', icon: PenTool },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-sm font-semibold text-violet-700">
              {t.hero.greeting} · {profile.avatarEmoji} {profile.name}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaSkills}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaBlanks}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('lessons')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaLessons}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
            <MascotIllustration className="w-28 h-28 sm:w-32 sm:h-32" />
            <p className="mt-3 font-display font-bold text-slate-900 text-lg">Captain Lotto</p>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'es'
                ? '“¡Cada palabra que practicas te acerca al nivel Master!”'
                : '“Every word you practice brings you closer to Jungle Master!”'}
            </p>
          </div>
        </div>

        {/* 4-column Learner KPI Strip */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-semibold text-slate-500">{t.stats.points}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-violet-800 tabular-nums">
              {profile.score} XP
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-semibold text-slate-500">{t.stats.rank}</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900 truncate">
              {getRankLabel(profile.score, lang)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              {t.stats.streak}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {profile.streak}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-semibold text-slate-500">{t.stats.accuracy}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {accuracy}% <span className="text-xs font-normal text-slate-500">({totalCompleted})</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Skills Quick Access Row */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {t.skills.sectionTitle}
            </h2>
            <p className="text-sm text-slate-600">{t.skills.sectionSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {skillCounts.map(({ key, prefix, icon: Icon }) => {
            const doneCount = profile.completedSkillIds.filter((id) =>
              id.startsWith(prefix)
            ).length;
            const pct = Math.round((doneCount / 5) * 100);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate('skills', { skill: key })}
                className="text-left bg-white border border-slate-200 hover:border-violet-400 rounded-xl p-5 transition-colors group shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="p-2.5 rounded-lg bg-violet-50 text-violet-700">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                    {doneCount}/5
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 group-hover:text-violet-800">
                  {t.skills.names[key]}
                </h3>
                <p className="mt-1 text-sm text-slate-600 leading-snug">
                  {t.skills.descriptions[key]}
                </p>
                <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Modules Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <CheckSquare className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
              {t.homeCards.blanksTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t.homeCards.blanksDesc}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              {profile.completedBlankIds.length}/12 Fill Blanks
            </span>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-sm font-bold text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 whitespace-nowrap"
            >
              {t.homeCards.openBtn}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
              {t.homeCards.lessonsTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t.homeCards.lessonsDesc}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              {profile.arcadeWins} Arcade · {profile.quizCorrect} Quiz
            </span>
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="text-sm font-bold text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 whitespace-nowrap"
            >
              {t.homeCards.openBtn}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Trophy className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
              {t.homeCards.progressTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {t.homeCards.progressDesc}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              {profile.bestStreak} {t.stats.bestStreak}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-sm font-bold text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 whitespace-nowrap"
            >
              {t.homeCards.openBtn}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
