#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1e72e16bb29de771dc4d1edaa982f14c3e6d26849f91d16f9b879876a0002377/contract';
import endContract from '../../snapshots/1e72e16bb29de771dc4d1edaa982f14c3e6d26849f91d16f9b879876a0002377/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d66c50f1ad3d9edd716db2f69f1e229877832c8c35121487a8f8e43df1253466/contract';
import startContract from '../../snapshots/d66c50f1ad3d9edd716db2f69f1e229877832c8c35121487a8f8e43df1253466/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Sighting',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('latitude', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('longitude', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sighting',
        index: 'Sighting_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
