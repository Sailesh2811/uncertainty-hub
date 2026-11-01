-- ═══════════════════════════════════════════════════════════════════════════
-- 0021 — credit prices set against what things cost to serve and what Pro
-- costs to buy (2026-11-01).
--
--   kind        0019 price           now
--   course       999 for 90 days  ->  500 for 90 days
--   project      599 for good     ->  150 for good
--   lab          899 for good     ->  250 for good
--   note-slot    150 for good     ->   50 for good
--   tutor          2 a message    ->    4 a message
--
-- Why. A credit sells for about ₹0.70 in the packs (0015), so the old course
-- price was about ₹700 for one course for a quarter against ₹299 a month for
-- every course with Pro: nobody rational took it, and the credit packs only
-- ever bought tutor messages and hardware runs. At 500 a course is about
-- ₹350, one month of Pro for the one course a reader wants, and it stays
-- timed so that six courses bought outright do not undercut a year of Pro.
-- Projects, labs and note slots are scaled with it.
--
-- The tutor is the one metered tool with a real per-use cost (a model call
-- of a few thousand tokens, roughly ₹1.25 on the model it is planned to run
-- on), and at 2 credits a paid message brought in less than it cost. 4 is
-- the first whole number with a margin. Pro's price, the packs and the
-- daily allowances are unchanged here; those are plan decisions, not
-- prices, and are revisited separately.
--
-- Earning moves with the prices in the same change: services/review.py
-- pays 3 a question answered and 1 more a correct answer (15 to 20 for a
-- full Daily Five), down from 15 and 5 (75 to 100), or a free account would
-- earn a course a week by clicking review questions. That is a constant in
-- the API, not a row here, and is noted so the two are read together.
--
-- Rows already bought keep what they bought: a course row carries its own
-- expires_at and credits_spent, and the ledger holds the debit at the price
-- of the day.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

update public.content_prices set cost = 500 where kind = 'course';
update public.content_prices set cost = 150 where kind = 'project';
update public.content_prices set cost = 250 where kind = 'lab';
update public.content_prices set cost =  50 where kind = 'note-slot';

update public.tool_meters set cost = 4 where tool = 'tutor';

commit;
