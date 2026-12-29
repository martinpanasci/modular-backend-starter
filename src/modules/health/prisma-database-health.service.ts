import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service.js';

import { DatabaseHealthPort } from './database-health.port.js';

@Injectable()
export class PrismaDatabaseHealthService implements DatabaseHealthPort {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService | null) {}

  async check(): Promise<void> {
    if (!this.prisma) throw new Error('PostgreSQL is not configured');
    await this.prisma.$queryRaw`SELECT 1`;
  }
}
