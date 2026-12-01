import { Award, CheckCircle2, Flame, RotateCcw, UserPlus } from 'lucide-react';
import { useState } from 'react';
import {
  FILL_BLANKS_TASKS,
  LISTENING_EXERCISES,
  MATCH_PAIR_SETS,
  READING_EXERCISES,
  SENTENCE_BUILD_TASKS,
  SPEAKING_EXERCISES,
  WRITING_EXERCISES,
} from '../data/curriculum';
import { getRankLabel, translations } from '../data/translations';
import { SkillType, UILang, UserProfile } from '../types';

interface ProgressViewProps {
  lang: UILang;
  profiles: UserProfile[];
  activeProfile: UserProfile;
  onSwitchProfile: (id: string) => void;
  onCreateProfile: (name: string, avatarEmoji: string) => void;
  onResetProfile: () => void;
}

const AVATAR_OPTIONS = ['🐵', '🦜', '🦁', '🐢', '🦊', '🐼'];

export function ProgressView({
  lang,
  profiles,
  activeProfile,
  onSwitchProfile,
  onCreateProfile,
  onResetProfile,
}: ProgressViewProps) {
  const t = translations[lang];
  const [newName, setNewName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('🦜');
  const [showResetModal, setShowResetModal] = useState(false);

  const accuracy =
    activeProfile.attemptCount > 0
      ? Math.round((activeProfile.correctCount / activeProfile.attemptCount) * 100)
      : 0;

  const skillProgress: { key: SkillType; prefix: string; total: number }[] = [
    { key: 'speaking', prefix: 'spk-', total: SPEAKING_EXERCISES.length },
    { key: 'reading', prefix: 'read-', total: READING_EXERCISES.length },
    { key: 'listening', prefix: 'list-', total: LISTENING_EXERCISES.length },
    { key: 'writing', prefix: 'writ-', total: WRITING_EXERCISES.length },
  ];

  // Difficulty mastery across all 20 skill exercises + 12 fill-in-the-blanks
  const allDifficultyItems = [
    ...SPEAKING_EXERCISES.map((e) => ({ id: e.id, difficulty: e.difficulty, type: 'skill' })),
    ...READING_EXERCISES.map((e) => ({ id: e.id, difficulty: e.difficulty, type: 'skill' })),
    ...LISTENING_EXERCISES.map((e) => ({ id: e.id, difficulty: e.difficulty, type: 'skill' })),
    ...WRITING_EXERCISES.map((e) => ({ id: e.id, difficulty: e.difficulty, type: 'skill' })),
    ...FILL_BLANKS_TASKS.map((e) => ({ id: e.id, difficulty: e.difficulty, type: 'blank' })),
  ];

  const diffBreakdown = (['beginner', 'intermediate', 'advanced'] as const).map((diff) => {
    const items = allDifficultyItems.filter((item) => item.difficulty === diff);
    const done = items.filter((item) =>
      item.type === 'skill'
        ? activeProfile.completedSkillIds.includes(item.id)
        : activeProfile.completedBlankIds.includes(item.id)
    ).length;
    return {
      diff,
      done,
      total: items.length,
      pct: items.length > 0 ? Math.round((done / items.length) * 100) : 0,
    };
  });

  const badges = [
    {
      id: 'b-first',
      unlocked: activeProfile.correctCount >= 1,
      title: { es: 'Primer Paso', en: 'First Step' },
      desc: { es: '1+ ejercicio correcto', en: '1+ correct exercise' },
    },
    {
      id: 'b-blanks',
      unlocked: activeProfile.completedBlankIds.length >= 5,
      title: { es: 'Maestro de Blanks', en: 'Blanks Specialist' },
      desc: { es: '5+ Fill in the Blanks', en: '5+ Fill in the Blanks' },
    },
    {
      id: 'b-quad',
      unlocked: skillProgress.every((sp) =>
        activeProfile.completedSkillIds.some((id) => id.startsWith(sp.prefix))
      ),
      title: { es: 'Explorador Completo', en: 'All-Rounder' },
      desc: {
        es: 'Speaking, Reading, Listening y Writing',
        en: 'All 4 core skills practiced',
      },
    },
    {
      id: 'b-streak',
      unlocked: activeProfile.bestStreak >= 5,
      title: { es: 'Racha Imparable', en: 'Hot Streak' },
      desc: { es: '5+ respuestas seguidas', en: '5+ answers in a row' },
    },
    {
      id: 'b-master',
      unlocked: activeProfile.score >= 300,
      title: { es: 'Jungle Master', en: 'Jungle Master' },
      desc: { es: '300+ puntos XP', en: '300+ XP earned' },
    },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProfile(newName, selectedAvatar);
    setNewName('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">
          {t.progress.sectionTitle}
        </h1>
        <p className="mt-1 text-slate-600">{t.progress.sectionSubtitle}</p>
      </div>

      {/* Multi-User Profile Switcher & Creator */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {t.progress.profileTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.progress.switchHint}</p>
          </div>

          <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {AVATAR_OPTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setSelectedAvatar(emoji)}
                  className={`w-7 h-7 rounded text-sm flex items-center justify-center ${
                    selectedAvatar === emoji ? 'bg-white shadow-xs' : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t.progress.addProfilePlaceholder}
              maxLength={24}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-violet-600 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold rounded-lg whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              {t.progress.addProfileBtn}
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {profiles.map((p) => {
            const isCurrent = p.id === activeProfile.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSwitchProfile(p.id)}
                className={`px-4 py-2.5 rounded-xl border text-left transition-colors flex items-center gap-2.5 ${
                  isCurrent
                    ? 'bg-violet-700 border-violet-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-violet-300'
                }`}
              >
                <span className="text-lg">{p.avatarEmoji}</span>
                <div>
                  <div className="text-sm font-bold leading-tight">{p.name}</div>
                  <div
                    className={`font-mono text-xs tabular-nums ${
                      isCurrent ? 'text-violet-100' : 'text-slate-500'
                    }`}
                  >
                    {p.score} XP · {getRankLabel(p.score, lang)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">{t.stats.points}</div>
          <div className="mt-1 font-mono text-3xl font-bold text-violet-800 tabular-nums">
            {activeProfile.score}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {getRankLabel(activeProfile.score, lang)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">{t.stats.accuracy}</div>
          <div className="mt-1 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {accuracy}%
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
            {activeProfile.correctCount}/{activeProfile.attemptCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            {t.stats.bestStreak}
          </div>
          <div className="mt-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {activeProfile.bestStreak}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t.stats.streak}: {activeProfile.streak}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">{t.progress.tasksSummary}</div>
          <div className="mt-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {activeProfile.completedBlankIds.length +
              activeProfile.completedSentenceIds.length +
              activeProfile.completedMatchIds.length}
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
            {activeProfile.arcadeWins} Arcade · {activeProfile.quizCorrect} Quiz
          </div>
        </div>
      </section>

      {/* Skill Mastery + Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {t.progress.skillsMastery}
          </h2>
          <div className="space-y-4">
            {skillProgress.map((sp) => {
              const done = activeProfile.completedSkillIds.filter((id) =>
                id.startsWith(sp.prefix)
              ).length;
              const pct = Math.round((done / sp.total) * 100);
              return (
                <div key={sp.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{t.skills.names[sp.key]}</span>
                    <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                      {done}/{sp.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-violet-700 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {activeProfile.completedBlankIds.length}/{FILL_BLANKS_TASKS.length}
                </div>
                <div className="text-xs text-slate-500">Fill Blanks</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {activeProfile.completedSentenceIds.length}/{SENTENCE_BUILD_TASKS.length}
                </div>
                <div className="text-xs text-slate-500">Sentences</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {activeProfile.completedMatchIds.length}/{MATCH_PAIR_SETS.length}
                </div>
                <div className="text-xs text-slate-500">Matches</div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {t.progress.difficultyMastery}
          </h2>
          <div className="space-y-4">
            {diffBreakdown.map((item) => (
              <div key={item.diff} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">{t.difficulty[item.diff]}</span>
                  <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                    {item.done}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      item.diff === 'beginner'
                        ? 'bg-emerald-500'
                        : item.diff === 'intermediate'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-3">{t.progress.badgesTitle}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                    b.unlocked
                      ? 'bg-amber-50/70 border-amber-200 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <Award
                    className={`w-5 h-5 shrink-0 ${
                      b.unlocked ? 'text-amber-600' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-xs font-bold">{b.title[lang]}</div>
                    <div className="text-[11px]">{b.desc[lang]}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Activity Log & Reset */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {t.progress.activityTitle}
          </h2>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t.progress.resetProgressBtn}
          </button>
        </div>

        {activeProfile.activityLog.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">{t.progress.emptyActivity}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeProfile.activityLog.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      entry.correct ? 'text-emerald-600' : 'text-rose-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-slate-900">{entry.label[lang]}</span>
                  <span className="text-xs text-slate-500">· {entry.category}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs text-slate-500 tabular-nums">
                  {entry.xpEarned > 0 && (
                    <span className="font-bold text-emerald-700">+{entry.xpEarned} XP</span>
                  )}
                  <span>
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Safe In-App Reset Confirmation Modal */}
      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-lg">
            <h3 id="reset-modal-title" className="font-display text-xl font-bold text-slate-900">
              {t.progress.resetModalTitle}
            </h3>
            <p className="text-sm text-slate-600">{t.progress.resetModalBody}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                {t.progress.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProfile();
                  setShowResetModal(false);
                }}
                className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                {t.progress.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
