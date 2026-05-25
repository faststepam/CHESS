const WIN_POINTS = 120;
const LOSS_POINTS = 45;
const BASE_POINTS_PER_LEVEL = 100;
const LEVEL_STEP_POINTS = 40;
const BASE_LEVEL_REWARD = 50;
const LEVEL_REWARD_STEP = 25;

export function getPointsForResult(result) {
  return result === 'win' ? WIN_POINTS : LOSS_POINTS;
}

export function getPointsRequiredForLevel(level) {
  return BASE_POINTS_PER_LEVEL + Math.max(level - 1, 0) * LEVEL_STEP_POINTS;
}

export function getCoinRewardForLevel(level) {
  return BASE_LEVEL_REWARD + Math.max(level - 1, 0) * LEVEL_REWARD_STEP;
}

export function applyProgression(currentPoints, currentLevel, result) {
  let nextPoints = currentPoints + getPointsForResult(result);
  let nextLevel = currentLevel;
  let rewardedCoins = 0;
  let levelsGained = 0;

  while (nextPoints >= getPointsRequiredForLevel(nextLevel)) {
    nextPoints -= getPointsRequiredForLevel(nextLevel);
    nextLevel += 1;
    levelsGained += 1;
    rewardedCoins += getCoinRewardForLevel(nextLevel);
  }

  return {
    points: nextPoints,
    level: nextLevel,
    rewardedCoins,
    levelsGained,
    pointsEarned: getPointsForResult(result),
    progression: getProgressionStats(nextPoints, nextLevel)
  };
}

export function getProgressionStats(points, level) {
  const nextLevelPoints = getPointsRequiredForLevel(level);
  const progressPercent = Math.min(Math.round((points / nextLevelPoints) * 100), 100);

  return {
    currentLevel: level,
    currentPoints: points,
    nextLevelPoints,
    progressPercent,
    rewardOnNextLevel: getCoinRewardForLevel(level + 1)
  };
}