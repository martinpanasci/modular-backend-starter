import { type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/prisma/client.js';

export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(connectionString: string) {
    const adapter = new PrismaPg({
      connectionString,
      connectionTimeoutMillis: 3000,
    });

    super({ adapter });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
