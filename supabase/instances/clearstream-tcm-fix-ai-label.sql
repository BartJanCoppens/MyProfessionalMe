-- Review fix (I-2): the live B101 description (set when the owner approved the bundle, 14 Dec 2026) gains the sentence that it was made with AI.
-- Run once on the Clearstream project instead of re-running clearstream-tcm.sql. It changes only the description of B101, and only while it
-- still holds that approved text exactly (a no-op if already fixed or edited by the owner); every other field stays as it is.
update public.knowledge_bundles
set data = jsonb_set(data, '{desc}', to_jsonb('Public sources · reviewed by the owner on 14 Dec 2026. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened. Made with AI from the listed public sources.'::text))
where id = 'B101'
  and data ->> 'desc' = 'Public sources · reviewed by the owner on 14 Dec 2026. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened.';
