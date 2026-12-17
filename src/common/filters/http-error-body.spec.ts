import { BadRequestException, ConflictException, HttpException } from '@nestjs/common';

import { httpErrorBody } from './http-error-body.js';

describe('httpErrorBody', () => {
  it.each([
    new Error('private'),
    new HttpException('private', 500),
    new HttpException({ code: 'private', message: ['private'], details: ['private'] }, 503),
  ])('hides internal data for server failures', (error) => {
    expect(httpErrorBody(error)).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      details: [],
    });
  });

  it('preserves a public conflict code', () => {
    expect(
      httpErrorBody(new ConflictException({ code: 'STATE_CONFLICT', message: 'Invalid state' })),
    ).toEqual({ code: 'STATE_CONFLICT', message: 'Invalid state', details: [] });
  });

  it('normalizes validation messages', () => {
    expect(httpErrorBody(new BadRequestException({ message: ['Invalid value'] }))).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid request',
      details: ['Invalid value'],
    });
  });
});
