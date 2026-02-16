import * as leaderboardRepository from '../repositories/leaderboard-repository';
import { ServiceError, ErrorCodes } from '../types/errors';
import {
  LeaderboardResponse,
  SeasonalLeaderboardResponse,
  PlayerRanking,
  RefreshLeaderboardResponse,
  PlayerStats
} from '../types/leaderboard-types';

export const getGlobalLeaderboard = async (
  limit: number = 10,
  offset: number = 0
): Promise<LeaderboardResponse> => {
  if (limit < 1 || limit > 100) {
    throw new ServiceError(
      ErrorCodes.INVALID_LIMIT,
      'Limit must be between 1 and 100',
      400
    );
  }

  if (offset < 0) {
    throw new ServiceError(
      ErrorCodes.INVALID_OFFSET,
      'Offset must be non-negative',
      400
    );
  }

  const { entries, total } = await leaderboardRepository.getGlobalLeaderboard(limit, offset);

  return {
    leaderboard: entries,
    total,
    limit,
    offset
  };
};

export const getSeasonalLeaderboard = async (
  season: string,
  limit: number = 10
): Promise<SeasonalLeaderboardResponse> => {
  if (limit < 1 || limit > 100) {
    throw new ServiceError(
      ErrorCodes.INVALID_LIMIT,
      'Limit must be between 1 and 100',
      400
    );
  }

  const seasonalData = await leaderboardRepository.getSeasonalData(season);
  if (!seasonalData) {
    throw new ServiceError(
      ErrorCodes.SEASON_NOT_FOUND,
      `Season ${season} not found`,
      404
    );
  }

  const entries = await leaderboardRepository.getSeasonalLeaderboard(season, limit);

  return {
    leaderboard: entries,
    season: seasonalData.season,
    reset_date: seasonalData.reset_time,
    total: entries.length
  };
};

export const getPlayerRanking = async (userId: string): Promise<PlayerRanking> => {
  const entry = await leaderboardRepository.getPlayerRanking(userId);

  if (!entry) {
    throw new ServiceError(
      ErrorCodes.PLAYER_NOT_FOUND,
      'Player not found in leaderboard',
      404
    );
  }

  const totalPlayers = await leaderboardRepository.getTotalPlayers(null);

  return {
    rank: entry.rank,
    percentile: entry.percentile,
    total_wins: entry.total_wins,
    total_bets: entry.total_bets,
    win_rate: parseFloat(entry.win_rate.toString()),
    position: entry.rank,
    total_players: totalPlayers
  };
};

export const refreshLeaderboard = async (): Promise<RefreshLeaderboardResponse> => {
  try {
    const mockStats: PlayerStats[] = [
      { user_id: '550e8400-e29b-41d4-a716-446655440001', username: 'player1', total_wins: 150, total_bets: 500, win_rate: 30.00 },
      { user_id: '550e8400-e29b-41d4-a716-446655440002', username: 'player2', total_wins: 120, total_bets: 400, win_rate: 30.00 },
      { user_id: '550e8400-e29b-41d4-a716-446655440003', username: 'player3', total_wins: 100, total_bets: 350, win_rate: 28.57 },
      { user_id: '550e8400-e29b-41d4-a716-446655440004', username: 'player4', total_wins: 90, total_bets: 300, win_rate: 30.00 },
      { user_id: '550e8400-e29b-41d4-a716-446655440005', username: 'player5', total_wins: 80, total_bets: 280, win_rate: 28.57 }
    ];

    for (const stats of mockStats) {
      await leaderboardRepository.upsertLeaderboardEntry(stats, null);
    }

    const updated = await leaderboardRepository.recalculateRanks(null);

    return {
      success: true,
      updated,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Refresh leaderboard error:', error);
    throw new ServiceError(
      ErrorCodes.SYNC_FAILED,
      'Failed to refresh leaderboard',
      500
    );
  }
};
