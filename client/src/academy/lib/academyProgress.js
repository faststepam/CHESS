const STORAGE_PREFIX = 'chess-academy-progress';

function getLevelCost(level) {
  return 120 + level * 70;
}

function getDailySeed(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const difference = date - start;
  return Math.floor(difference / 86400000);
}

function asUniqueList(values) {
  return Array.from(new Set(values));
}

export function createEmptyAcademyProgress() {
  return {
    version: 1,
    xp: 0,
    completedLessons: [],
    lessonStats: {},
    challengeStats: {},
    totals: {
      correctActions: 0,
      totalActions: 0,
      timeSpentSeconds: 0,
      challengeAttempts: 0,
      challengeSolved: 0,
      hintsUsed: 0
    },
    lastLessonId: null,
    lastVisitedAt: null
  };
}

export function getAcademyStorageKey(userId) {
  return `${STORAGE_PREFIX}:${userId || 'guest'}`;
}

export function loadAcademyProgress(userId) {
  if (typeof window === 'undefined') {
    return createEmptyAcademyProgress();
  }

  const raw = window.localStorage.getItem(getAcademyStorageKey(userId));

  if (!raw) {
    return createEmptyAcademyProgress();
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyAcademyProgress(),
      ...parsed,
      completedLessons: asUniqueList(parsed.completedLessons || []),
      lessonStats: parsed.lessonStats || {},
      challengeStats: parsed.challengeStats || {},
      totals: {
        ...createEmptyAcademyProgress().totals,
        ...(parsed.totals || {})
      }
    };
  } catch {
    return createEmptyAcademyProgress();
  }
}

export function persistAcademyProgress(userId, progress) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(getAcademyStorageKey(userId), JSON.stringify(progress));
}

export function getLevelDetails(xp) {
  let level = 0;
  let spentXp = 0;
  let nextLevelCost = getLevelCost(level);

  while (xp - spentXp >= nextLevelCost) {
    spentXp += nextLevelCost;
    level += 1;
    nextLevelCost = getLevelCost(level);
  }

  const xpIntoLevel = xp - spentXp;
  const xpToNextLevel = Math.max(0, nextLevelCost - xpIntoLevel);

  return {
    level,
    xpIntoLevel,
    xpForNextLevel: nextLevelCost,
    xpToNextLevel,
    progressPercent: nextLevelCost ? Math.round((xpIntoLevel / nextLevelCost) * 100) : 100
  };
}

export function getUnlockedLessonIds(lessons, completedLessons) {
  const orderedLessons = [...lessons].sort((left, right) => left.order - right.order);
  const completed = new Set(completedLessons);
  const unlocked = new Set();

  orderedLessons.forEach((lesson, index) => {
    if (index === 0 || completed.has(orderedLessons[index - 1].id) || completed.has(lesson.id)) {
      unlocked.add(lesson.id);
    }
  });

  return orderedLessons
    .filter((lesson) => unlocked.has(lesson.id))
    .map((lesson) => lesson.id);
}

export function getContinueLessonId(lessons, progress, unlockedLessonIds) {
  if (progress.lastLessonId && unlockedLessonIds.includes(progress.lastLessonId)) {
    return progress.lastLessonId;
  }

  const completed = new Set(progress.completedLessons);
  return (
    lessons.find((lesson) => unlockedLessonIds.includes(lesson.id) && !completed.has(lesson.id))?.id ||
    lessons[lessons.length - 1]?.id ||
    null
  );
}

export function getDailyEntry(items, salt = 0) {
  if (!items.length) {
    return null;
  }

  const index = (getDailySeed() + salt) % items.length;
  return items[index];
}

