import { HttpException, ServiceUnavailableException } from '@nestjs/common';

import type { HttpErrorResponse } from '../types/http-error-response.js';

type ErrorBody = Pick<HttpErrorResponse, 'code' | 'message' | 'details'>;

// Only explicitly public, static outage metadata may cross the HTTP boundary.
export class DependencyUnavailableException extends ServiceUnavailableException {
  constructor(readonly dependency: 'database') {
    super('Service is not ready');
  }
}

export function httpErrorBody(error: unknown): ErrorBody {
  if (error instanceof DependencyUnavailableException) {
    return {
      code: 'DATABASE_UNAVAILABLE',
      message: 'Internal server error',
      details: [{ dependency: error.dependency, status: 'error' }],
    };
  }
  if (!(error instanceof HttpException) || error.getStatus() >= 500) {
    return { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error', details: [] };
  }
  const body = error.getResponse();
  if (typeof body === 'string') return { code: 'HTTP_ERROR', message: body, details: [] };

  const message = 'message' in body ? body.message : undefined;
  if (Array.isArray(message)) {
    return { code: 'VALIDATION_ERROR', message: 'Invalid request', details: message };
  }
  return {
    code: 'code' in body && typeof body.code === 'string' ? body.code : 'HTTP_ERROR',
    message: typeof message === 'string' ? message : 'Request failed',
    details: 'details' in body && Array.isArray(body.details) ? body.details : [],
  };
}
