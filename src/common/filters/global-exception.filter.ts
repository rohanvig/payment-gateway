import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * GlobalExceptionFilter
 *
 * Catches ALL exceptions thrown anywhere in the app and returns a consistent,
 * structured JSON error response. Ensures:
 * - No raw stack traces or internal errors are leaked to clients (PCI-DSS)
 * - Every error log includes correlationId for tracing
 * - Prisma unique constraint violations are handled cleanly
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const correlationId = req.headers['x-correlation-id'] as string || 'N/A';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'INTERNAL_SERVER_ERROR';

    // ── NestJS HttpExceptions (most common) ───────────────────
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exRes = exception.getResponse();
      message =
        typeof exRes === 'string'
          ? exRes
          : (exRes as any).message || exception.message;
      error = (exRes as any).error || HttpStatus[status];
    }
    // ── Prisma Unique Constraint Violation ────────────────────
    else if (this.isPrismaError(exception, 'P2002')) {
      status = HttpStatus.CONFLICT;
      message = 'A record with this value already exists';
      error = 'CONFLICT';
    }
    // ── Prisma Record Not Found ───────────────────────────────
    else if (this.isPrismaError(exception, 'P2025')) {
      status = HttpStatus.NOT_FOUND;
      message = 'Record not found';
      error = 'NOT_FOUND';
    }
    // ── Generic / Unknown Errors ─────────────────────────────
    else if (exception instanceof Error) {
      this.logger.error({
        message: exception.message,
        stack: exception.stack,
        correlationId,
        path: req.url,
        method: req.method,
      });
    }

    // Only log 5xx errors as errors; 4xx as warnings
    if (status >= 500) {
      this.logger.error({
        message,
        correlationId,
        status,
        path: req.url,
        method: req.method,
      });
    } else {
      this.logger.warn({
        message,
        correlationId,
        status,
        path: req.url,
        method: req.method,
      });
    }

    res.status(status).json({
      statusCode: status,
      error,
      message: Array.isArray(message) ? message : message,
      correlationId,
      timestamp: new Date().toISOString(),
      path: req.url,
    });
  }

  private isPrismaError(exception: unknown, code: string): boolean {
    return (
      typeof exception === 'object' &&
      exception !== null &&
      'code' in exception &&
      (exception as any).code === code
    );
  }
}