export function buildAchievementBadges({ progress, lessons, chapters, challenges }) {
  const completed = new Set(progress.completedLessons);
  const solvedChallenges = Object.values(progress.challengeStats).filter((entry) => entry.solvedCount > 0).length;
  const perfectLessons = Object.values(progress.lessonStats).filter((entry) => entry.bestAccuracy >= 100).length;
  const foundations = lessons.filter((lesson) => lesson.chapterId === 'foundations');
  const pieceLessons = lessons.filter((lesson) => lesson.chapterId === 'pieces');

  const badges = [
    {
      id: 'first-lesson',
      title: 'First Move',
      description: 'Complete your first academy lesson.',
      earned: progress.completedLessons.length >= 1
    },
    {
      id: 'board-mastery',
      title: 'Board Vision',
      description: 'Finish every lesson in Chapter 1.',
      earned: foundations.every((lesson) => completed.has(lesson.id))
    },
    {
      id: 'piece-mastery',
      title: 'Piece Mastery',
      description: 'Complete every piece lesson.',
      earned: pieceLessons.every((lesson) => completed.has(lesson.id))
    },
    {
      id: 'tactical-eye',
      title: 'Tactical Eye',
      description: 'Solve three or more training challenges.',
      earned: solvedChallenges >= 3
    },
    {
      id: 'perfect-lesson',
      title: 'Flawless Study',
      description: 'Earn 100% accuracy in any lesson.',
      earned: perfectLessons >= 1
    },
    {
      id: 'academy-clear',
      title: 'Academy Graduate',
      description: `Complete all ${chapters.length} academy chapters.`,
      earned: lessons.every((lesson) => completed.has(lesson.id)) && challenges.length > 0
    }
  ];

  return badges;
}

export function buildAcademySummary({ progress, chapters, lessons, challenges }) {
  const puzzleChallenges = challenges.filter((challenge) => challenge.surface === 'puzzles');
  const unlockedLessonIds = getUnlockedLessonIds(lessons, progress.completedLessons);
  const completedLessons = new Set(progress.completedLessons);
  const levelDetails = getLevelDetails(progress.xp);
  const accuracyRate = progress.totals.totalActions
    ? Math.round((progress.totals.correctActions / progress.totals.totalActions) * 100)
    : 100;
  const puzzleSuccessRate = progress.totals.challengeAttempts
    ? Math.round((progress.totals.challengeSolved / progress.totals.challengeAttempts) * 100)
    : 0;
  const chapterProgress = chapters.map((chapter) => {
    const chapterLessons = lessons.filter((lesson) => lesson.chapterId === chapter.id);
    const completedCount = chapterLessons.filter((lesson) => completedLessons.has(lesson.id)).length;
    const unlockedCount = chapterLessons.filter((lesson) => unlockedLessonIds.includes(lesson.id)).length;

    return {
      ...chapter,
      lessons: chapterLessons,
      completedCount,
      unlockedCount,
      totalCount: chapterLessons.length,
      progressPercent: chapterLessons.length
        ? Math.round((completedCount / chapterLessons.length) * 100)
        : 0
    };
  });

  return {
    unlockedLessonIds,
    continueLessonId: getContinueLessonId(lessons, progress, unlockedLessonIds),
    completedLessonCount: progress.completedLessons.length,
    lockedLessonCount: Math.max(0, lessons.length - unlockedLessonIds.length),
    academyProgressPercent: lessons.length
      ? Math.round((progress.completedLessons.length / lessons.length) * 100)
      : 0,
    accuracyRate,
    puzzleSuccessRate,
    levelDetails,
    chapterProgress,
    achievements: buildAchievementBadges({ progress, lessons, chapters, challenges }),
    dailyLesson: getDailyEntry(lessons, 0),
    dailyPuzzle: getDailyEntry(puzzleChallenges, 3)
  };
}

export function markLessonStarted(progress, lessonId) {
  return {
    ...progress,
    lastLessonId: lessonId,
    lastVisitedAt: new Date().toISOString()
  };
}

export function applyStudyTime(progress, timeSpentSeconds) {
  const safeTime = Math.max(0, Math.round(timeSpentSeconds || 0));

  if (!safeTime) {
    return progress;
  }

  return {
    ...progress,
    totals: {
      ...progress.totals,
      timeSpentSeconds: progress.totals.timeSpentSeconds + safeTime
    },
    lastVisitedAt: new Date().toISOString()
  };
}

