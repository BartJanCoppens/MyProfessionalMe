// The avatar functions name the company from two secrets, never from code: a missing secret fails the call.
import { afterEach, describe, expect, it } from 'vitest';
import { inputClassifierAsk, outputClassifierAsk } from '../../supabase/functions/_shared/avatarGuard.ts';
import { scorePromptHash, scoreRequest } from '../../supabase/functions/_shared/avatarScore.ts';
import { instanceSettings, isSettingsMissing } from '../../supabase/functions/_shared/instanceSettings.ts';
import { resetDenoEnv, setDenoEnv } from '../test/denoEnv';

const score = { title: 'T', situation: 's', counterpart: 'c', points: [], turns: [] } as unknown as Parameters<typeof scoreRequest>[0];
afterEach(resetDenoEnv);

describe('instanceSettings', () => {
  it('reads the two secrets', () => {
    setDenoEnv({ INSTANCE_ORG_PHRASE: 'Acme, a firm', INSTANCE_APP_NAME: 'AcmeMe' });
    expect(instanceSettings()).toEqual({ orgPhrase: 'Acme, a firm', appName: 'AcmeMe' });
  });
  it.each([['INSTANCE_ORG_PHRASE'], ['INSTANCE_APP_NAME']])('fails with "Instance settings missing" when %s is not set', (key) => {
    setDenoEnv({ [key]: undefined });
    expect(() => instanceSettings()).toThrow('Instance settings missing');
  });
  it('treats an empty secret as missing', () => {
    setDenoEnv({ INSTANCE_APP_NAME: '' });
    expect(() => instanceSettings()).toThrow('Instance settings missing');
  });
});

describe('the avatar guards and the scorer', () => {
  it('put the firm phrase and the app name from the secrets into their prompts', () => {
    setDenoEnv({ INSTANCE_ORG_PHRASE: 'Acme, a firm', INSTANCE_APP_NAME: 'AcmeMe' });
    expect(inputClassifierAsk('hello').system).toContain('in a professional conversation at Acme, a firm. ');
    expect(outputClassifierAsk('hello').system).toContain('in a professional conversation at Acme, a firm, STAYED IN CHARACTER');
    expect(scoreRequest(score).system).toContain('in the Avatar practice of AcmeMe, a platform for professionals.');
  });
  it('say the default words when the secrets hold the default instance values', () => {
    expect(inputClassifierAsk('hello').system).toContain('in a professional conversation at a consulting, audit, tax and legal firm. ');
    expect(scoreRequest(score).system).toContain('in the Avatar practice of MyProfessionalMe, a platform for professionals.');
  });
  it.each([
    ['the input classifier', () => inputClassifierAsk('x')], ['the output classifier', () => outputClassifierAsk('x')], ['the scorer', () => scoreRequest(score)],
  ])('%s fails without the secrets', (_n, call) => {
    setDenoEnv({ INSTANCE_ORG_PHRASE: undefined, INSTANCE_APP_NAME: undefined });
    expect(call).toThrow('Instance settings missing');
  });
  it('the score prompt hash fails without the secrets', async () => {
    setDenoEnv({ INSTANCE_APP_NAME: undefined });
    await expect(scorePromptHash()).rejects.toThrow('Instance settings missing');
  });
});

describe('isSettingsMissing', () => {
  it('recognises the error by its message, so the function can answer it by name', () => {
    expect(isSettingsMissing(new Error('Instance settings missing'))).toBe(true);
    expect(isSettingsMissing(new Error('other'))).toBe(false);
    expect(isSettingsMissing('Instance settings missing')).toBe(false);
  });
});
