// The firm phrase and the app name in the prompts come from the instance. The default instance words every prompt exactly as before;
// the clearstream instance names Clearstream and none of the first company's words.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { harness } from './test/harness';
import { importUnderInstance } from './test/instanceEnv';
import { screensRequest } from './logic/gamePrompt';
import { planRequest } from './logic/planPrompt';
import { emptyPlan } from './logic/trajectoryPlan';
import { blankTrajectory } from './logic/trajectoryEdit';
import { DRAWN_LICENCE } from './logic/stockLooks';
import * as store from './lib/aiStore';
import { systemAdmin } from './test/harness';

vi.mock('./lib/aiStore', () => ({ askAi: vi.fn(), loadAiAdmin: vi.fn(), loadLiveUses: vi.fn(async () => []), loadStockVoices: vi.fn(async () => []), loadStockLooks: vi.fn(async () => []) }));

const FIRM = 'a consulting, audit, tax and legal firm';
const CLEARSTREAM = 'Clearstream, the post-trade services provider of Deutsche Börse Group';
const gameBrief = { title: 'T', concept: 'c', win: 'w', player: 'p', look: 'l', timer: 't', rounds: [], role: null };
const planInput = () => ({ trajectory: { ...blankTrajectory('Audit'), id: 'T' }, record: { trajectoryId: 'T', plan: emptyPlan(), messages: [], bundleIds: [], updatedAt: null },
  pool: [], catalogue: [], say: 'Plan it', focus: null, mode: 'talk' as const, brief: null } as unknown as Parameters<typeof planRequest>[0]);

afterEach(() => vi.clearAllMocks());

describe('the default instance words its prompts as before', () => {
  it('growth assistant', () => {
    expect(harness().L().sysPrompt()).toMatch(/^You are the growth assistant inside MyProfessionalMe, the learning platform of a consulting, audit, tax and legal firm\. You talk with /);
  });
  it('plan, game and stock-look texts', () => {
    expect(planRequest(planInput()).request.system).toContain('You help an admin of MyProfessionalMe, the learning platform of a consulting, audit, tax and legal firm, build the plan');
    expect(screensRequest(gameBrief).system).toContain('for the Game Studio of MyProfessionalMe: the file index.html.');
    expect(DRAWN_LICENCE).toBe('Drawn in code for MyProfessionalMe · no real person · no third-party image');
  });
  it('curriculum copilot', async () => {
    vi.mocked(store.askAi).mockResolvedValueOnce('{"reply":"ok","ops":[]}' as never);
    const h = harness({ access: systemAdmin(), config: { liveAssistant: true }, state: { screen: 'adminMap', aiLive: ['curriculum_copilot'] } });
    await h.L().askCp('Anything?');
    expect(JSON.stringify(vi.mocked(store.askAi).mock.calls[0])).toContain('You are the curriculum copilot of ' + FIRM + '. Learnings are mapped');
  });
});

describe('the clearstream instance names Clearstream', () => {
  it('growth assistant, plan and game prompts', async () => {
    const { sys, plan, game } = await importUnderInstance('clearstream', async () => {
      const { harness: h } = await import('./test/harness'), { planRequest: pr } = await import('./logic/planPrompt'), { screensRequest: sr } = await import('./logic/gamePrompt');
      return { sys: h().L().sysPrompt(), plan: pr(planInput()).request.system ?? '', game: sr(gameBrief).system ?? '' };
    });
    expect(sys).toContain('You are the growth assistant inside MyProfessionalMe, the learning platform of ' + CLEARSTREAM + '. You talk with ');
    expect(plan).toContain('the learning platform of ' + CLEARSTREAM + ', build the plan');
    for (const t of [sys, plan, game]) expect(t).not.toContain('consulting, audit');
  });
});