export function applyLessonCompletion(progress, payload) {
  const now = new Date().toISOString();
  const wasCompleted = progress.completedLessons.includes(payload.lessonId);
  const xpAwarded = wasCompleted
    ? Math.max(10, Math.round((payload.xpReward || 0) * 0.3))
    : payload.xpReward || 0;
  const lessonEntry = progress.lessonStats[payload.lessonId] || {
    attempts: 0,
    bestAccuracy: 0,
    perfectRuns: 0,
    bestScore: 0,
    timeSpentSeconds: 0,
    hintsUsed: 0,
    completedAt: null,
    lastCompletedAt: null
  };

  const nextProgress = {
    ...progress,
    xp: progress.xp + xpAwarded,
    completedLessons: wasCompleted
      ? progress.completedLessons
      : asUniqueList([...progress.completedLessons, payload.lessonId]),
    lessonStats: {
      ...progress.lessonStats,
      [payload.lessonId]: {
        ...lessonEntry,
        attempts: lessonEntry.attempts + 1,
        bestAccuracy: Math.max(lessonEntry.bestAccuracy, payload.accuracy || 0),
        perfectRuns: lessonEntry.perfectRuns + ((payload.accuracy || 0) >= 100 ? 1 : 0),
        bestScore: Math.max(lessonEntry.bestScore, payload.score || 0),
        timeSpentSeconds: lessonEntry.timeSpentSeconds + Math.max(0, Math.round(payload.timeSpentSeconds || 0)),
        hintsUsed: lessonEntry.hintsUsed + (payload.hintsUsed || 0),
        completedAt: lessonEntry.completedAt || now,
        lastCompletedAt: now
      }
    },
    totals: {
      ...progress.totals,
      correctActions: progress.totals.correctActions + (payload.correctActions || 0),
      totalActions: progress.totals.totalActions + (payload.totalActions || 0),
      timeSpentSeconds: progress.totals.timeSpentSeconds + Math.max(0, Math.round(payload.timeSpentSeconds || 0)),
      hintsUsed: progress.totals.hintsUsed + (payload.hintsUsed || 0)
    },
    lastLessonId: payload.lessonId,
    lastVisitedAt: now
  };

  return {
    nextProgress,
    xpAwarded,
    firstCompletion: !wasCompleted
  };
}

export function applyChallengeResult(progress, payload) {
  const now = new Date().toISOString();
  const challengeEntry = progress.challengeStats[payload.challengeId] || {
    attempts: 0,
    solvedCount: 0,
    bestTimeSeconds: null,
    lastSolvedAt: null,
    hintsUsed: 0,
    bestScore: 0
  };
  const solved = Boolean(payload.solved);
  const xpAwarded = solved ? payload.xpReward || 0 : 0;
  const nextAttempts = Math.max(1, payload.attempts || 1);

  return {
    nextProgress: {
      ...progress,
      xp: progress.xp + xpAwarded,
      challengeStats: {
        ...progress.challengeStats,
        [payload.challengeId]: {
          ...challengeEntry,
          attempts: challengeEntry.attempts + nextAttempts,
          solvedCount: challengeEntry.solvedCount + (solved ? 1 : 0),
          bestTimeSeconds:
            solved && payload.timeSpentSeconds
              ? challengeEntry.bestTimeSeconds === null
                ? Math.round(payload.timeSpentSeconds)
                : Math.min(challengeEntry.bestTimeSeconds, Math.round(payload.timeSpentSeconds))
              : challengeEntry.bestTimeSeconds,
          lastSolvedAt: solved ? now : challengeEntry.lastSolvedAt,
          hintsUsed: challengeEntry.hintsUsed + (payload.hintsUsed || 0),
          bestScore: Math.max(challengeEntry.bestScore, payload.score || 0)
        }
      },
      totals: {
        ...progress.totals,
        challengeAttempts: progress.totals.challengeAttempts + nextAttempts,
        challengeSolved: progress.totals.challengeSolved + (solved ? 1 : 0),
        correctActions: progress.totals.correctActions + (solved ? 1 : 0),
        totalActions: progress.totals.totalActions + nextAttempts,
        timeSpentSeconds: progress.totals.timeSpentSeconds + Math.max(0, Math.round(payload.timeSpentSeconds || 0)),
        hintsUsed: progress.totals.hintsUsed + (payload.hintsUsed || 0)
      },
      lastVisitedAt: now
    },
    xpAwarded,
    solved
  };
}