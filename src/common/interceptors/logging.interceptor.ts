import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request, Response } from 'express';

/**
 * LoggingInterceptor
 *
 * Automatically logs every incoming request and outgoing response with:
 * - correlationId (from middleware)
 * - HTTP method & URL
 * - userId (if authenticated)
 * - Response status code
 * - Total request duration in ms
 *
 * This satisfies the "Log Format" requirement from the assignment spec.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const { method, url } = req;
    const correlationId = req.headers['x-correlation-id'] as string || 'N/A';
    const userId = (req as any).user?.userId || 'anonymous';
    const startTime = Date.now();

    this.logger.log({
      message: `→ ${method} ${url}`,
      correlationId,
      userId,
      method,
      url,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          this.logger.log({
            message: `← ${method} ${url} ${res.statusCode} [${duration}ms]`,
            correlationId,
            userId,
            method,
            url,
            statusCode: res.statusCode,
            duration,
          });
        },
        error: () => {
          const duration = Date.now() - startTime;
          this.logger.error({
            message: `← ${method} ${url} ERROR [${duration}ms]`,
            correlationId,
            userId,
            method,
            url,
            duration,
          });
        },
      }),
    );
  }
}
