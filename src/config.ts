// The Claude Design prototype exposed these as editable props. Here they have defaults
// and can be overridden from the URL, e.g. ?screen=team&view=radar&bl=Audit&motion=off
import { INSTANCE } from './instance';
import type { Screen, View } from './types';

export type Config = {
  businessLine: string;
  startScreen: Screen;
  homeView: View;
  showMarks: boolean;
  liveAssistant: boolean;
  motion: boolean;
};

const SCREENS: Screen[] = ['map', 'library', 'team', 'adminLib', 'adminMap', 'adminKb', 'users', 'adminAi', 'projects', 'profile', 'create', 'approvals'];
const VIEWS: View[] = ['constellation', 'radar', 'road'];

export function readConfig(search = window.location.search): Config {
  const q = new URLSearchParams(search);
  const flag = (k: string, d: boolean) => (q.has(k) ? !['0', 'false', 'off', 'no'].includes(String(q.get(k)).toLowerCase()) : d);
  const bl = q.get('bl');
  const screen = q.get('screen') as Screen | null;
  const view = q.get('view') as View | null;
  return {
    businessLine: INSTANCE.lines.find((b) => b === bl) || INSTANCE.defaultLine,
    startScreen: screen && SCREENS.includes(screen) ? screen : 'map',
    homeView: view && VIEWS.includes(view) ? view : 'constellation',
    showMarks: flag('marks', true),
    liveAssistant: flag('live', true),
    motion: flag('motion', true),
  };
}
