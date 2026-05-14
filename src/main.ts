import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { winstonConfig } from './common/logger/winston.config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: winstonConfig,
  });

  // ── Security ─────────────────────────────────────────────
  app.use(helmet());
  app.enableCors();

  // ── Global Exception Filter ───────────────────────────────
  // Catches all errors and returns structured JSON (never leaks stack traces)
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ── Global Logging Interceptor ────────────────────────────
  // Logs every request/response with correlationId, userId, and duration
  app.useGlobalInterceptors(new LoggingInterceptor());

  // ── Input Validation ──────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // Strip unknown fields
      transform: true,          // Auto-transform types (string → number etc.)
      forbidNonWhitelisted: true, // Throw if unknown fields are sent
      errorHttpStatusCode: 422,
    }),
  );

  // ── Swagger API Docs ──────────────────────────────────────
  const config = new DocumentBuilder()
    .setTitle('Payment Provider Backend')
    .setDescription(
      `Production-ready Payment Gateway API.
      
**Key Features:**
- User Registration & JWT Authentication
- PCI-DSS compliant Card Tokenization (Luhn validation)
- Payment Processing with State Machine
- Exponential Backoff Retry Logic
- Idempotency (duplicate charge prevention)
- Rate Limiting & Correlation ID tracing`,
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Authentication', 'Register and login endpoints')
    .addTag('Cards', 'Card management (add, list, delete)')
    .addTag('Payments', 'Payment processing endpoints')
    .addTag('Observability', 'Metrics and health endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`\n🚀 Server running at: http://localhost:${port}`);
  console.log(`📖 Swagger docs at:   http://localhost:${port}/api/docs`);
  console.log(`📊 Metrics at:        http://localhost:${port}/metrics\n`);
}

bootstrap();
