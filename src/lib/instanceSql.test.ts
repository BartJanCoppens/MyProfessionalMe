// scripts/instance-sql: the generated setup script of an instance and its separation scan. The PGlite checks are in scripts/instance-pglite.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clearstream from '../../supabase/functions/_shared/instances/clearstream.ts';
import mpm from '../../supabase/functions/_shared/instances/myprofessionalme.ts';
import { INSTANCE_IDS } from '../../supabase/functions/_shared/instances/index.ts';
import { FROZEN_PREAMBLE_PHRASE, instanceSql, scanSql } from '../../scripts/instance-sql-build.ts';

const GUARD = "do $$ begin if exists (select 1 from public.profiles) then raise exception 'Instance setup runs only on a new project'; end if; end $$;";
const file = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

describe('instanceSql', () => {
  const sql = instanceSql(clearstream);
  it('opens the transaction, then the guard, so a refused run changes nothing', () => {
    expect(sql.startsWith('begin;\n' + GUARD)).toBe(true);
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
  });
  it('replaces the reference rows in the instance order', () => {
    expect(sql).toContain("('Triparty Collateral Management', 0)");
    expect(sql).toContain("('Analyst', 0), ('Associate', 1), ('Senior associate', 2), ('Associate vice president', 3), ('Vice president', 4), ('Director', 5), ('Managing director', 6)");
  });
  it('swaps the frozen preamble phrase for the orgPhrase and blanks the migration statements', () => {
    expect(sql).toContain(`'${FROZEN_PREAMBLE_PHRASE}'`);
    expect(sql).toContain("'Clearstream, the post-trade services provider of Deutsche Börse Group'");
    expect(sql).toContain('update supabase_migrations.schema_migrations set statements = null;');
  });
  it('escapes a quote in a value', () => {
    expect(instanceSql({ ...clearstream, orgPhrase: "O'Neil" })).toContain("'O''Neil'");
  });
  it('is the committed supabase/instances/clearstream.sql', () => expect(file('supabase/instances/clearstream.sql')).toBe(sql));
});

describe('scanSql', () => {
  const sql = scanSql(clearstream, [mpm]);
  it('searches for the other instance\'s own names and leaves out the shared ones', () => {
    ['Consulting', 'Tax & Legal', 'Senior consultant', 'Partner'].forEach((n) => expect(sql).toContain(n));
    ['Analyst', 'Director', 'Triparty'].forEach((n) => expect(sql).not.toContain(n));
  });
  it('is read-only', () => expect(sql).not.toMatch(/\b(insert|update|delete|create|drop|alter)\b\s/i));
  it('is the committed supabase/instances/clearstream.scan.sql', () => expect(file('supabase/instances/clearstream.scan.sql')).toBe(sql));
});

describe('INSTANCE_IDS', () => {
  it('lists every instance file, and only those', () => {
    const files = readdirSync(new URL('../../supabase/functions/_shared/instances/', import.meta.url))
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.seed.ts') && !['types.ts', 'brand.ts', 'index.ts'].includes(f)).map((f) => f.slice(0, -3));
    expect([...INSTANCE_IDS].sort()).toEqual(files.sort());
  });
});
