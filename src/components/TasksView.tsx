import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  FILL_BLANKS_TASKS,
  MATCH_PAIR_SETS,
  SENTENCE_BUILD_TASKS,
} from '../data/curriculum';
import { getDifficultyLabel, translations } from '../data/translations';
import {
  AppSection,
  BilingualText,
  Difficulty,
  FillBlankTask,
  SkillType,
  UILang,
  UserProfile,
} from '../types';
import { playTone, speakText } from '../utils/speech';

interface TasksViewProps {
  lang: UILang;
  profile: UserProfile;
  onNavigate: (section: AppSection, options?: { skill?: SkillType }) => void;
  onRecordOutcome: (params: {
    correct: boolean;
    xp: number;
    category: string;
    label: BilingualText;
    blankId?: string;
    sentenceId?: string;
    matchId?: string;
  }) => void;
}

export function TasksView({
  lang,
  profile,
  onNavigate,
  onRecordOutcome,
}: TasksViewProps) {
  const t = translations[lang];
  const [activeTab, setActiveTab] = useState<'blanks' | 'builder' | 'missions'>('blanks');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');

  // Fill in the blanks state
  const [blankInputs, setBlankInputs] = useState<Record<string, string>>({});
  const [blankStatus, setBlankStatus] = useState<Record<string, 'correct' | 'wrong' | null>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});

  // Sentence Builder state
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [sentenceFeedback, setSentenceFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  // Match Pairs state
  const [matchSetIdx, setMatchSetIdx] = useState(0);
  const [selectedEnId, setSelectedEnId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [matchError, setMatchError] = useState(false);

  const filteredBlanks = useMemo(() => {
    if (difficultyFilter === 'all') return FILL_BLANKS_TASKS;
    return FILL_BLANKS_TASKS.filter((item) => item.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const checkBlank = (task: FillBlankTask) => {
    const raw = (blankInputs[task.id] ?? '').trim().toLowerCase();
    if (!raw) return;
    const acceptable = task.acceptableAnswers
      ? task.acceptableAnswers.map((a) => a.toLowerCase())
      : [task.answer.toLowerCase()];
    const ok = acceptable.includes(raw);

    playTone(ok ? 'success' : 'error');
    setBlankStatus((prev) => ({ ...prev, [task.id]: ok ? 'correct' : 'wrong' }));

    onRecordOutcome({
      correct: ok,
      xp: task.xp,
      category: 'Fill in the Blanks',
      label: task.topic,
      blankId: ok ? task.id : undefined,
    });
  };

  // Sentence Builder helpers
  const currentSentence = SENTENCE_BUILD_TASKS[sentenceIdx];
  const assembledSentence = pickedIndices.map((idx) => currentSentence.words[idx]).join(' ');

  const handleToggleWordToken = (idx: number) => {
    setSentenceFeedback(null);
    setPickedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const handleCheckSentence = () => {
    const ok =
      assembledSentence.trim().toLowerCase() ===
      currentSentence.targetSentence.trim().toLowerCase();
    playTone(ok ? 'success' : 'error');
    if (ok) {
      speakText(currentSentence.targetSentence, 0.9);
      setSentenceFeedback({
        ok: true,
        msg: `${t.tasks.correctFeedback} (+${currentSentence.xp} XP)`,
      });
    } else {
      setSentenceFeedback({ ok: false, msg: t.tasks.wrongFeedback });
    }
    onRecordOutcome({
      correct: ok,
      xp: currentSentence.xp,
      category: 'Sentence Builder',
      label: { es: currentSentence.promptEs, en: currentSentence.promptEn },
      sentenceId: ok ? currentSentence.id : undefined,
    });
  };

  // Match Pairs helpers
  const currentMatchSet = MATCH_PAIR_SETS[matchSetIdx];
  const shuffledEs = useMemo(() => {
    return [...currentMatchSet.pairs].sort((a, b) => a.es.localeCompare(b.es));
  }, [currentMatchSet]);

  const handleMatchEsClick = (esPairId: string) => {
    if (!selectedEnId || matchedPairIds.includes(esPairId)) return;
    if (selectedEnId === esPairId) {
      const nextMatched = [...matchedPairIds, esPairId];
      setMatchedPairIds(nextMatched);
      setSelectedEnId(null);
      setMatchError(false);
      playTone('success');

      if (nextMatched.length === currentMatchSet.pairs.length) {
        onRecordOutcome({
          correct: true,
          xp: currentMatchSet.xp,
          category: 'Match Pairs',
          label: currentMatchSet.title,
          matchId: currentMatchSet.id,
        });
      }
    } else {
      setMatchError(true);
      playTone('error');
      setTimeout(() => setMatchError(false), 500);
    }
  };

  // Weekly Missions derived dynamically from real progress
  const missions = [
    {
      id: 'm1',
      title: {
        es: 'Completa 3 ejercicios de Fill in the Blanks',
        en: 'Complete 3 Fill in the Blanks exercises',
      },
      current: Math.min(profile.completedBlankIds.length, 3),
      target: 3,
      action: () => setActiveTab('blanks'),
    },
    {
      id: 'm2',
      title: {
        es: 'Practica al menos 1 ejercicio de Speaking y 1 de Listening',
        en: 'Complete at least 1 Speaking and 1 Listening exercise',
      },
      current:
        (profile.completedSkillIds.some((id) => id.startsWith('spk-')) ? 1 : 0) +
        (profile.completedSkillIds.some((id) => id.startsWith('list-')) ? 1 : 0),
      target: 2,
      action: () => onNavigate('skills', { skill: 'speaking' }),
    },
    {
      id: 'm3',
      title: {
        es: 'Completa 1 lectura (Reading) y 1 redacción (Writing)',
        en: 'Finish 1 Reading passage and 1 Writing prompt',
      },
      current:
        (profile.completedSkillIds.some((id) => id.startsWith('read-')) ? 1 : 0) +
        (profile.completedSkillIds.some((id) => id.startsWith('writ-')) ? 1 : 0),
      target: 2,
      action: () => onNavigate('skills', { skill: 'reading' }),
    },
    {
      id: 'm4',
      title: {
        es: 'Arma 2 oraciones en el Constructor de Oraciones',
        en: 'Build 2 sentences in Sentence Builder',
      },
      current: Math.min(profile.completedSentenceIds.length, 2),
      target: 2,
      action: () => setActiveTab('builder'),
    },
    {
      id: 'm5',
      title: {
        es: 'Gana 1 partida en los Juegos Arcade o Lotto Quiz',
        en: 'Win 1 round in Arcade Games or Lotto Quiz',
      },
      current: Math.min(profile.arcadeWins + profile.quizCorrect, 1),
      target: 1,
      action: () => onNavigate('lessons'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            {t.tasks.sectionTitle}
          </h1>
          <p className="mt-1 text-slate-600">{t.tasks.sectionSubtitle}</p>
        </div>

        {/* Sub-tab Segmented Switch */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl self-start"
          role="tablist"
        >
          {(['blanks', 'builder', 'missions'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab
                  ? 'bg-white text-violet-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.tasks.tabs[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: FILL IN THE BLANKS */}
      {activeTab === 'blanks' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-sm text-slate-600">{t.tasks.blanksSubtitle}</p>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                    difficultyFilter === diff
                      ? 'bg-white text-violet-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.difficulty[diff]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredBlanks.map((task) => {
              const value = blankInputs[task.id] ?? '';
              const status = blankStatus[task.id];
              const isCompleted = profile.completedBlankIds.includes(task.id);
              const hintVisible = Boolean(openHints[task.id]);
              const fullSentence = `${task.sentenceBefore} ${task.answer} ${task.sentenceAfter}`;

              return (
                <article
                  key={task.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                      <span>
                        {task.topic[lang]} · {getDifficultyLabel(task.difficulty, lang)} ·{' '}
                        <span className="font-mono tabular-nums">+{task.xp} XP</span>
                      </span>
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.skills.completedBadge}
                        </span>
                      )}
                    </div>

                    {/* Sentence with inline input */}
                    <div className="text-lg font-semibold text-slate-900 leading-relaxed flex flex-wrap items-center gap-2">
                      <span>{task.sentenceBefore}</span>
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => {
                          setBlankInputs((prev) => ({ ...prev, [task.id]: e.target.value }));
                          setBlankStatus((prev) => ({ ...prev, [task.id]: null }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') checkBlank(task);
                        }}
                        aria-label={`${task.sentenceBefore} ___ ${task.sentenceAfter}`}
                        placeholder={t.tasks.typePlaceholder}
                        className={`w-32 px-2.5 py-1 text-center font-bold border-b-2 rounded-t bg-slate-50 focus:outline-none ${
                          status === 'correct'
                            ? 'border-emerald-600 text-emerald-800 bg-emerald-50'
                            : status === 'wrong'
                              ? 'border-rose-500 text-rose-800 bg-rose-50'
                              : 'border-violet-600 text-violet-900'
                        }`}
                      />
                      <span>{task.sentenceAfter}</span>
                    </div>

                    <p className="text-xs text-slate-500">{task.translationEs}</p>

                    {/* Word bank chips */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-slate-500">
                        {t.tasks.wordBank}:
                      </span>
                      {task.wordBank.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            setBlankInputs((prev) => ({ ...prev, [task.id]: option }));
                            setBlankStatus((prev) => ({ ...prev, [task.id]: null }));
                          }}
                          className={`px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                            value.toLowerCase() === option.toLowerCase()
                              ? 'bg-violet-700 border-violet-700 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-violet-300'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => checkBlank(task)}
                          className="px-4 py-1.5 bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                        >
                          {t.tasks.checkBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => speakText(fullSentence, 0.9)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.tasks.listenSentence}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenHints((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-violet-800 whitespace-nowrap"
                      >
                        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.tasks.hintBtn}
                      </button>
                    </div>

                    {hintVisible && (
                      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                        {task.hint[lang]}
                      </p>
                    )}

                    {status === 'correct' && (
                      <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 space-y-1">
                        <div className="font-bold">{t.tasks.correctFeedback}</div>
                        <div>
                          <strong>{t.tasks.grammarNote}:</strong> {task.grammarNote[lang]}
                        </div>
                      </div>
                    )}

                    {status === 'wrong' && (
                      <div className="text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                        {t.tasks.wrongFeedback}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SENTENCE BUILDER & PAIR MATCHING */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sentence Builder Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {t.tasks.builderTitle}
                </h2>
                <p className="text-sm text-slate-600">{t.tasks.builderSubtitle}</p>
              </div>
              <span className="font-mono text-xs font-bold text-slate-500 tabular-nums">
                {sentenceIdx + 1}/{SENTENCE_BUILD_TASKS.length}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {SENTENCE_BUILD_TASKS.map((s, idx) => {
                const done = profile.completedSentenceIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSentenceIdx(idx);
                      setPickedIndices([]);
                      setSentenceFeedback(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      idx === sentenceIdx
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : done
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    #{idx + 1} · {getDifficultyLabel(s.difficulty, lang)}
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-sm font-bold text-violet-900">
                {lang === 'es' ? currentSentence.promptEs : currentSentence.promptEn}
              </div>
              <div className="min-h-12 p-3 rounded-lg bg-white border border-dashed border-slate-300 flex flex-wrap items-center gap-2">
                {pickedIndices.length === 0 ? (
                  <span className="text-xs text-slate-400">{t.tasks.builderSubtitle}</span>
                ) : (
                  pickedIndices.map((wordIndex) => (
                    <button
                      key={`picked-${wordIndex}`}
                      type="button"
                      onClick={() => handleToggleWordToken(wordIndex)}
                      className="px-3 py-1.5 rounded-lg bg-violet-100 text-violet-900 text-sm font-bold hover:bg-violet-200"
                    >
                      {currentSentence.words[wordIndex]}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Available words pool */}
            <div className="flex flex-wrap gap-2">
              {currentSentence.words.map((word, idx) => {
                const used = pickedIndices.includes(idx);
                return (
                  <button
                    key={`${word}-${idx}`}
                    type="button"
                    disabled={used}
                    onClick={() => handleToggleWordToken(idx)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-bold transition-colors ${
                      used
                        ? 'opacity-30 bg-slate-100 border-slate-200 text-slate-400'
                        : 'bg-amber-50 border-amber-300 text-slate-900 hover:bg-amber-100'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">{currentSentence.hint[lang]}</p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pickedIndices.length === 0}
                onClick={handleCheckSentence}
                className="px-4 py-2 bg-violet-700 hover:bg-violet-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold rounded-xl transition-colors"
              >
                {t.tasks.checkBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickedIndices([]);
                  setSentenceFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.tasks.resetWords}
              </button>
            </div>

            {sentenceFeedback && (
              <div
                role="status"
                className={`p-3 rounded-xl border text-sm font-semibold ${
                  sentenceFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {sentenceFeedback.msg}
              </div>
            )}
          </section>

          {/* Pair Matching Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {t.tasks.matchTitle}
              </h2>
              <p className="text-sm text-slate-600">{t.tasks.matchSubtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {MATCH_PAIR_SETS.map((setItem, idx) => {
                const done = profile.completedMatchIds.includes(setItem.id);
                return (
                  <button
                    key={setItem.id}
                    type="button"
                    onClick={() => {
                      setMatchSetIdx(idx);
                      setSelectedEnId(null);
                      setMatchedPairIds([]);
                      setMatchError(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      idx === matchSetIdx
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : done
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {setItem.title[lang]} · {getDifficultyLabel(setItem.difficulty, lang)}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* English column */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500">English</div>
                {currentMatchSet.pairs.map((pair) => {
                  const isMatched = matchedPairIds.includes(pair.id);
                  const isSelected = selectedEnId === pair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      disabled={isMatched}
                      onClick={() => {
                        setSelectedEnId(pair.id);
                        setMatchError(false);
                        speakText(pair.en, 0.95);
                      }}
                      className={`w-full p-3 rounded-xl border text-left text-sm font-bold transition-colors flex items-center gap-2 ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : isSelected
                            ? 'bg-violet-700 border-violet-700 text-white'
                            : 'bg-white border-slate-200 text-slate-900 hover:border-violet-300'
                      }`}
                    >
                      <span aria-hidden="true">{pair.emoji}</span>
                      <span>{pair.en}</span>
                    </button>
                  );
                })}
              </div>

              {/* Spanish column */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-500">Español</div>
                {shuffledEs.map((pair) => {
                  const isMatched = matchedPairIds.includes(pair.id);
                  return (
                    <button
                      key={`es-${pair.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleMatchEsClick(pair.id)}
                      className={`w-full p-3 rounded-xl border text-left text-sm font-semibold transition-colors ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : matchError
                            ? 'bg-rose-50 border-rose-300 text-rose-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-violet-400'
                      }`}
                    >
                      {pair.es}
                    </button>
                  );
                })}
              </div>
            </div>

            {matchedPairIds.length === currentMatchSet.pairs.length && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-900 flex items-center justify-between"
              >
                <span>
                  {t.tasks.correctFeedback} (+{currentMatchSet.xp} XP)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMatchedPairIds([]);
                    setSelectedEnId(null);
                  }}
                  className="text-xs underline"
                >
                  {t.lessons.restartGame}
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: STUDY MISSIONS (ENGLISH HOMEWORK TRACKER) */}
      {activeTab === 'missions' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {t.tasks.missionsTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.tasks.missionsSubtitle}</p>
          </div>

          <div className="divide-y divide-slate-100">
            {missions.map((mission) => {
              const completed = mission.current >= mission.target;
              const pct = Math.round((mission.current / mission.target) * 100);
              return (
                <div
                  key={mission.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`w-5 h-5 shrink-0 ${
                          completed ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-slate-900">{mission.title[lang]}</span>
                    </div>
                    <div className="flex items-center gap-3 pl-7">
                      <div className="w-40 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            completed ? 'bg-emerald-500' : 'bg-violet-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {mission.current}/{mission.target} ·{' '}
                        {completed ? t.tasks.done : t.tasks.inProgress}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={mission.action}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-violet-100 hover:text-violet-900 text-slate-800 text-xs font-bold rounded-lg transition-colors self-start sm:self-center whitespace-nowrap shrink-0"
                  >
                    {t.tasks.goPractice}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
