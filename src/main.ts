import { NestApplicationContextOptions } from '@nestjs/common/interfaces/nest-application-context-options.interface.js';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module.js';
import { configureApplication } from './bootstrap/configure-application.js';
import type { EnvironmentVariables } from './config/environment.schema.js';
import { setupSwagger } from './docs/swagger.js';
import { HealthService } from './modules/health/health.service.js';

async function bootstrap(): Promise<void> {
  const options = new NestApplicationContextOptions();
  options.bufferLogs = true;
  const app = await NestFactory.create(AppModule, options);
  const config = app.get(ConfigService<EnvironmentVariables, true>);
  const logger = app.get<Logger>(Logger);
  app.useLogger(logger);
  configureApplication(app, config);

  const swaggerEnabled = config.get('NODE_ENV', { infer: true }) !== 'production';
  if (swaggerEnabled) {
    setupSwagger(app);
  }

  const port = config.get('PORT', { infer: true });
  const apiUrl = `http://localhost:${String(port)}/api`;

  await app.listen(port);

  const health = app.get(HealthService);
  logger.log(`[SERVER] ${apiUrl}`);
  logger.log(`[HEALTH] ${health.live().status.toUpperCase()} ${apiUrl}/health/live`);
  logger.log(`[READINESS] ${apiUrl}/health/ready`);
  if (swaggerEnabled) logger.log(`[SWAGGER] http://localhost:${String(port)}/docs`);

  if (!config.get('DATABASE_URL', { infer: true })) {
    logger.warn('[DATABASE] PostgreSQL sin configurar (falta DATABASE_URL)');
    return;
  }

  try {
    await health.ready();
    logger.log('[DATABASE] PostgreSQL conectado');
  } catch {
    logger.warn('[DATABASE] PostgreSQL sin conexión');
  }
}

void bootstrap();
