-- Review fix (I-2): the live B101 has been reviewed and approved by the owner, so its description now says so, and that it was made with AI.
-- Run once on the Clearstream project instead of re-running clearstream-tcm.sql. It changes only the description of B101, and only while it
-- still holds the text clearstream-tcm.sql first inserted (a no-op if already fixed or edited by the owner); every other field stays as it is.
update public.knowledge_bundles
set data = jsonb_set(data, '{desc}', to_jsonb('Public sources · reviewed by the owner. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened. Made with AI from the listed public sources.'::text))
where id = 'B101'
  and data ->> 'desc' = 'Public sources · awaiting the owner''s review. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened.';
