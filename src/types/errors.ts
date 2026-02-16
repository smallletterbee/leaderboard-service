export class ServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = 'ServiceError';
    Object.setPrototypeOf(this, ServiceError.prototype);
  }
}

export const ErrorCodes = {
  INVALID_REQUEST: 'INVALID_REQUEST',
  PLAYER_NOT_FOUND: 'PLAYER_NOT_FOUND',
  ACHIEVEMENT_NOT_FOUND: 'ACHIEVEMENT_NOT_FOUND',
  SEASON_NOT_FOUND: 'SEASON_NOT_FOUND',
  DATABASE_ERROR: 'DATABASE_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  INVALID_LIMIT: 'INVALID_LIMIT',
  INVALID_OFFSET: 'INVALID_OFFSET',
  SYNC_FAILED: 'SYNC_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED'
} as const;
