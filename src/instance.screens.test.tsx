// @vitest-environment jsdom
// The screens under the clearstream instance: lines, stages and audiences come from the instance, never from the first company's literals.
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, op } from './test/fakeSupabase';
import { harness, person, systemAdmin } from './test/harness';
import { KB_ACCESS } from './data';
import MapScreen from './screens/Map';
import AdminMappingScreen from './screens/Mapping';
import UsersScreen from './screens/Users';
import { readConfig } from './config';

vi.mock('#instance', async () => ({ default: (await import('../supabase/functions/_shared/instances/clearstream.ts')).default }));

const LINE = 'Triparty Collateral Management';
const STAGES = ['Analyst', 'Associate', 'Senior associate', 'Associate vice president', 'Vice president', 'Director', 'Managing director'];

beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); window.scrollTo = vi.fn() as unknown as typeof window.scrollTo; });
afterEach(cleanup);

describe('under the clearstream instance', () => {
  it('Users: the line select offers only the instance line, the stage select the seven stages in order', async () => {
    db.reset();
    const row = { id: 'u1', email: 'u1@example.com', full_name: 'Person One', business_line: LINE, must_change_password: false, created_at: '', career_stage: null, counsellor_id: null, roles: [] };
    db.answer((c) => (c.table === 'rpc:manageable_user_ids' ? { data: ['u1'] } : op(c) === 'select' ? { data: [row] } : { data: [] }));
    render(<UsersScreen access={{ userId: 'me', isSystem: true, domains: [] }} meId="me" say={vi.fn()} />);
    await screen.findByText(/of 1 accounts?$/);
    const options = (select: HTMLElement) => within(select).getAllByRole('option').map((o) => o.textContent);
    const selects = screen.getAllByRole('combobox');
    const lineSelect = selects.find((s) => options(s).includes(LINE))!;
    expect(options(lineSelect)).toEqual([LINE]);
    const stageSelect = selects.find((s) => options(s).includes('No stage'))!;
    expect(options(stageSelect)).toEqual(['No stage', ...STAGES]);
    expect(screen.queryByText('Consulting')).toBeNull();
  });

  it('the map centre shows Analyst → Associate for an Analyst', () => {
    const h = harness({ subject: person({ businessLine: LINE, stage: 'Analyst' }), config: { businessLine: LINE } });
    render(<MapScreen vm={h.vm()} />);
    expect(screen.getByText(/^Analyst → Associate · /)).toBeTruthy();
  });

  it('Curriculum mapping shows the instance stage columns and the CMI audience without a reach', () => {
    const h = harness({ subject: person({ businessLine: LINE, stage: 'Analyst' }), access: systemAdmin(), config: { businessLine: LINE }, state: { screen: 'adminMap', mapLens: 'ind' } });
    render(<AdminMappingScreen vm={h.vm()} />);
    ['Analyst', 'Associate', 'Sr associate', 'AVP', 'VP', 'Director', 'MD'].forEach((sh) => expect(screen.getAllByText(sh).length).toBeGreaterThan(0));
    expect(screen.queryByText('Partner')).toBeNull();
    expect(screen.getAllByText('Capital Markets Infrastructure').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Reach not known yet').length).toBeGreaterThan(0);
  });

  it('readConfig falls back to the instance line, and there is no line-access entry', () => {
    expect(readConfig('?bl=Audit').businessLine).toBe(LINE);
    expect(readConfig('?bl=' + encodeURIComponent(LINE)).businessLine).toBe(LINE);
    expect(KB_ACCESS.map((a) => a[0])).toEqual(['all', 'admins']);
  });
});
