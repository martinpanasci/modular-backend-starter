import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { EnvironmentVariables } from '../config/environment.schema.js';

import { PrismaService } from './prisma.service.js';

@Module({
  providers: [
    {
      provide: PrismaService,
      inject: [ConfigService],
      useFactory(config: ConfigService<EnvironmentVariables, true>): PrismaService | null {
        const url = config.get('DATABASE_URL', { infer: true });
        return url ? new PrismaService(url) : null;
      },
    },
  ],
  exports: [PrismaService],
})
export class DatabaseModule {}
