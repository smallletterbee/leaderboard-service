import { query } from '../db/database';
import { ServiceError, ErrorCodes } from '../types/errors';
import {
  LeaderboardEntry,
  PlayerStats,
  Achievement,
  AchievementDefinition,
  SeasonalData
} from '../types/leaderboard-types';
import { QueryResult } from 'pg';

export const getGlobalLeaderboard = async (
  limit: number,
  offset: number
): Promise<{ entries: LeaderboardEntry[]; total: number }> => {
  const countResult = await query(
    `SELECT COUNT(*) as total FROM leaderboard_entries WHERE season IS NULL`
  ) as QueryResult;

  const result = await query(
    `SELECT * FROM leaderboard_entries 
     WHERE season IS NULL 
     ORDER BY rank ASC 
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  ) as QueryResult;

  return {
    entries: result.rows,
    total: parseInt(countResult.rows[0].total)
  };
};

export const getSeasonalLeaderboard = async (
  season: string,
  limit: number
): Promise<LeaderboardEntry[]> => {
  const result = await query(
    `SELECT * FROM leaderboard_entries 
     WHERE season = $1 
     ORDER BY rank ASC 
     LIMIT $2`,
    [season, limit]
  ) as QueryResult;

  return result.rows;
};

export const getPlayerRanking = async (
  userId: string
): Promise<LeaderboardEntry | null> => {
  const result = await query(
    `SELECT * FROM leaderboard_entries 
     WHERE user_id = $1 AND season IS NULL`,
    [userId]
  ) as QueryResult;

  return result.rows[0] || null;
};

export const getPlayerAchievements = async (
  userId: string
): Promise<Achievement[]> => {
  const result = await query(
    `SELECT * FROM achievements 
     WHERE user_id = $1 
     ORDER BY unlocked_at DESC`,
    [userId]
  ) as QueryResult;

  return result.rows;
};

export const unlockAchievement = async (
  userId: string,
  achievementId: string
): Promise<Achievement> => {
  const defResult = await query(
    `SELECT * FROM achievement_definitions WHERE achievement_id = $1`,
    [achievementId]
  ) as QueryResult;

  if (defResult.rows.length === 0) {
    throw new ServiceError(
      ErrorCodes.ACHIEVEMENT_NOT_FOUND,
      'Achievement definition not found',
      404
    );
  }

  const definition = defResult.rows[0];

  const result = await query(
    `INSERT INTO achievements 
     (user_id, achievement_id, title, description, icon_url, points) 
     VALUES ($1, $2, $3, $4, $5, $6) 
     ON CONFLICT (user_id, achievement_id) DO NOTHING
     RETURNING *`,
    [
      userId,
      achievementId,
      definition.title,
      definition.description,
      definition.icon_url,
      definition.points
    ]
  ) as QueryResult;

  if (result.rows.length === 0) {
    const existingResult = await query(
      `SELECT * FROM achievements WHERE user_id = $1 AND achievement_id = $2`,
      [userId, achievementId]
    ) as QueryResult;
    return existingResult.rows[0];
  }

  return result.rows[0];
};

export const upsertLeaderboardEntry = async (
  stats: PlayerStats,
  season: string | null
): Promise<LeaderboardEntry> => {
  const result = await query(
    `INSERT INTO leaderboard_entries 
     (user_id, username, rank, total_wins, total_bets, win_rate, percentile, season, updated_at) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP) 
     ON CONFLICT (user_id, season) 
     DO UPDATE SET 
       username = $2,
       rank = $3,
       total_wins = $4,
       total_bets = $5,
       win_rate = $6,
       percentile = $7,
       updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [
      stats.user_id,
      stats.username,
      0,
      stats.total_wins,
      stats.total_bets,
      stats.win_rate,
      0,
      season
    ]
  ) as QueryResult;

  return result.rows[0];
};

export const recalculateRanks = async (season: string | null): Promise<number> => {
  const whereClause = season ? `WHERE season = '${season}'` : 'WHERE season IS NULL';
  
  await query(`
    WITH ranked AS (
      SELECT 
        id,
        ROW_NUMBER() OVER (ORDER BY total_wins DESC, win_rate DESC, total_bets DESC) as new_rank,
        COUNT(*) OVER () as total_count
      FROM leaderboard_entries
      ${whereClause}
    )
    UPDATE leaderboard_entries le
    SET 
      rank = ranked.new_rank,
      percentile = CASE 
        WHEN ranked.total_count > 0 
        THEN 100 - CAST((ranked.new_rank - 1) * 100.0 / ranked.total_count AS INTEGER)
        ELSE 0 
      END,
      updated_at = CURRENT_TIMESTAMP
    FROM ranked
    WHERE le.id = ranked.id
  `);

  const countResult = await query(
    `SELECT COUNT(*) as updated FROM leaderboard_entries ${whereClause}`
  ) as QueryResult;

  return parseInt(countResult.rows[0].updated);
};

export const getSeasonalData = async (season: string): Promise<SeasonalData | null> => {
  const result = await query(
    `SELECT * FROM seasonal_data WHERE season = $1`,
    [season]
  ) as QueryResult;

  return result.rows[0] || null;
};

export const getAllAchievementDefinitions = async (): Promise<AchievementDefinition[]> => {
  const result = await query(
    `SELECT * FROM achievement_definitions ORDER BY points ASC`
  ) as QueryResult;

  return result.rows;
};

export const getTotalPlayers = async (season: string | null): Promise<number> => {
  const whereClause = season ? 'WHERE season = $1' : 'WHERE season IS NULL';
  const params = season ? [season] : [];
  
  const result = await query(
    `SELECT COUNT(*) as total FROM leaderboard_entries ${whereClause}`,
    params
  ) as QueryResult;

  return parseInt(result.rows[0].total);
};
