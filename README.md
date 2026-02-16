# Leaderboard Service

Player rankings, achievements, and seasonal leaderboards for Arcane Fortune platform.

## Features

- Global leaderboards with ranking and percentile calculation
- Seasonal leaderboards with automatic reset tracking
- Achievement system with unlocking logic
- Player statistics and rankings
- Top winners and nearby players queries

## API Endpoints

### Health Check
- `GET /api/health` - Service health status

### Leaderboards
- `GET /api/leaderboards/global?limit=10&offset=0` - Global leaderboard
- `GET /api/leaderboards/seasonal/:season?limit=10` - Seasonal leaderboard
- `GET /api/leaderboards/player/:userId` - Player ranking
- `GET /api/leaderboards/refresh` - Refresh leaderboard data
- `GET /api/leaderboards/top-winners?limit=5` - Top winners
- `GET /api/leaderboards/nearby/:userId?range=5` - Nearby players

### Achievements
- `GET /api/leaderboards/achievements/:userId` - Player achievements
- `POST /api/leaderboards/achievements/:userId/unlock` - Unlock achievement

## Development

```bash
npm install
npm run build
npm run dev
```

## Testing

```bash
npm test
```

## Docker

```bash
docker build -t leaderboard-service:latest .
docker run -p 3005:3005 --env-file .env leaderboard-service:latest
```

## Kubernetes

```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

## Environment Variables

See `.env.example` for required configuration.

## Database Schema

- `leaderboard_entries` - Player rankings
- `achievements` - Unlocked achievements
- `achievement_definitions` - Achievement templates
- `seasonal_data` - Season configuration
