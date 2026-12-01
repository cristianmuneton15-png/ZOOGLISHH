import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  Mic,
  MicOff,
  PenTool,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LISTENING_EXERCISES,
  READING_EXERCISES,
  SPEAKING_EXERCISES,
  WRITING_EXERCISES,
} from '../data/curriculum';
import { getDifficultyLabel, translations } from '../data/translations';
import {
  BilingualText,
  Difficulty,
  ListeningExercise,
  ReadingExercise,
  SkillType,
  SpeakingExercise,
  UILang,
  UserProfile,
  WritingExercise,
} from '../types';
import {
  createSpeechRecognition,
  isSpeechRecognitionAvailable,
  playTone,
  speakText,
} from '../utils/speech';

interface SkillsViewProps {
  lang: UILang;
  profile: UserProfile;
  initialSkill?: SkillType;
  onRecordOutcome: (params: {
    correct: boolean;
    xp: number;
    category: string;
    label: BilingualText;
    skillId?: string;
  }) => void;
}

export function SkillsView({
  lang,
  profile,
  initialSkill = 'speaking',
  onRecordOutcome,
}: SkillsViewProps) {
  const t = translations[lang];
  const [activeSkill, setActiveSkill] = useState<SkillType>(initialSkill);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');
  const [exerciseIdx, setExerciseIdx] = useState(0);

  // Speaking state
  const [isRecording, setIsRecording] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [speakingFeedback, setSpeakingFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const recRef = useRef<ReturnType<typeof createSpeechRecognition>>(null);

  // Reading state
  const [readingSelections, setReadingSelections] = useState<Record<string, number>>({});
  const [readingSubmitted, setReadingSubmitted] = useState(false);

  // Listening state
  const [listeningSpeed, setListeningSpeed] = useState<0.75 | 1 | 1.15>(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const [listeningChoice, setListeningChoice] = useState<number | null>(null);
  const [listeningSubmitted, setListeningSubmitted] = useState(false);

  // Writing state
  const [writingText, setWritingText] = useState('');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [writingFeedback, setWritingFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setActiveSkill(initialSkill);
  }, [initialSkill]);

  const exercisesForSkill = useMemo(() => {
    const list =
      activeSkill === 'speaking'
        ? SPEAKING_EXERCISES
        : activeSkill === 'reading'
          ? READING_EXERCISES
          : activeSkill === 'listening'
            ? LISTENING_EXERCISES
            : WRITING_EXERCISES;

    if (difficultyFilter === 'all') return list;
    return list.filter((ex) => ex.difficulty === difficultyFilter);
  }, [activeSkill, difficultyFilter]);

  const safeIdx = Math.min(exerciseIdx, Math.max(0, exercisesForSkill.length - 1));
  const current = exercisesForSkill[safeIdx];

  // Reset per-exercise ephemeral state when changing exercise
  useEffect(() => {
    setIsRecording(false);
    recRef.current?.stop();
    setSpokenTranscript('');
    setSpeakingFeedback(null);
    setReadingSelections({});
    setReadingSubmitted(false);
    setShowTranscript(false);
    setListeningChoice(null);
    setListeningSubmitted(false);
    setWritingText('');
    setShowModelAnswer(false);
    setWritingFeedback(null);
  }, [activeSkill, safeIdx, difficultyFilter]);

  const skillMeta: { id: SkillType; icon: typeof Mic; prefix: string }[] = [
    { id: 'speaking', icon: Mic, prefix: 'spk-' },
    { id: 'reading', icon: BookOpen, prefix: 'read-' },
    { id: 'listening', icon: Headphones, prefix: 'list-' },
    { id: 'writing', icon: PenTool, prefix: 'writ-' },
  ];

  const handleToggleMic = (ex: SpeakingExercise) => {
    if (isRecording) {
      recRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!isSpeechRecognitionAvailable()) {
      setSpeakingFeedback({ ok: false, msg: t.skills.micUnavailable });
      return;
    }

    setSpokenTranscript('');
    setSpeakingFeedback(null);

    const rec = createSpeechRecognition(
      (res) => {
        setSpokenTranscript(res.transcript);
        const normalized = res.transcript.toLowerCase();
        const matches = ex.keywords.filter((kw) => normalized.includes(kw.toLowerCase()));
        const ratio = matches.length / ex.keywords.length;
        if (ratio >= 0.5) {
          playTone('success');
          setSpeakingFeedback({ ok: true, msg: `${t.skills.pronunciationMatch} (+${ex.xp} XP)` });
          onRecordOutcome({
            correct: true,
            xp: ex.xp,
            category: 'Speaking',
            label: ex.title,
            skillId: ex.id,
          });
        } else {
          playTone('error');
          setSpeakingFeedback({ ok: false, msg: t.skills.pronunciationRetry });
          onRecordOutcome({
            correct: false,
            xp: 0,
            category: 'Speaking',
            label: ex.title,
          });
        }
      },
      () => {
        setIsRecording(false);
        setSpeakingFeedback({ ok: false, msg: t.skills.micUnavailable });
      },
      () => setIsRecording(false)
    );

    if (rec) {
      recRef.current = rec;
      setIsRecording(true);
      rec.start();
    }
  };

  const handleManualSpeakingConfirm = (ex: SpeakingExercise) => {
    playTone('success');
    setSpeakingFeedback({ ok: true, msg: `${t.skills.pronunciationMatch} (+${ex.xp} XP)` });
    onRecordOutcome({
      correct: true,
      xp: ex.xp,
      category: 'Speaking',
      label: ex.title,
      skillId: ex.id,
    });
  };

  const handleReadingSubmit = (ex: ReadingExercise) => {
    setReadingSubmitted(true);
    const allCorrect = ex.questions.every((q) => readingSelections[q.id] === q.correctIndex);
    if (allCorrect) {
      playTone('success');
    } else {
      playTone('error');
    }
    onRecordOutcome({
      correct: allCorrect,
      xp: ex.xp,
      category: 'Reading',
      label: ex.title,
      skillId: allCorrect ? ex.id : undefined,
    });
  };

  const handleListeningSubmit = (ex: ListeningExercise) => {
    if (listeningChoice === null) return;
    setListeningSubmitted(true);
    const ok = listeningChoice === ex.correctIndex;
    playTone(ok ? 'success' : 'error');
    onRecordOutcome({
      correct: ok,
      xp: ex.xp,
      category: 'Listening',
      label: ex.title,
      skillId: ok ? ex.id : undefined,
    });
  };

  const handleWritingVerify = (ex: WritingExercise) => {
    const words = writingText
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const lower = writingText.toLowerCase();
    const hasAllKeywords = ex.requiredKeywords.every((kw) => lower.includes(kw.toLowerCase()));
    const ok = words.length >= ex.minWords && hasAllKeywords;

    playTone(ok ? 'success' : 'error');
    setWritingFeedback({
      ok,
      msg: ok ? `${t.skills.writingSuccess} (+${ex.xp} XP)` : t.skills.writingIncomplete,
    });

    onRecordOutcome({
      correct: ok,
      xp: ex.xp,
      category: 'Writing',
      label: ex.title,
      skillId: ok ? ex.id : undefined,
    });
  };

  const difficultyStyles: Record<Difficulty, string> = {
    beginner: 'text-emerald-700',
    intermediate: 'text-amber-700',
    advanced: 'text-rose-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            {t.skills.sectionTitle}
          </h1>
          <p className="mt-1 text-slate-600">{t.skills.sectionSubtitle}</p>
        </div>

        {/* Difficulty Filter Segmented Control */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl self-start"
          role="group"
          aria-label="Difficulty filter"
        >
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => {
                setDifficultyFilter(diff);
                setExerciseIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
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

      {/* 4 Skill Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {skillMeta.map(({ id, icon: Icon, prefix }) => {
          const isSelected = activeSkill === id;
          const completedCount = profile.completedSkillIds.filter((s) =>
            s.startsWith(prefix)
          ).length;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveSkill(id);
                setExerciseIdx(0);
              }}
              className={`p-4 rounded-xl border text-left transition-colors ${
                isSelected
                  ? 'bg-violet-700 border-violet-700 text-white'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-violet-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    isSelected ? 'text-violet-100' : 'text-slate-500'
                  }`}
                >
                  {completedCount}/5
                </span>
              </div>
              <div className="mt-2 font-display text-lg font-bold">{t.skills.names[id]}</div>
            </button>
          );
        })}
      </div>

      {/* Main Exercise Workspace */}
      {current && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          {/* Exercise Stepper Bar (5 exercises) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              {exercisesForSkill.map((ex, i) => {
                const isDone = profile.completedSkillIds.includes(ex.id);
                const isCurrent = i === safeIdx;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setExerciseIdx(i)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      isCurrent
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : isDone
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-mono tabular-nums">#{ex.order}</span>
                    <span>·</span>
                    <span>{getDifficultyLabel(ex.difficulty, lang)}</span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {/* Clean unboxed metadata */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span className={difficultyStyles[current.difficulty]}>
                {getDifficultyLabel(current.difficulty, lang)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">+{current.xp} XP</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  profile.completedSkillIds.includes(current.id)
                    ? 'text-emerald-700 font-bold'
                    : 'text-slate-500'
                }
              >
                {profile.completedSkillIds.includes(current.id)
                  ? t.skills.completedBadge
                  : t.skills.pendingBadge}
              </span>
            </div>
          </div>

          {/* Exercise Title */}
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {current.order}. {current.title[lang]}
            </h2>
          </div>

          {/* SPEAKING EXERCISE UI */}
          {current.skill === 'speaking' && (
            <div className="space-y-6">
              <p className="text-slate-600">{current.prompt[lang]}</p>

              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xl sm:text-2xl font-display font-bold text-violet-900 leading-snug">
                  “{current.targetSentence}”
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm">
                  <div>
                    <span className="font-semibold text-slate-500">{t.skills.phoneticLabel}: </span>
                    <span className="font-mono text-slate-800">{current.phoneticGuide}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500">{t.skills.translationLabel}: </span>
                    <span className="text-slate-800">{current.translationEs}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => speakText(current.targetSentence, 0.88)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  {t.skills.listenModel}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleMic(current)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                      {t.skills.stopRecording}
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" aria-hidden="true" />
                      {t.skills.recordVoice}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleManualSpeakingConfirm(current)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {t.skills.practicePronounce}
                </button>
              </div>

              <p className="text-sm text-slate-600">
                <strong className="text-slate-800">{t.skills.tipLabel}:</strong> {current.tip[lang]}
              </p>

              {spokenTranscript && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                  <span className="font-semibold text-slate-600">{t.skills.heardText} </span>
                  <span className="font-bold text-slate-900">“{spokenTranscript}”</span>
                </div>
              )}

              {speakingFeedback && (
                <div
                  role="status"
                  className={`p-4 rounded-xl border text-sm font-semibold ${
                    speakingFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {speakingFeedback.msg}
                </div>
              )}
            </div>
          )}

          {/* READING EXERCISE UI */}
          {current.skill === 'reading' && (
            <div className="space-y-6">
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-violet-900">
                    {current.passageTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => speakText(current.passage, 0.9)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-violet-300 text-slate-800 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-violet-700" aria-hidden="true" />
                    {t.skills.listenModel}
                  </button>
                </div>
                <p className="text-base sm:text-lg text-slate-800 leading-relaxed max-w-3xl">
                  {current.passage}
                </p>

                <div className="pt-3 border-t border-slate-200/80">
                  <span className="text-xs font-bold text-slate-500">
                    {t.skills.glossaryLabel}:{' '}
                  </span>
                  <span className="text-xs text-slate-700">
                    {current.glossary.map((g, idx) => (
                      <span key={g.word}>
                        <strong>{g.word}</strong> ({g.meaningEs})
                        {idx < current.glossary.length - 1 ? ' · ' : ''}
                      </span>
                    ))}
                  </span>
                </div>
              </div>

              <div className="space-y-5">
                {current.questions.map((q, qIndex) => {
                  const selected = readingSelections[q.id];
                  return (
                    <div key={q.id} className="space-y-2.5">
                      <p className="font-semibold text-slate-900">
                        {qIndex + 1}. {q.question[lang]}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const isChosen = selected === optIdx;
                          const isCorrect = optIdx === q.correctIndex;
                          let style =
                            'bg-white border-slate-200 text-slate-800 hover:border-violet-300';
                          if (readingSubmitted) {
                            if (isCorrect) {
                              style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold';
                            } else if (isChosen) {
                              style = 'bg-rose-50 border-rose-300 text-rose-900';
                            }
                          } else if (isChosen) {
                            style = 'bg-violet-50 border-violet-600 text-violet-900 font-bold';
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={readingSubmitted}
                              onClick={() =>
                                setReadingSelections((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`p-3 rounded-xl border text-sm text-left transition-colors ${style}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {readingSubmitted && (
                        <p className="text-xs text-slate-600">{q.explanation[lang]}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  readingSubmitted ||
                  current.questions.some((q) => readingSelections[q.id] === undefined)
                }
                onClick={() => handleReadingSubmit(current)}
                className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
              >
                {t.skills.checkAnswers}
              </button>
            </div>
          )}

          {/* LISTENING EXERCISE UI */}
          {current.skill === 'listening' && (
            <div className="space-y-6">
              <p className="text-slate-600">{current.instruction[lang]}</p>

              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => speakText(current.audioScript, listeningSpeed)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    {t.skills.playAudio}
                  </button>

                  <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                    <span className="text-xs font-semibold text-slate-500 px-2">
                      {t.skills.speedLabel}:
                    </span>
                    {([0.75, 1, 1.15] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setListeningSpeed(spd)}
                        className={`px-2.5 py-1 text-xs font-mono font-bold rounded ${
                          listeningSpeed === spd
                            ? 'bg-violet-100 text-violet-900'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-violet-800 whitespace-nowrap"
                >
                  {showTranscript ? (
                    <>
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                      {t.skills.hideTranscript}
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      {t.skills.showTranscript}
                    </>
                  )}
                </button>
              </div>

              {showTranscript && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-sm text-slate-800">
                  “{current.audioScript}”
                </div>
              )}

              <div className="space-y-3">
                <p className="font-semibold text-slate-900">{current.question[lang]}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {current.options.map((opt, idx) => {
                    const isChosen = listeningChoice === idx;
                    const isCorrect = idx === current.correctIndex;
                    let style =
                      'bg-white border-slate-200 text-slate-800 hover:border-violet-300';
                    if (listeningSubmitted) {
                      if (isCorrect) {
                        style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold';
                      } else if (isChosen) {
                        style = 'bg-rose-50 border-rose-300 text-rose-900';
                      }
                    } else if (isChosen) {
                      style = 'bg-violet-50 border-violet-600 text-violet-900 font-bold';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={listeningSubmitted}
                        onClick={() => setListeningChoice(idx)}
                        className={`p-3.5 rounded-xl border text-sm text-left transition-colors ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {listeningSubmitted && (
                <div
                  role="status"
                  className={`p-4 rounded-xl border text-sm ${
                    listeningChoice === current.correctIndex
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {current.explanation[lang]}
                </div>
              )}

              <button
                type="button"
                disabled={listeningSubmitted || listeningChoice === null}
                onClick={() => handleListeningSubmit(current)}
                className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
              >
                {t.skills.checkAnswers}
              </button>
            </div>
          )}

          {/* WRITING EXERCISE UI */}
          {current.skill === 'writing' && (
            <WritingPanel
              ex={current}
              lang={lang}
              text={writingText}
              onChangeText={setWritingText}
              showModel={showModelAnswer}
              onToggleModel={() => setShowModelAnswer((v) => !v)}
              feedback={writingFeedback}
              onVerify={() => handleWritingVerify(current)}
            />
          )}

          {/* Prev / Next Exercise Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setExerciseIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-slate-700 hover:text-slate-900 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              {t.skills.prevExercise}
            </button>

            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {t.skills.exerciseLabel} {safeIdx + 1} {t.skills.of} {exercisesForSkill.length}
            </span>

            <button
              type="button"
              disabled={safeIdx >= exercisesForSkill.length - 1}
              onClick={() =>
                setExerciseIdx((i) => Math.min(exercisesForSkill.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-violet-700 hover:text-violet-900 disabled:opacity-40 whitespace-nowrap"
            >
              {t.skills.nextExercise}
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WritingPanel({
  ex,
  lang,
  text,
  onChangeText,
  showModel,
  onToggleModel,
  feedback,
  onVerify,
}: {
  ex: WritingExercise;
  lang: UILang;
  text: string;
  onChangeText: (v: string) => void;
  showModel: boolean;
  onToggleModel: () => void;
  feedback: { ok: boolean; msg: string } | null;
  onVerify: () => void;
}) {
  const t = translations[lang];
  const wordsCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const lower = text.toLowerCase();

  return (
    <div className="space-y-5">
      <p className="text-slate-700">{ex.prompt[lang]}</p>

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
        <div className="font-semibold text-slate-700">{ex.starterHint[lang]}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
          <span className="text-xs font-bold text-slate-500">{t.skills.requiredWords}:</span>
          {ex.requiredKeywords.map((kw) => {
            const matched = lower.includes(kw.toLowerCase());
            return (
              <span
                key={kw}
                className={`text-xs font-mono font-bold ${
                  matched ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {matched ? '✓ ' : '○ '}
                {kw}
              </span>
            );
          })}
        </div>
      </div>

      <div>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder={t.skills.writeHere}
          className="w-full p-4 rounded-xl border border-slate-300 focus:border-violet-600 focus:outline-none text-slate-900 text-base leading-relaxed"
        />
        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
          <span>
            {t.skills.wordCount}: <strong>{wordsCount}</strong> / {ex.minWords} {t.skills.minWords}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onVerify}
          className="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
        >
          {t.skills.verifyWriting}
        </button>

        <button
          type="button"
          onClick={onToggleModel}
          className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
        >
          {showModel ? t.skills.hideModel : t.skills.showModel}
        </button>
      </div>

      {showModel && (
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-900">{t.skills.showModel}</span>
            <button
              type="button"
              onClick={() => speakText(ex.modelAnswer, 0.9)}
              className="inline-flex items-center gap-1 text-xs font-bold text-violet-800 hover:underline"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              {t.skills.listenModel}
            </button>
          </div>
          <p className="text-sm text-slate-900 font-medium">“{ex.modelAnswer}”</p>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-sm font-semibold ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.msg}
        </div>
      )}
    </div>
  );
}
