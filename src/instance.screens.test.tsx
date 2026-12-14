// @vitest-environment jsdom
// The screens under the clearstream instance: lines, stages and audiences come from the instance, never from the first company's literals.
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, op } from './test/fakeSupabase';
import { harness, person, systemAdmin } from './test/harness';
import { AV_SWATCHES, KB_ACCESS } from './data';
import MapScreen from './screens/Map';
import CreateScreen from './screens/Create';
import KnowledgeScreen from './screens/Knowledge';
import { AdminLibraryScreen, AddLearningDrawer } from './screens/Admin';
import { LibraryScreen } from './screens/Library';
import AdminMappingScreen from './screens/Mapping';
import UsersScreen from './screens/Users';
import { readConfig } from './config';
import { STUDIOS } from './studioData';
import { INSTANCE } from './instance';

vi.mock('#instance', async () => ({ default: (await import('../supabase/functions/_shared/instances/clearstream.ts')).default }));
vi.mock('#instance-seed', async () => ({ seed: (await import('../supabase/functions/_shared/instances/clearstream.seed.ts')).seed }));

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

  it('the map, Library, Create, Knowledge and Admin library name none of the first company\'s words, and the line is Triparty Collateral Management', () => {
    const subject = person({ businessLine: LINE, stage: 'Analyst' });
    const state = { create: { contributions: [], reviews: [], rules: [{ id: 1, user_id: 'u1', lines: [], formats: [], domains: [], audiences: [] }], policies: [], peers: 0 } };
    const shown = (screenId: string, view: (h: ReturnType<typeof harness>) => React.ReactElement) => {
      const h = harness({ subject, access: systemAdmin(), config: { businessLine: LINE }, state: { screen: screenId as never, ...state } });
      const { container } = render(view(h));
      const text = container.textContent ?? '';
      cleanup();
      return text;
    };
    const all = [
      shown('map', (h) => <MapScreen vm={h.vm()} />),
      shown('library', (h) => <LibraryScreen vm={h.vm()} />),
      shown('create', (h) => <CreateScreen c={h.vm().create!} />),
      shown('adminKb', (h) => <KnowledgeScreen kb={h.vm().kb!} />),
      shown('adminLib', (h) => <><AdminLibraryScreen vm={h.vm()} /><AddLearningDrawer vm={{ ...h.vm(), drawerOpen: true }} /></>),
    ].join('\n');
    ['Consulting', 'Tax & Legal', 'Audit', 'ITAA', 'IBR', 'Belgian', 'consulting, audit'].forEach((w) => expect(all, w).not.toContain(w));
    expect(all).toContain('Triparty Collateral Management');
  });

  it('the studio examples and the exam choices name none of the first company\'s topics', () => {
    const subject = person({ businessLine: LINE, stage: 'Analyst' });
    const create = { contributions: [], reviews: [], rules: [{ id: 1, user_id: 'u1', lines: [], formats: [], domains: [], audiences: [] }], policies: [], peers: 0 };
    const formatOf = { podcast: 'Podcast', game: 'Game', flash: 'Flash cards', elearn: 'E-learning' } as const;
    const texts = (Object.keys(formatOf) as (keyof typeof formatOf)[]).flatMap((id) => [0, 1, 2].map((step) => {
      const nw = { line: LINE, aud: '', type: formatOf[id], title: '', dom: 'reg', lvl: '2', stage: 'Analyst', take: '', outline: [], sources: [], ai: false, aiNote: '' };
      const h = harness({ subject, access: systemAdmin(), config: { businessLine: LINE }, state: { screen: 'create', create, createTab: 'new', nw, studio: { view: 'studio', step, id } } as never });
      const { container } = render(<CreateScreen c={h.vm().create!} />);
      const shown = container.textContent + ' ' + Array.from(container.querySelectorAll('input,textarea')).map((e) => (e as HTMLInputElement).placeholder + ' ' + (e as HTMLInputElement).value).join(' ');
      cleanup();
      return shown;
    }));
    const text = texts.join('\n') + '\n' + STUDIOS.filter((d) => d.id in formatOf).flatMap((d) => d.items.map((i) => JSON.stringify(i))).join('\n') + INSTANCE.copy.examLinks.join(' ');
    ['Pillar Two', 'VAT', 'Belgian', 'Azure', 'Energy'].forEach((w) => expect(text, w).not.toContain(w));
    expect(text).toContain('Your topic');
  });

  it('the growth chat and the curriculum copilot name no energy topic', () => {
    const h = harness({ subject: person({ businessLine: LINE, stage: 'Analyst' }), access: systemAdmin(), config: { businessLine: LINE } });
    const vm = h.vm();
    const all = JSON.stringify([vm.chatPrompts.map((p) => p.label), vm.cpPrompts.map((p) => p.label), h.L().scripted('the energy client'), h.L().scriptedCp('energy seniors')]);
    expect(all).not.toMatch(/energy/i);
  });

  it('the avatar swatches are not named after the first company\'s green', () => {
    expect(AV_SWATCHES.map((s) => s[2])).toEqual(['Ink', 'Brand blue', 'Blue', 'Plum', 'Navy']);
  });

  it('readConfig falls back to the instance line, and there is no line-access entry', () => {
    expect(readConfig('?bl=Audit').businessLine).toBe(LINE);
    expect(readConfig('?bl=' + encodeURIComponent(LINE)).businessLine).toBe(LINE);
    expect(KB_ACCESS.map((a) => a[0])).toEqual(['all', 'admins']);
  });
});
