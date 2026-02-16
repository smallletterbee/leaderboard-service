import { query } from './database';

export const runMigrations = async (): Promise<void> => {
  console.log('Running database migrations...');

  try {
    // Create leaderboard_entries table
    await query(`
      CREATE TABLE IF NOT EXISTS leaderboard_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        username VARCHAR(100) NOT NULL,
        rank INTEGER NOT NULL,
        total_wins INTEGER DEFAULT 0,
        total_bets BIGINT DEFAULT 0,
        win_rate DECIMAL(5, 2) DEFAULT 0.00,
        percentile INTEGER DEFAULT 0,
        season VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, season)
      )
    `);
    console.log('✓ Leaderboard entries table created');

    // Create achievements table
    await query(`
      CREATE TABLE IF NOT EXISTS achievements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        achievement_id VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        icon_url VARCHAR(500) NOT NULL,
        unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        points INTEGER DEFAULT 0,
        UNIQUE(user_id, achievement_id)
      )
    `);
    console.log('✓ Achievements table created');

    // Create achievement_definitions table
    await query(`
      CREATE TABLE IF NOT EXISTS achievement_definitions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        achievement_id VARCHAR(100) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        icon_url VARCHAR(500) NOT NULL,
        condition JSONB NOT NULL,
        points INTEGER DEFAULT 0,
        rarity VARCHAR(20) DEFAULT 'common'
      )
    `);
    console.log('✓ Achievement definitions table created');

    // Create seasonal_data table
    await query(`
      CREATE TABLE IF NOT EXISTS seasonal_data (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        season VARCHAR(50) UNIQUE NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reset_time TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Seasonal data table created');

    // Create indexes for performance
    await query(`
      CREATE INDEX IF NOT EXISTS idx_leaderboard_rank ON leaderboard_entries(rank)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_leaderboard_user_id ON leaderboard_entries(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_leaderboard_season ON leaderboard_entries(season)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_leaderboard_win_rate ON leaderboard_entries(win_rate DESC)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON achievements(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_achievements_achievement_id ON achievements(achievement_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_seasonal_data_season ON seasonal_data(season)
    `);
    console.log('✓ Indexes created');

    // Insert default achievement definitions
    await query(`
      INSERT INTO achievement_definitions (achievement_id, title, description, icon_url, condition, points, rarity)
      VALUES 
        ('first_win', 'First Victory', 'Win your first game', 'https://cdn.arcanefortune.com/achievements/first_win.png', '{"type":"wins","threshold":1}', 10, 'common'),
        ('win_streak_5', 'On Fire!', 'Win 5 games in a row', 'https://cdn.arcanefortune.com/achievements/streak_5.png', '{"type":"winstreak","threshold":5}', 50, 'rare'),
        ('win_100', 'Century Club', 'Win 100 games', 'https://cdn.arcanefortune.com/achievements/win_100.png', '{"type":"wins","threshold":100}', 100, 'epic'),
        ('win_1000', 'Master Player', 'Win 1000 games', 'https://cdn.arcanefortune.com/achievements/win_1000.png', '{"type":"wins","threshold":1000}', 500, 'legendary'),
        ('big_better', 'High Roller', 'Place 10000 total bets', 'https://cdn.arcanefortune.com/achievements/big_better.png', '{"type":"bets","threshold":10000}', 200, 'epic'),
        ('jackpot', 'Jackpot Winner', 'Hit the jackpot', 'https://cdn.arcanefortune.com/achievements/jackpot.png', '{"type":"jackpot"}', 1000, 'legendary')
      ON CONFLICT (achievement_id) DO NOTHING
    `);
    console.log('✓ Default achievement definitions inserted');

    // Insert default seasonal data (current season)
    const currentSeason = new Date().getFullYear() + '-' + (Math.floor(new Date().getMonth() / 3) + 1);
    const seasonStart = new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3, 1);
    const seasonEnd = new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3 + 3, 0);
    
    await query(`
      INSERT INTO seasonal_data (season, start_date, end_date, reset_time)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (season) DO NOTHING
    `, [currentSeason, seasonStart, seasonEnd, seasonEnd]);
    console.log('✓ Default seasonal data inserted');

    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
};
