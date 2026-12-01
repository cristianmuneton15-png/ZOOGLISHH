import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LESSON_CATEGORIES } from '../data/curriculum';
import { getDifficultyLabel, translations } from '../data/translations';
import {
  BilingualText,
  Difficulty,
  LessonCategoryKey,
  UILang,
  UserProfile,
} from '../types';
import { playTone, speakText } from '../utils/speech';

interface LessonsArcadeViewProps {
  lang: UILang;
  profile: UserProfile;
  onRecordOutcome: (params: {
    correct: boolean;
    xp: number;
    category: string;
    label: BilingualText;
    lessonItemKey?: string;
    isArcadeWin?: boolean;
    isQuizCorrect?: boolean;
  }) => void;
}

export function LessonsArcadeView({
  lang,
  profile,
  onRecordOutcome,
}: LessonsArcadeViewProps) {
  const t = translations[lang];
  const [subTab, setSubTab] = useState<'vocab' | 'quiz' | 'arcade'>('vocab');

  // Vocabulary Lessons state
  const [catKey, setCatKey] = useState<LessonCategoryKey>('alphabet');
  const [lessonLevel, setLessonLevel] = useState<Difficulty | 'all'>('all');
  const [wordIndex, setWordIndex] = useState(0);

  // Quiz state
  const [quizDifficulty, setQuizDifficulty] = useState<Difficulty | 'all'>('all');
  const [quizState, setQuizState] = useState<{
    targetEn: string;
    targetEs: string;
    targetEmoji: string;
    category: string;
    options: string[];
    chosen: string | null;
  } | null>(null);

  // Arcade Games state
  const [arcadeTab, setArcadeTab] = useState<'memory' | 'catcher' | 'spelling'>('memory');

  // Flatten all lesson items
  const allItems = useMemo(() => {
    return LESSON_CATEGORIES.flatMap((c) =>
      c.items.map((item) => ({
        ...item,
        categoryTitle: c.title[lang],
      }))
    );
  }, [lang]);

  const activeCategory =
    LESSON_CATEGORIES.find((c) => c.key === catKey) ?? LESSON_CATEGORIES[0];

  const filteredLessonItems = useMemo(() => {
    if (lessonLevel === 'all') return activeCategory.items;
    return activeCategory.items.filter((i) => i.level === lessonLevel);
  }, [activeCategory, lessonLevel]);

  const safeWordIndex = Math.min(wordIndex, Math.max(0, filteredLessonItems.length - 1));
  const currentWord = filteredLessonItems[safeWordIndex];

  const generateQuizQuestion = useCallback(
    (diff: Difficulty | 'all') => {
      const pool =
        diff === 'all' ? allItems : allItems.filter((i) => i.level === diff);
      const source = pool.length >= 3 ? pool : allItems;
      const target = source[Math.floor(Math.random() * source.length)];
      const wrong: string[] = [];
      while (wrong.length < 2) {
        const cand = source[Math.floor(Math.random() * source.length)];
        if (cand.en !== target.en && !wrong.includes(cand.en)) {
          wrong.push(cand.en);
        }
      }
      const options = [target.en, ...wrong].sort(() => Math.random() - 0.5);
      setQuizState({
        targetEn: target.en,
        targetEs: target.es,
        targetEmoji: target.emoji,
        category: target.categoryTitle,
        options,
        chosen: null,
      });
    },
    [allItems]
  );

  useEffect(() => {
    if (!quizState) {
      generateQuizQuestion(quizDifficulty);
    }
  }, [quizState, quizDifficulty, generateQuizQuestion]);

  const handleSelectQuizOption = (opt: string) => {
    if (!quizState || quizState.chosen !== null) return;
    const isCorrect = opt === quizState.targetEn;
    setQuizState({ ...quizState, chosen: opt });
    playTone(isCorrect ? 'success' : 'error');
    if (isCorrect) {
      speakText('Excellent! ' + quizState.targetEn, 0.95);
    } else {
      speakText(quizState.targetEn, 0.9);
    }
    onRecordOutcome({
      correct: isCorrect,
      xp: 15,
      category: "Lotto's Quiz",
      label: { es: `Quiz: ${quizState.targetEs}`, en: `Quiz: ${quizState.targetEn}` },
      isQuizCorrect: isCorrect,
    });
  };

  const handleListenWord = () => {
    if (!currentWord) return;
    speakText(currentWord.en.replace('—', ','), 0.88);
    const key = `${catKey}-${currentWord.en}`;
    if (!profile.viewedLessonItems.includes(key)) {
      onRecordOutcome({
        correct: true,
        xp: 5,
        category: 'Lesson',
        label: { es: `Vocabulario: ${currentWord.en}`, en: `Lesson: ${currentWord.en}` },
        lessonItemKey: key,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            {t.lessons.sectionTitle}
          </h1>
          <p className="mt-1 text-slate-600">{t.lessons.sectionSubtitle}</p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl self-start"
          role="tablist"
        >
          {(['vocab', 'quiz', 'arcade'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={subTab === tab}
              onClick={() => setSubTab(tab)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subTab === tab
                  ? 'bg-white text-violet-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.lessons.tabs[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 1: VOCABULARY LESSONS */}
      {subTab === 'vocab' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Categories sidebar */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 content-start">
            {LESSON_CATEGORIES.map((cat) => {
              const selected = cat.key === catKey;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setCatKey(cat.key);
                    setWordIndex(0);
                  }}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'bg-violet-700 border-violet-700 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-violet-300'
                  }`}
                >
                  <div className="text-2xl">{cat.emoji}</div>
                  <div className="mt-2 font-display font-bold text-base">
                    {cat.title[lang]}
                  </div>
                  <div
                    className={`mt-0.5 text-xs leading-snug ${
                      selected ? 'text-violet-100' : 'text-slate-500'
                    }`}
                  >
                    {cat.description[lang]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Flashcard Viewer */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="text-sm font-bold text-slate-700">
                {activeCategory.emoji} {activeCategory.title[lang]}
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setLessonLevel(lvl);
                      setWordIndex(0);
                    }}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap ${
                      lessonLevel === lvl
                        ? 'bg-white text-violet-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.difficulty[lvl]}
                  </button>
                ))}
              </div>
            </div>

            {currentWord && (
              <div className="text-center space-y-4 py-4">
                <div className="text-6xl" aria-hidden="true">
                  {currentWord.emoji}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  {getDifficultyLabel(currentWord.level, lang)}
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-violet-800">
                  {currentWord.en}
                </h2>
                <p className="text-xl font-semibold text-slate-700">{currentWord.es}</p>

                <div className="max-w-md mx-auto p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                  <p className="font-semibold text-slate-900">“{currentWord.exampleEn}”</p>
                  <p className="text-slate-500">{currentWord.exampleEs}</p>
                </div>

                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleListenWord}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    {t.lessons.listen}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(currentWord.exampleEn, 0.9)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-xl transition-colors"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    {t.lessons.example}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setWordIndex(
                    (i) => (i - 1 + filteredLessonItems.length) % filteredLessonItems.length
                  )
                }
                className="inline-flex items-center gap-1 text-sm font-bold text-slate-700 hover:text-slate-900"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                {t.lessons.prev}
              </button>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {safeWordIndex + 1} / {filteredLessonItems.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setWordIndex((i) => (i + 1) % filteredLessonItems.length)
                }
                className="inline-flex items-center gap-1 text-sm font-bold text-violet-700 hover:text-violet-900"
              >
                {t.lessons.next}
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: LOTTO'S QUIZ */}
      {subTab === 'quiz' && quizState && (
        <section className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-500">{quizState.category}</span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => {
                    setQuizDifficulty(diff);
                    generateQuizQuestion(diff);
                  }}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap ${
                    quizDifficulty === diff
                      ? 'bg-white text-violet-800 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t.difficulty[diff]}
                </button>
              ))}
            </div>
          </div>

          <div className="text-5xl" aria-hidden="true">
            {quizState.targetEmoji}
          </div>

          <h2 className="font-display text-2xl font-bold text-slate-900">
            {t.lessons.quizQuestionPrefix} “{quizState.targetEs}”?
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {quizState.options.map((opt) => {
              const isChosen = quizState.chosen === opt;
              const isCorrect = opt === quizState.targetEn;
              let style =
                'bg-slate-50 border-slate-200 text-slate-900 hover:border-violet-400';
              if (quizState.chosen !== null) {
                if (isCorrect) {
                  style = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                } else if (isChosen) {
                  style = 'bg-rose-50 border-rose-400 text-rose-900';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={quizState.chosen !== null}
                  onClick={() => handleSelectQuizOption(opt)}
                  className={`p-4 rounded-xl border text-base font-bold transition-colors ${style}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizState.chosen !== null && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-sm font-semibold ${
                quizState.chosen === quizState.targetEn
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {quizState.chosen === quizState.targetEn
                ? `${t.lessons.quizCorrect} (+15 XP)`
                : `${t.lessons.quizWrong} ${quizState.targetEn}.`}
            </div>
          )}

          <button
            type="button"
            onClick={() => generateQuizQuestion(quizDifficulty)}
            className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors"
          >
            {t.lessons.newQuestion}
          </button>
        </section>
      )}

      {/* SUBTAB 3: ARCADE GAMES */}
      {subTab === 'arcade' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(['memory', 'catcher', 'spelling'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setArcadeTab(g)}
                className={`px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${
                  arcadeTab === g
                    ? 'bg-violet-700 border-violet-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {t.lessons.arcadeTabs[g]}
              </button>
            ))}
          </div>

          {arcadeTab === 'memory' && (
            <MemoryGame
              lang={lang}
              items={allItems}
              onWin={(xp) =>
                onRecordOutcome({
                  correct: true,
                  xp,
                  category: 'Arcade: Memory',
                  label: { es: 'Jungle Memory completado', en: 'Jungle Memory cleared' },
                  isArcadeWin: true,
                })
              }
            />
          )}

          {arcadeTab === 'catcher' && (
            <WordCatcherGame
              lang={lang}
              items={allItems}
              onCatch={(wordEn) =>
                onRecordOutcome({
                  correct: true,
                  xp: 20,
                  category: 'Arcade: Word Catcher',
                  label: { es: `Atrapó: ${wordEn}`, en: `Caught: ${wordEn}` },
                  isArcadeWin: true,
                })
              }
            />
          )}

          {arcadeTab === 'spelling' && (
            <SpellingSafariGame
              lang={lang}
              items={allItems}
              onWin={(wordEn) =>
                onRecordOutcome({
                  correct: true,
                  xp: 20,
                  category: 'Arcade: Spelling Safari',
                  label: { es: `Deletreó: ${wordEn}`, en: `Spelled: ${wordEn}` },
                  isArcadeWin: true,
                })
              }
            />
          )}
        </div>
      )}
    </div>
  );
}

interface SimpleItem {
  en: string;
  es: string;
  emoji: string;
}

function MemoryGame({
  lang,
  items,
  onWin,
}: {
  lang: UILang;
  items: SimpleItem[];
  onWin: (xp: number) => void;
}) {
  const t = translations[lang];
  const [cards, setCards] = useState<{ uid: string; matchId: string; display: string }[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);

  const initBoard = useCallback(() => {
    const cleanItems = items.filter((i) => !i.en.includes('—'));
    const pool = [...cleanItems].sort(() => Math.random() - 0.5).slice(0, 4);
    const deck = pool.flatMap((item) => [
      { uid: `${item.en}-text`, matchId: item.en, display: item.en },
      { uid: `${item.en}-emoji`, matchId: item.en, display: item.emoji },
    ]);
    deck.sort(() => Math.random() - 0.5);
    setCards(deck);
    setFlipped([]);
    setMatched([]);
  }, [items]);

  useEffect(() => {
    initBoard();
  }, [initBoard]);

  const handleFlip = (index: number) => {
    const card = cards[index];
    if (!card || flipped.includes(index) || matched.includes(card.matchId) || flipped.length >= 2)
      return;
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const c1 = cards[nextFlipped[0]];
      const c2 = cards[nextFlipped[1]];
      if (c1.matchId === c2.matchId) {
        const nextMatched = [...matched, c1.matchId];
        setMatched(nextMatched);
        setFlipped([]);
        playTone('success');
        speakText(c1.matchId, 0.95);
        if (nextMatched.length === 4) {
          onWin(25);
        }
      } else {
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-5 shadow-xs">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          {t.lessons.arcadeTabs.memory}
        </h2>
        <p className="text-sm text-slate-600">{t.lessons.memoryDesc}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
        {cards.map((card, idx) => {
          const isRevealed = flipped.includes(idx) || matched.includes(card.matchId);
          const isSolved = matched.includes(card.matchId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`h-24 rounded-xl border font-bold text-lg flex items-center justify-center p-2 transition-colors ${
                isSolved
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : isRevealed
                    ? 'bg-white border-violet-600 text-slate-900'
                    : 'bg-violet-700 border-violet-700 text-white hover:bg-violet-800'
              }`}
            >
              {isRevealed ? card.display : '?'}
            </button>
          );
        })}
      </div>

      {matched.length === 4 && (
        <p className="text-sm font-bold text-emerald-700">{t.tasks.correctFeedback} (+25 XP)</p>
      )}

      <button
        type="button"
        onClick={initBoard}
        className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl"
      >
        {t.lessons.restartGame}
      </button>
    </div>
  );
}

function WordCatcherGame({
  lang,
  items,
  onCatch,
}: {
  lang: UILang;
  items: SimpleItem[];
  onCatch: (wordEn: string) => void;
}) {
  const t = translations[lang];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [target, setTarget] = useState<SimpleItem>(() => items[0]);
  const [running, setRunning] = useState(false);
  const basketXRef = useRef(190);
  const animRef = useRef<number | null>(null);

  const pickTarget = useCallback(() => {
    const clean = items.filter((i) => !i.en.includes('—'));
    return clean[Math.floor(Math.random() * clean.length)];
  }, [items]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!running) return;
      if (e.key === 'ArrowLeft') basketXRef.current = Math.max(10, basketXRef.current - 26);
      if (e.key === 'ArrowRight') basketXRef.current = Math.min(390, basketXRef.current + 26);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clean = items.filter((i) => !i.en.includes('—'));
    const falling = Array.from({ length: 4 }, (_, i) => {
      const obj = i === 0 ? target : clean[Math.floor(Math.random() * clean.length)];
      return {
        x: 25 + Math.random() * (canvas.width - 65),
        y: -i * 75 - 20,
        emoji: obj.emoji,
        isTarget: obj.en === target.en,
        speed: 1.4 + Math.random() * 1.1,
      };
    });

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(1, '#F0FDF4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Basket
      ctx.font = '34px sans-serif';
      ctx.fillText('🧺', basketXRef.current, canvas.height - 14);

      for (const item of falling) {
        item.y += item.speed;
        ctx.font = '30px sans-serif';
        ctx.fillText(item.emoji, item.x, item.y);

        if (
          item.y >= canvas.height - 46 &&
          item.x >= basketXRef.current - 20 &&
          item.x <= basketXRef.current + 46
        ) {
          if (item.isTarget) {
            playTone('success');
            onCatch(target.en);
            const next = pickTarget();
            setTarget(next);
            speakText(next.en, 0.95);
            return;
          } else {
            playTone('error');
            item.y = -30;
            item.x = 25 + Math.random() * (canvas.width - 65);
          }
        }

        if (item.y > canvas.height + 20) {
          item.y = -25;
          item.x = 25 + Math.random() * (canvas.width - 65);
        }
      }

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [running, target, items, onCatch, pickTarget]);

  const startRound = () => {
    const next = pickTarget();
    setTarget(next);
    setRunning(true);
    speakText(next.en, 0.95);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4 shadow-xs">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          {t.lessons.arcadeTabs.catcher}
        </h2>
        <p className="text-sm text-slate-600">
          {t.lessons.catcherDesc}{' '}
          <strong className="text-violet-800 text-base">
            {target.en} {target.emoji}
          </strong>
        </p>
      </div>

      <canvas
        ref={canvasRef}
        width={450}
        height={280}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const scaleX = e.currentTarget.width / rect.width;
          basketXRef.current = Math.max(
            8,
            Math.min(395, (e.clientX - rect.left) * scaleX - 20)
          );
        }}
        className="mx-auto max-w-full rounded-xl border border-slate-300 cursor-ew-resize"
      />

      <div>
        <button
          type="button"
          onClick={startRound}
          className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl"
        >
          {t.lessons.startCatcher}
        </button>
      </div>
    </div>
  );
}

function SpellingSafariGame({
  lang,
  items,
  onWin,
}: {
  lang: UILang;
  items: SimpleItem[];
  onWin: (wordEn: string) => void;
}) {
  const t = translations[lang];
  const cleanItems = useMemo(
    () => items.filter((i) => /^[a-zA-Z]{3,8}$/.test(i.en)),
    [items]
  );

  const [current, setCurrent] = useState<SimpleItem>(() => cleanItems[0]);
  const [pool, setPool] = useState<{ letter: string; used: boolean }[]>([]);
  const [slots, setSlots] = useState<(number | null)[]>([]);
  const [status, setStatus] = useState<'idle' | 'won' | 'wrong'>('idle');

  const initWord = useCallback(() => {
    const chosen = cleanItems[Math.floor(Math.random() * cleanItems.length)];
    const letters = chosen.en
      .toUpperCase()
      .split('')
      .sort(() => Math.random() - 0.5)
      .map((letter) => ({ letter, used: false }));
    setCurrent(chosen);
    setPool(letters);
    setSlots(Array(chosen.en.length).fill(null));
    setStatus('idle');
    speakText(chosen.en, 0.9);
  }, [cleanItems]);

  useEffect(() => {
    initWord();
  }, [initWord]);

  const handlePickLetter = (poolIdx: number) => {
    if (pool[poolIdx].used || status === 'won') return;
    const emptySlotIdx = slots.findIndex((s) => s === null);
    if (emptySlotIdx === -1) return;

    const nextPool = pool.map((p, i) => (i === poolIdx ? { ...p, used: true } : p));
    const nextSlots = slots.map((s, i) => (i === emptySlotIdx ? poolIdx : s));
    setPool(nextPool);
    setSlots(nextSlots);

    if (!nextSlots.includes(null)) {
      const formed = nextSlots.map((idx) => nextPool[idx as number].letter).join('');
      if (formed === current.en.toUpperCase()) {
        setStatus('won');
        playTone('success');
        speakText(current.en, 0.95);
        onWin(current.en);
      } else {
        setStatus('wrong');
        playTone('error');
      }
    }
  };

  const handleReturnSlot = (slotIdx: number) => {
    const poolIdx = slots[slotIdx];
    if (poolIdx === null || status === 'won') return;
    setPool((prev) => prev.map((p, i) => (i === poolIdx ? { ...p, used: false } : p)));
    setSlots((prev) => prev.map((s, i) => (i === slotIdx ? null : s)));
    setStatus('idle');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-5 shadow-xs">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          {t.lessons.arcadeTabs.spelling}
        </h2>
        <p className="text-sm text-slate-600">{t.lessons.spellingDesc}</p>
      </div>

      <div className="text-6xl" aria-hidden="true">
        {current.emoji}
      </div>

      {/* Slots */}
      <div className="flex justify-center gap-2 flex-wrap">
        {slots.map((poolIdx, idx) => (
          <button
            key={`slot-${idx}`}
            type="button"
            onClick={() => handleReturnSlot(idx)}
            className={`w-11 h-11 rounded-xl border-2 font-mono text-xl font-bold flex items-center justify-center ${
              poolIdx !== null
                ? 'border-violet-600 bg-violet-50 text-violet-900'
                : 'border-dashed border-slate-300 text-slate-300'
            }`}
          >
            {poolIdx !== null ? pool[poolIdx].letter : ''}
          </button>
        ))}
      </div>

      {/* Letter pool */}
      <div className="flex justify-center gap-2 flex-wrap">
        {pool.map((item, idx) => (
          <button
            key={`pool-${idx}`}
            type="button"
            disabled={item.used}
            onClick={() => handlePickLetter(idx)}
            className={`w-11 h-11 rounded-xl font-mono text-xl font-bold transition-colors ${
              item.used
                ? 'opacity-25 bg-slate-100 text-slate-400'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs'
            }`}
          >
            {item.letter}
          </button>
        ))}
      </div>

      {status === 'won' && (
        <p className="text-sm font-bold text-emerald-700">{t.tasks.correctFeedback} (+20 XP)</p>
      )}
      {status === 'wrong' && (
        <p className="text-sm font-bold text-rose-700">{t.tasks.wrongFeedback}</p>
      )}

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setPool((prev) => prev.map((p) => ({ ...p, used: false })));
            setSlots(Array(current.en.length).fill(null));
            setStatus('idle');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-xl"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {t.lessons.clearSlots}
        </button>
        <button
          type="button"
          onClick={initWord}
          className="px-5 py-2 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl"
        >
          {t.lessons.nextWord}
        </button>
      </div>
    </div>
  );
}
