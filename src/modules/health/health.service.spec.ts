import { jest } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';

import { DatabaseHealthPort } from './database-health.port.js';
import { HealthService } from './health.service.js';

class TestDatabase extends DatabaseHealthPort {
  check = jest.fn<() => Promise<void>>();
}

describe('HealthService', () => {
  it('does not query PostgreSQL for liveness', () => {
    const database = new TestDatabase();
    expect(new HealthService(database).live()).toEqual({ status: 'ok' });
    expect(database.check).not.toHaveBeenCalled();
  });

  it('checks the database again after an outage', async () => {
    const database = new TestDatabase();
    database.check.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    const service = new HealthService(database);

    await expect(service.ready()).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(service.ready()).resolves.toEqual({ status: 'ok', database: 'ok' });
    expect(database.check).toHaveBeenCalledTimes(2);
  });
});
