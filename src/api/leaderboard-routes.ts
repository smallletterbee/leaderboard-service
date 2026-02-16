import { Router, Request, Response } from 'express';
import * as leaderboardService from '../services/leaderboard-service';
import * as achievementService from '../services/achievement-service';
import { ServiceError, ErrorCodes } from '../types/errors';
import { query } from '../db/database';
import { QueryResult } from 'pg';

const router = Router();

router.get('/health', async (_req: Request, res: Response) => {
  try {
    await query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      timestamp: new Date(),
      database: 'connected'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date(),
      database: 'disconnected'
    });
  }
});

router.get('/leaderboards/global', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = parseInt(req.query.offset as string) || 0;

    const result = await leaderboardService.getGlobalLeaderboard(limit, offset);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Get global leaderboard error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.get('/leaderboards/seasonal/:season', async (req: Request, res: Response) => {
  try {
    const { season } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await leaderboardService.getSeasonalLeaderboard(season, limit);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Get seasonal leaderboard error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.get('/leaderboards/player/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const result = await leaderboardService.getPlayerRanking(userId);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Get player ranking error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.get('/leaderboards/achievements/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const result = await achievementService.getPlayerAchievements(userId);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Get player achievements error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.post('/leaderboards/achievements/:userId/unlock', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { achievement_id } = req.body;

    if (!achievement_id) {
      res.status(400).json({
        error: ErrorCodes.INVALID_REQUEST,
        message: 'achievement_id is required'
      });
      return;
    }

    const result = await achievementService.unlockPlayerAchievement(userId, achievement_id);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Unlock achievement error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.get('/leaderboards/refresh', async (_req: Request, res: Response) => {
  try {
    const result = await leaderboardService.refreshLeaderboard();
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Refresh leaderboard error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

router.get('/leaderboards/top-winners', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 5;
    
    const result = await query(
      `SELECT user_id, username, total_wins, win_rate 
       FROM leaderboard_entries 
       WHERE season IS NULL 
       ORDER BY total_wins DESC 
       LIMIT $1`,
      [limit]
    ) as QueryResult;

    res.status(200).json({
      top_winners: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Get top winners error:', error);
    res.status(500).json({
      error: ErrorCodes.INTERNAL_ERROR,
      message: 'Internal server error'
    });
  }
});

router.get('/leaderboards/nearby/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const range = parseInt(req.query.range as string) || 5;

    const playerEntry = await leaderboardService.getPlayerRanking(userId);
    
    const result = await query(
      `SELECT * FROM leaderboard_entries 
       WHERE season IS NULL 
       AND rank BETWEEN $1 AND $2
       ORDER BY rank ASC`,
      [Math.max(1, playerEntry.rank - range), playerEntry.rank + range]
    ) as QueryResult;

    res.status(200).json({
      player_rank: playerEntry.rank,
      nearby_players: result.rows,
      range
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        error: error.code,
        message: error.message
      });
    } else {
      console.error('Get nearby players error:', error);
      res.status(500).json({
        error: ErrorCodes.INTERNAL_ERROR,
        message: 'Internal server error'
      });
    }
  }
});

export default router;
