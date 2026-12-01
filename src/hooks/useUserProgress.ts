import { useCallback, useEffect, useState } from 'react';
import { ActivityLogEntry, BilingualText, UserProfile } from '../types';

const STORAGE_KEY = 'zooglish_profiles_v2';
const ACTIVE_ID_KEY = 'zooglish_active_profile_v2';

function createDefaultProfile(name = 'Explorador', avatarEmoji = '🐵'): UserProfile {
  return {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    avatarEmoji,
    createdAt: new Date().toISOString(),
    score: 0,
    correctCount: 0,
    attemptCount: 0,
    streak: 0,
    bestStreak: 0,
    completedSkillIds: [],
    completedBlankIds: [],
    completedSentenceIds: [],
    completedMatchIds: [],
    viewedLessonItems: [],
    arcadeWins: 0,
    quizCorrect: 0,
    activityLog: [],
  };
}

function loadInitialProfiles(): { profiles: UserProfile[]; activeId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const savedActive = localStorage.getItem(ACTIVE_ID_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validActive = parsed.some((p) => p.id === savedActive)
          ? (savedActive as string)
          : parsed[0].id;
        return { profiles: parsed, activeId: validActive };
      }
    }
  } catch {
    // Fallback to default
  }
  const initial = createDefaultProfile('Explorador 1', '🐵');
  return { profiles: [initial], activeId: initial.id };
}

export function useUserProgress() {
  const [state, setState] = useState<{ profiles: UserProfile[]; activeId: string }>(() =>
    loadInitialProfiles()
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.profiles));
      localStorage.setItem(ACTIVE_ID_KEY, state.activeId);
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeProfile =
    state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0];

  const updateActive = useCallback((updater: (profile: UserProfile) => UserProfile) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === prev.activeId ? updater(p) : p)),
    }));
  }, []);

  const recordOutcome = useCallback(
    (params: {
      correct: boolean;
      xp: number;
      category: string;
      label: BilingualText;
      skillId?: string;
      blankId?: string;
      sentenceId?: string;
      matchId?: string;
      lessonItemKey?: string;
      isArcadeWin?: boolean;
      isQuizCorrect?: boolean;
    }) => {
      updateActive((profile) => {
        const alreadyCompletedSkill =
          params.skillId && profile.completedSkillIds.includes(params.skillId);
        const alreadyCompletedBlank =
          params.blankId && profile.completedBlankIds.includes(params.blankId);
        const alreadyCompletedSentence =
          params.sentenceId && profile.completedSentenceIds.includes(params.sentenceId);
        const alreadyCompletedMatch =
          params.matchId && profile.completedMatchIds.includes(params.matchId);
        const alreadyViewedLesson =
          params.lessonItemKey && profile.viewedLessonItems.includes(params.lessonItemKey);

        const isFirstCompletion =
          (params.skillId && !alreadyCompletedSkill) ||
          (params.blankId && !alreadyCompletedBlank) ||
          (params.sentenceId && !alreadyCompletedSentence) ||
          (params.matchId && !alreadyCompletedMatch) ||
          (params.lessonItemKey && !alreadyViewedLesson) ||
          params.isArcadeWin ||
          params.isQuizCorrect;

        const earnedXp = params.correct ? (isFirstCompletion ? params.xp : Math.max(5, Math.round(params.xp / 4))) : 0;
        const nextStreak = params.correct ? profile.streak + 1 : 0;

        const entry: ActivityLogEntry = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: new Date().toISOString(),
          category: params.category,
          label: params.label,
          xpEarned: earnedXp,
          correct: params.correct,
        };

        return {
          ...profile,
          score: profile.score + earnedXp,
          correctCount: profile.correctCount + (params.correct ? 1 : 0),
          attemptCount: profile.attemptCount + 1,
          streak: nextStreak,
          bestStreak: Math.max(profile.bestStreak, nextStreak),
          completedSkillIds:
            params.correct && params.skillId && !alreadyCompletedSkill
              ? [...profile.completedSkillIds, params.skillId]
              : profile.completedSkillIds,
          completedBlankIds:
            params.correct && params.blankId && !alreadyCompletedBlank
              ? [...profile.completedBlankIds, params.blankId]
              : profile.completedBlankIds,
          completedSentenceIds:
            params.correct && params.sentenceId && !alreadyCompletedSentence
              ? [...profile.completedSentenceIds, params.sentenceId]
              : profile.completedSentenceIds,
          completedMatchIds:
            params.correct && params.matchId && !alreadyCompletedMatch
              ? [...profile.completedMatchIds, params.matchId]
              : profile.completedMatchIds,
          viewedLessonItems:
            params.lessonItemKey && !alreadyViewedLesson
              ? [...profile.viewedLessonItems, params.lessonItemKey]
              : profile.viewedLessonItems,
          arcadeWins: profile.arcadeWins + (params.isArcadeWin ? 1 : 0),
          quizCorrect: profile.quizCorrect + (params.isQuizCorrect ? 1 : 0),
          activityLog: [entry, ...profile.activityLog].slice(0, 25),
        };
      });
    },
    [updateActive]
  );

  const switchProfile = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeId: id }));
  }, []);

  const createProfile = useCallback((name: string, avatarEmoji = '🦜') => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const fresh = createDefaultProfile(trimmed, avatarEmoji);
    setState((prev) => ({
      profiles: [...prev.profiles, fresh],
      activeId: fresh.id,
    }));
  }, []);

  const resetActiveProfile = useCallback(() => {
    updateActive((profile) => ({
      ...createDefaultProfile(profile.name, profile.avatarEmoji),
      id: profile.id,
      createdAt: profile.createdAt,
    }));
  }, [updateActive]);

  return {
    profiles: state.profiles,
    activeProfile,
    recordOutcome,
    switchProfile,
    createProfile,
    resetActiveProfile,
  };
}
