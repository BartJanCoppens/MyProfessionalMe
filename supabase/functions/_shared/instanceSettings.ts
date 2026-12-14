// The company the edge functions speak for, from two secrets (INSTANCE_ORG_PHRASE, INSTANCE_APP_NAME), so no company is named in function code.
// There is no default: a missing secret fails the call. The release sets both secrets before it deploys (the values are the instance file's).
declare const Deno: { env: { get(key: string): string | undefined } };

export type InstanceSettings = { orgPhrase: string; appName: string };

export function instanceSettings(): InstanceSettings {
  const orgPhrase = Deno.env.get('INSTANCE_ORG_PHRASE'), appName = Deno.env.get('INSTANCE_APP_NAME');
  if (!orgPhrase || !appName) throw new Error('Instance settings missing');
  return { orgPhrase, appName };
}
