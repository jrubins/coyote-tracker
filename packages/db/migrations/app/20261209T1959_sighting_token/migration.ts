#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1e72e16bb29de771dc4d1edaa982f14c3e6d26849f91d16f9b879876a0002377/contract';
import startContract from '../../snapshots/1e72e16bb29de771dc4d1edaa982f14c3e6d26849f91d16f9b879876a0002377/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/76abf9f96c5ecc89c87912e0080893a37ac90e5de70ec8de3076297694e6f197/contract';
import endContract from '../../snapshots/76abf9f96c5ecc89c87912e0080893a37ac90e5de70ec8de3076297694e6f197/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Sighting',
        column: col('tokenHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
