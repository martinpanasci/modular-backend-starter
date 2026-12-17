import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { moduleBoundaries } from './module-boundaries.js';

const config = {
  files: ['**/*.ts'],
  languageOptions: { parser: tseslint.parser },
  plugins: { architecture: { rules: { boundaries: moduleBoundaries } } },
  rules: { 'architecture/boundaries': 'error' },
};

for (const [file, statement, allowed] of [
  ['domain/item', "type X = import('@nestjs/common').Type", false],
  ['infrastructure/controllers/a', "import '@prisma/client'", false],
  ['infrastructure/controllers/a', "import '../../application/create.js'", true],
  ['application/create', "import '../domain/order.js'", true],
  ['application/create', "import '@nestjs/common'", false],
  ['application/create', "import type { X } from '@prisma/client'", false],
  ['application/create', "import '../infrastructure/db.js'", false],
  ['application/create', "import '../../../database/prisma.service.js'", false],
  ['domain/order', "export * from '../application/create.js'", false],
  ['domain/order', "import './price.js'", true],
  ['domain/order', "import('../../stock/public.js')", false],
  ['infrastructure/repo', "import '../../stock/public.js'", true],
  ['infrastructure/repo', "export * from '../../stock/infrastructure/db.js'", false],
  ['infrastructure/controllers/a', "import '../../../../database/prisma.service.js'", false],
  ['sales.module', "import '../stock/stock.module.js'", true],
  ['sales.module', "import '../stock/domain/item.js'", false],
]) {
  test(file + ': ' + statement, () => {
    const messages = new Linter().verify(statement, config, {
      filename: 'src/modules/sales/' + file + '.ts',
    });
    assert.deepEqual(
      messages.map((m) => m.ruleId),
      allowed ? [] : ['architecture/boundaries'],
    );
  });
}
