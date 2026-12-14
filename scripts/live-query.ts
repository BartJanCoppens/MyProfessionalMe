// The one reader of the linked project for the catalogue scripts: a read-only SELECT through `supabase db query --linked`.
import { execFileSync } from 'node:child_process';

export const query = <T>(sql: string): T[] => JSON.parse(execFileSync('supabase', ['db', 'query', '--linked', '--agent=no', '-o', 'json', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).replace(/^[^[]*/, ''));
