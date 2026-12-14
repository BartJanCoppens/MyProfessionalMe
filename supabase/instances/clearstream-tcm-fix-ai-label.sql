-- Review fix (I-2): the description of bundle B101 now says it was made with AI from the listed public sources and reviewed by the owner.
-- Run once on the Clearstream project instead of re-running clearstream-tcm.sql. It changes only the description of B101, and only while it
-- still holds the old text (a no-op if already fixed or edited by the owner); status, updated_at and every other field stay as they are.
update public.knowledge_bundles
set data = jsonb_set(data, '{desc}', to_jsonb('Public sources · awaiting the owner''s review. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened. Made with AI from the listed public sources and reviewed by the owner.'::text))
where id = 'B101'
  and data ->> 'desc' = 'Public sources · awaiting the owner''s review. Paraphrased passages from ten public pages on triparty repo and collateral management, Eurosystem collateral, market infrastructure standards and securities lending; each passage names its source number and the day it was opened.';
