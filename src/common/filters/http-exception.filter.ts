import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

import type { HttpErrorResponse } from '../types/http-error-response.js';

import { httpErrorBody } from './http-error-body.js';

interface RequestWithId extends Request {
  id: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();
    const response = context.getResponse<Response>();
    const requestId = request.id;
    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        { err: exception, method: request.method, path: request.path, requestId },
        'Unhandled request error',
      );
    }

    const payload: HttpErrorResponse = {
      statusCode,
      ...httpErrorBody(exception),
      path: request.path,
      timestamp: new Date().toISOString(),
      requestId,
    };
    response.status(statusCode).json(payload);
  }
}
