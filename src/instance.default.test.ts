// The default instance (myprofessionalme) holds exactly today's literals from src/data.ts, so moving the app onto INSTANCE changes nothing.
import { describe, expect, it } from 'vitest';
import instance from '../supabase/functions/_shared/instances/myprofessionalme';
import { AUDS, BLS, KB_ACCESS, STAGE_FR, STAGES, STG_SHORT } from './data';

const STAGES_TODAY = ['Analyst', 'Consultant', 'Senior consultant', 'Manager', 'Senior manager', 'Director', 'Partner'];
const STAGE_FR_TODAY = [.19, .25, .26, .15, .08, .04, .03];
const STG_SHORT_TODAY = ['Analyst', 'Consultant', 'Senior', 'Manager', 'Sr manager', 'Director', 'Partner'];
const BLS_TODAY = ['Consulting', 'Audit', 'Tax & Legal'];
const AUD_BL_TODAY = [['Consulting', 'Consulting', 508], ['Audit', 'Audit', 412], ['Tax & Legal', 'Tax & Legal', 366]];
const AUD_IND_TODAY = [['ind:energy', 'Energy & utilities', 84], ['ind:health', 'Healthcare', 61], ['ind:whole', 'Wholesale & retail', 97], ['ind:public', 'Public sector', 73]];
const AUD_TEC_TODAY = [['tec:data', 'Data & Azure', 118], ['tec:sap', 'SAP', 64], ['tec:ai', 'Generative AI', 142]];

describe('the myprofessionalme instance equals the literals the app had', () => {
  it('stages', () => {
    expect([...instance.stages]).toEqual(STAGES_TODAY);
    expect([...instance.stageShare]).toEqual(STAGE_FR_TODAY);
    expect([...instance.stageShort]).toEqual(STG_SHORT_TODAY);
  });
  it('lines and audiences', () => {
    expect([...instance.lines]).toEqual(BLS_TODAY);
    expect(instance.lines.map((l) => [l, l, instance.lineReach[l]])).toEqual(AUD_BL_TODAY);
    expect(instance.industries).toEqual(AUD_IND_TODAY);
    expect(instance.technologies).toEqual(AUD_TEC_TODAY);
  });
  it('is what data.ts exports now', () => {
    expect(STAGES).toEqual(STAGES_TODAY);
    expect(STAGE_FR).toEqual(STAGE_FR_TODAY);
    expect(STG_SHORT).toEqual(STG_SHORT_TODAY);
    expect(BLS).toEqual(BLS_TODAY);
    expect(AUDS.bl).toEqual(AUD_BL_TODAY);
    expect(AUDS.ind).toEqual(AUD_IND_TODAY);
    expect(AUDS.tec).toEqual(AUD_TEC_TODAY);
    expect(KB_ACCESS.map((a) => a[0])).toEqual(['all', 'tl', 'admins']);
  });
});
