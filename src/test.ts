import http from 'http';

const BASE_URL = 'http://localhost:3005';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

const makeRequest = (path: string, method: string = 'GET', body?: unknown): Promise<{ status: number; data: unknown }> => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode || 500, data: parsed });
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
};

const runTest = async (name: string, testFn: () => Promise<void>) => {
  try {
    await testFn();
    results.push({ name, passed: true });
    console.log(`✓ ${name}`);
  } catch (error) {
    results.push({ name, passed: false, error: error instanceof Error ? error.message : String(error) });
    console.log(`✗ ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    throw new Error(message);
  }
};

const runAllTests = async () => {
  console.log('\n🧪 Starting Leaderboard Service Tests...\n');

  await runTest('Health check returns 200', async () => {
    const { status, data } = await makeRequest('/api/health');
    assert(status === 200, `Expected 200, got ${status}`);
    assert((data as { status: string }).status === 'ok', 'Status should be ok');
    assert((data as { database: string }).database === 'connected', 'Database should be connected');
  });

  await runTest('Refresh leaderboard populates data', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/refresh');
    assert(status === 200, `Expected 200, got ${status}`);
    assert((data as { success: boolean }).success === true, 'Refresh should succeed');
    assert((data as { updated: number }).updated >= 5, 'Should update at least 5 entries');
  });

  await runTest('Get global leaderboard returns top players', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/global?limit=10&offset=0');
    assert(status === 200, `Expected 200, got ${status}`);
    assert(Array.isArray((data as { leaderboard: unknown[] }).leaderboard), 'Leaderboard should be an array');
    assert((data as { leaderboard: unknown[] }).leaderboard.length > 0, 'Should have at least one player');
    assert((data as { total: number }).total >= 5, 'Total should be at least 5');
  });

  await runTest('Global leaderboard is sorted by rank', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/global?limit=10&offset=0');
    assert(status === 200, `Expected 200, got ${status}`);
    const leaderboard = (data as { leaderboard: { rank: number }[] }).leaderboard;
    for (let i = 1; i < leaderboard.length; i++) {
      assert(leaderboard[i].rank > leaderboard[i - 1].rank, 'Ranks should be in ascending order');
    }
  });

  await runTest('Global leaderboard pagination works', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/global?limit=2&offset=0');
    assert(status === 200, `Expected 200, got ${status}`);
    assert((data as { leaderboard: unknown[] }).leaderboard.length <= 2, 'Should respect limit');
    assert((data as { limit: number }).limit === 2, 'Limit should be 2');
    assert((data as { offset: number }).offset === 0, 'Offset should be 0');
  });

  await runTest('Invalid limit returns 400', async () => {
    const { status } = await makeRequest('/api/leaderboards/global?limit=200');
    assert(status === 400, `Expected 400, got ${status}`);
  });

  await runTest('Negative offset returns 400', async () => {
    const { status } = await makeRequest('/api/leaderboards/global?offset=-5');
    assert(status === 400, `Expected 400, got ${status}`);
  });

  await runTest('Get player ranking returns correct data', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/player/550e8400-e29b-41d4-a716-446655440001');
    assert(status === 200, `Expected 200, got ${status}`);
    assert(typeof (data as { rank: number }).rank === 'number', 'Rank should be a number');
    assert(typeof (data as { percentile: number }).percentile === 'number', 'Percentile should be a number');
    assert((data as { percentile: number }).percentile >= 0 && (data as { percentile: number }).percentile <= 100, 'Percentile should be 0-100');
    assert(typeof (data as { total_wins: number }).total_wins === 'number', 'Total wins should be a number');
    assert(typeof (data as { win_rate: number }).win_rate === 'number', 'Win rate should be a number');
  });

  await runTest('Player not found returns 404', async () => {
    const { status } = await makeRequest('/api/leaderboards/player/00000000-0000-0000-0000-000000000000');
    assert(status === 404, `Expected 404, got ${status}`);
  });

  await runTest('Get player achievements returns empty for new player', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/achievements/550e8400-e29b-41d4-a716-446655440099');
    assert(status === 200, `Expected 200, got ${status}`);
    assert(Array.isArray((data as { achievements: unknown[] }).achievements), 'Achievements should be an array');
    assert((data as { total_points: number }).total_points >= 0, 'Total points should be non-negative');
    assert(Array.isArray((data as { badges: unknown[] }).badges), 'Badges should be an array');
  });

  await runTest('Unlock achievement creates new achievement', async () => {
    const { status, data } = await makeRequest(
      '/api/leaderboards/achievements/550e8400-e29b-41d4-a716-446655440001/unlock',
      'POST',
      { achievement_id: 'first_win' }
    );
    assert(status === 200, `Expected 200, got ${status}`);
    assert((data as { success: boolean }).success === true, 'Should succeed');
    assert(typeof (data as { total_points: number }).total_points === 'number', 'Should return total points');
  });

  await runTest('Unlock same achievement is idempotent', async () => {
    const { status, data } = await makeRequest(
      '/api/leaderboards/achievements/550e8400-e29b-41d4-a716-446655440001/unlock',
      'POST',
      { achievement_id: 'first_win' }
    );
    assert(status === 200, `Expected 200, got ${status}`);
    assert((data as { success: boolean }).success === true, 'Should succeed');
  });

  await runTest('Unlock invalid achievement returns 404', async () => {
    const { status } = await makeRequest(
      '/api/leaderboards/achievements/550e8400-e29b-41d4-a716-446655440001/unlock',
      'POST',
      { achievement_id: 'invalid_achievement' }
    );
    assert(status === 404, `Expected 404, got ${status}`);
  });

  await runTest('Unlock achievement without achievement_id returns 400', async () => {
    const { status } = await makeRequest(
      '/api/leaderboards/achievements/550e8400-e29b-41d4-a716-446655440001/unlock',
      'POST',
      {}
    );
    assert(status === 400, `Expected 400, got ${status}`);
  });

  await runTest('Get seasonal leaderboard for invalid season returns 404', async () => {
    const { status } = await makeRequest('/api/leaderboards/seasonal/invalid-season');
    assert(status === 404, `Expected 404, got ${status}`);
  });

  await runTest('Get seasonal leaderboard for valid season returns data', async () => {
    const currentSeason = new Date().getFullYear() + '-' + (Math.floor(new Date().getMonth() / 3) + 1);
    const { status, data } = await makeRequest(`/api/leaderboards/seasonal/${currentSeason}?limit=10`);
    assert(status === 200, `Expected 200, got ${status}`);
    assert(Array.isArray((data as { leaderboard: unknown[] }).leaderboard), 'Leaderboard should be an array');
    assert((data as { season: string }).season === currentSeason, 'Season should match');
  });

  await runTest('Get top winners returns limited results', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/top-winners?limit=3');
    assert(status === 200, `Expected 200, got ${status}`);
    assert(Array.isArray((data as { top_winners: unknown[] }).top_winners), 'Top winners should be an array');
    assert((data as { top_winners: unknown[] }).top_winners.length <= 3, 'Should respect limit of 3');
  });

  await runTest('Get nearby players returns range around player', async () => {
    const { status, data } = await makeRequest('/api/leaderboards/nearby/550e8400-e29b-41d4-a716-446655440001?range=2');
    assert(status === 200, `Expected 200, got ${status}`);
    assert(Array.isArray((data as { nearby_players: unknown[] }).nearby_players), 'Nearby players should be an array');
    assert(typeof (data as { player_rank: number }).player_rank === 'number', 'Player rank should be a number');
  });

  await runTest('Percentile calculation is correct', async () => {
    const { data: data1 } = await makeRequest('/api/leaderboards/player/550e8400-e29b-41d4-a716-446655440001');
    const { data: data2 } = await makeRequest('/api/leaderboards/player/550e8400-e29b-41d4-a716-446655440005');
    
    const percentile1 = (data1 as { percentile: number }).percentile;
    const percentile2 = (data2 as { percentile: number }).percentile;
    
    assert(percentile1 > percentile2, 'Higher ranked player should have higher percentile');
  });

  await runTest('Database tables exist', async () => {
    const { status } = await makeRequest('/api/leaderboards/global');
    assert(status === 200, `Database tables should exist, got ${status}`);
  });

  console.log('\n📊 Test Summary\n');
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${results.length}`);

  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`  - ${r.name}: ${r.error}`);
    });
  }

  console.log(`\n${failed === 0 ? '✅ All tests passed!' : '❌ Some tests failed'}\n`);
  process.exit(failed === 0 ? 0 : 1);
};

runAllTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
