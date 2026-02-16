import * as leaderboardRepository from '../repositories/leaderboard-repository';
import {
  PlayerAchievementsResponse,
  UnlockAchievementResponse,
  Achievement
} from '../types/leaderboard-types';

export const getPlayerAchievements = async (userId: string): Promise<PlayerAchievementsResponse> => {
  const achievements = await leaderboardRepository.getPlayerAchievements(userId);
  const allDefinitions = await leaderboardRepository.getAllAchievementDefinitions();

  const totalPoints = achievements.reduce((sum, ach) => sum + ach.points, 0);
  
  const badges = achievements
    .filter(ach => ach.points >= 100)
    .map(ach => ach.achievement_id);

  return {
    achievements,
    total_points: totalPoints,
    badges,
    unlocked_count: achievements.length,
    total_count: allDefinitions.length
  };
};

export const unlockPlayerAchievement = async (
  userId: string,
  achievementId: string
): Promise<UnlockAchievementResponse> => {
  const newAchievement = await leaderboardRepository.unlockAchievement(userId, achievementId);
  
  const allAchievements = await leaderboardRepository.getPlayerAchievements(userId);
  const totalPoints = allAchievements.reduce((sum, ach) => sum + ach.points, 0);

  const newAchievements: Achievement[] = [];
  if (newAchievement && newAchievement.unlocked_at) {
    const unlockTime = new Date(newAchievement.unlocked_at).getTime();
    const now = Date.now();
    if (now - unlockTime < 1000) {
      newAchievements.push(newAchievement);
    }
  }

  return {
    success: true,
    new_achievements: newAchievements,
    total_points: totalPoints
  };
};

export const checkAndUnlockAchievements = async (
  userId: string,
  stats: { total_wins: number; total_bets: number; winstreak?: number }
): Promise<Achievement[]> => {
  const allDefinitions = await leaderboardRepository.getAllAchievementDefinitions();
  const existingAchievements = await leaderboardRepository.getPlayerAchievements(userId);
  const existingIds = new Set(existingAchievements.map(a => a.achievement_id));

  const newlyUnlocked: Achievement[] = [];

  for (const def of allDefinitions) {
    if (existingIds.has(def.achievement_id)) {
      continue;
    }

    let shouldUnlock = false;

    if (def.condition.type === 'wins' && def.condition.threshold) {
      shouldUnlock = stats.total_wins >= def.condition.threshold;
    } else if (def.condition.type === 'bets' && def.condition.threshold) {
      shouldUnlock = stats.total_bets >= def.condition.threshold;
    } else if (def.condition.type === 'winstreak' && def.condition.threshold && stats.winstreak) {
      shouldUnlock = stats.winstreak >= def.condition.threshold;
    }

    if (shouldUnlock) {
      try {
        const achievement = await leaderboardRepository.unlockAchievement(userId, def.achievement_id);
        newlyUnlocked.push(achievement);
      } catch (error) {
        console.error(`Failed to unlock achievement ${def.achievement_id}:`, error);
      }
    }
  }

  return newlyUnlocked;
};
