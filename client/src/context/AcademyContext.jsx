import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { academyChallenges } from '../academy/data/challenges.js';
import { academyChapters, academyLessons } from '../academy/data/lessons.js';
import {
  applyChallengeResult,
  applyLessonCompletion,
  applyStudyTime,
  buildAcademySummary,
  createEmptyAcademyProgress,
  loadAcademyProgress,
  markLessonStarted,
  persistAcademyProgress
} from '../academy/lib/academyProgress.js';
import { useAuth } from './AuthContext.jsx';

const AcademyContext = createContext(null);

export function AcademyProvider({ children }) {
  const { user } = useAuth();
  const [progress, setProgress] = useState(() => createEmptyAcademyProgress());
  const [activeUserId, setActiveUserId] = useState(user?.id || null);

  useEffect(() => {
    const nextUserId = user?.id || null;
    setProgress(loadAcademyProgress(nextUserId));
    setActiveUserId(nextUserId);
  }, [user?.id]);

  useEffect(() => {
    persistAcademyProgress(activeUserId, progress);
  }, [activeUserId, progress]);

  const summary = useMemo(() => {
    return buildAcademySummary({
      progress,
      chapters: academyChapters,
      lessons: academyLessons,
      challenges: academyChallenges
    });
  }, [progress]);

  const lessonMap = useMemo(() => {
    return new Map(academyLessons.map((lesson) => [lesson.id, lesson]));
  }, []);

  const challengeMap = useMemo(() => {
    return new Map(academyChallenges.map((challenge) => [challenge.id, challenge]));
  }, []);

  const value = useMemo(() => {
    return {
      progress,
      lessonStats: progress.lessonStats,
      challengeStats: progress.challengeStats,
      chapters: academyChapters,
      lessons: academyLessons,
      challenges: academyChallenges,
      lessonMap,
      challengeMap,
      ...summary,
      getLessonById: (lessonId) => lessonMap.get(lessonId) || null,
      getChallengeById: (challengeId) => challengeMap.get(challengeId) || null,
      isLessonUnlocked: (lessonId) => summary.unlockedLessonIds.includes(lessonId),
      markLessonStarted(lessonId) {
        setProgress((current) => markLessonStarted(current, lessonId));
      },
      recordStudyTime(timeSpentSeconds) {
        setProgress((current) => applyStudyTime(current, timeSpentSeconds));
      },
      recordLessonCompletion(payload) {
        let result = null;
        setProgress((current) => {
          result = applyLessonCompletion(current, payload);
          return result.nextProgress;
        });
        return result;
      },
      recordChallengeResult(payload) {
        let result = null;
        setProgress((current) => {
          result = applyChallengeResult(current, payload);
          return result.nextProgress;
        });
        return result;
      }
    };
  }, [challengeMap, lessonMap, progress, summary]);

  return <AcademyContext.Provider value={value}>{children}</AcademyContext.Provider>;
}

export function useAcademy() {
  const value = useContext(AcademyContext);

  if (!value) {
    throw new Error('useAcademy must be used within AcademyProvider');
  }

  return value;
}