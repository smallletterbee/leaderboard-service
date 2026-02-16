export interface LeaderboardEntry {
  id: string;
  user_id: string;
  username: string;
  rank: number;
  total_wins: number;
  total_bets: number;
  win_rate: number;
  percentile: number;
  season: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PlayerRanking {
  rank: number;
  percentile: number;
  total_wins: number;
  total_bets: number;
  win_rate: number;
  position: number;
  total_players: number;
}

export interface Achievement {
  id: string;
  user_id: string;
  achievement_id: string;
  title: string;
  description: string;
  icon_url: string;
  unlocked_at: Date;
  points: number;
}

export interface AchievementDefinition {
  id: string;
  achievement_id: string;
  title: string;
  description: string;
  icon_url: string;
  condition: AchievementCondition;
  points: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface AchievementCondition {
  type: 'wins' | 'bets' | 'winstreak' | 'jackpot' | 'special';
  threshold?: number;
  value?: string;
}

export interface SeasonalData {
  id: string;
  season: string;
  start_date: Date;
  end_date: Date;
  reset_time: Date;
  created_at: Date;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  total: number;
  limit: number;
  offset: number;
}

export interface SeasonalLeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  season: string;
  reset_date: Date;
  total: number;
}

export interface PlayerAchievementsResponse {
  achievements: Achievement[];
  total_points: number;
  badges: string[];
  unlocked_count: number;
  total_count: number;
}

export interface UnlockAchievementRequest {
  achievement_id: string;
  user_id: string;
}

export interface UnlockAchievementResponse {
  success: boolean;
  new_achievements: Achievement[];
  total_points: number;
}

export interface RefreshLeaderboardResponse {
  success: boolean;
  updated: number;
  timestamp: Date;
}

export interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: Date;
  database: 'connected' | 'disconnected';
}

export interface PlayerStats {
  user_id: string;
  username: string;
  total_wins: number;
  total_bets: number;
  win_rate: number;
}
