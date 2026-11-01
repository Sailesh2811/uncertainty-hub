-- ═══════════════════════════════════════════════════════════════════════════
-- DRAFT — NOT APPLIED. NOT A MIGRATION.
--
-- This file lives in CRMsr/drafts/ and is suffixed .draft.sql so that
-- supabase/migrate.mjs, which reads supabase/migrations/*.sql, cannot see it.
-- To apply: review it, renumber it against whatever the series ends at, and
-- copy it into supabase/migrations/. Run supabase/tests/run.sh first.
--
-- 0020 — consent: who may be emailed, about what, and how they stop it.
--
-- WHY THIS EXISTS
--   There is no outbound email anywhere in the platform today, and no record
--   of consent anywhere in migrations 0001..0019. Both gaps have to close in
--   that order: a send path built before a consent record is one that has to
--   be unwound.
--
-- THE TWO BOOLEANS ARE NOT A PREFERENCE PAIR, THEY ARE TWO LEGAL BASES
--   product_email  — telling a paying customer their card failed, or that a
--                    certificate is ready. Servicing an existing relationship.
--                    Defaults true. A toggle is still offered.
--   marketing_email— anything promotional. Needs consent under DPDP and GDPR,
--                    so it defaults FALSE and that default is the point.
--   Collapsing these into one switch means either mailing people who did not
--   agree, or failing to tell a customer their subscription died.
--
-- NO TRIGGER, NO ROW AT SIGNUP
--   handle_new_user() is deliberately NOT touched. It is working code that
--   already carries the admin bootstrap and the three-way name fallback, and
--   adding to it is a change to a path every signup runs through.
--   Instead, absence is read as the defaults by mailable_users below. A user
--   who never opens Settings has no row and is treated as product_email true,
--   marketing_email false, which is the safe reading in both directions.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── preferences ────────────────────────────────────────────────────────────

create table public.user_preferences (
  -- The preferences ARE the user, one row each, so the uid is the key and
  -- every policy is `user_id = auth.uid()` with no lookup in between. Same
  -- shape as profiles.
  user_id uuid primary key references auth.users(id) on delete cascade,

  product_email   boolean not null default true,
  marketing_email boolean not null default false,

  -- When marketing consent was given, and where. Null means never given.
  -- `source` is stored because under DPDP you may have to show not just that
  -- someone agreed but where they were standing when they did.
  consent_at     timestamptz,
  consent_source text,

  -- Keyed, not guessable, and not the uid: this token appears in a URL in an
  -- email, so it must not be a key that identifies the account anywhere else.
  -- Unique so the unsubscribe route is a single indexed lookup with no session.
  unsubscribe_token uuid not null unique default gen_random_uuid(),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint user_preferences_source_known
    check (consent_source is null
           or consent_source in ('signup', 'settings', 'pricing', 'import')),

  -- Consent needs a timestamp to be evidence. Marketing on with no recorded
  -- time is a row that cannot be defended, so the constraint refuses it.
  constraint user_preferences_consent_dated
    check (marketing_email = false or consent_at is not null)
);

comment on table public.user_preferences is
  'Email consent, one row per account. No row means the defaults: product mail yes, marketing no.';
comment on column public.user_preferences.product_email is
  'Service mail about an existing relationship: payment failed, certificate ready. Not marketing.';
comment on column public.user_preferences.marketing_email is
  'Promotional mail. Opt-in only, which is why it defaults false.';
comment on column public.user_preferences.unsubscribe_token is
  'Bearer token for the sessionless unsubscribe route. Not the uid, because it travels in email.';

create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.touch_updated_at();

alter table public.user_preferences enable row level security;

-- Read and write split, matching profiles: a future feature (an admin support
-- screen showing why someone is not receiving mail) plausibly widens read
-- without widening write, and separate policies mean that change is one
-- statement.
create policy "Users read their own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users insert their own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users update their own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No delete policy. Withdrawing consent is an update to false, not a delete:
-- the row IS the evidence of what was agreed and when, and deleting it loses
-- the proof that they ever opted out.

-- ── suppression ────────────────────────────────────────────────────────────
-- Hard bounces and spam complaints, written by the provider's webhook.
--
-- Keyed by ADDRESS, not uid, and this is a deliberate exception to the
-- ownership rule in 0001. A bounce is a fact about a mailbox. The mailbox may
-- outlive the account, may never have had one, and a user who changes their
-- email should not inherit the old address's reputation. This is the same
-- exception contest invites already make, for the same reason.

create table public.email_suppression (
  email      text primary key,
  reason     text not null,
  created_at timestamptz not null default now(),

  constraint email_suppression_reason_known
    check (reason in ('bounce', 'complaint', 'manual')),
  constraint email_suppression_email_len check (length(email) <= 320)
);

comment on table public.email_suppression is
  'Addresses that must never be mailed again. Written by the provider webhook as service_role.';

alter table public.email_suppression enable row level security;

-- No policy for any role, deliberately. Service role only. A user cannot read
-- it (it would leak which addresses have bounced across accounts) and cannot
-- write it (removing yourself from a suppression list is how a sender gets
-- blocklisted).

-- ── mailable_users ─────────────────────────────────────────────────────────
-- The single source of "may we email this person, and about what".
--
-- Every hard gate lives HERE rather than in each campaign, because a gate
-- repeated in five campaigns is a gate forgotten in the sixth. A campaign
-- never queries profiles directly; it selects from this view and reads the
-- column matching its own kind.

create or replace view public.mailable_users
with (security_invoker = on) as
select
  p.id        as user_id,
  p.email,
  p.full_name,
  -- coalesce, because no row means the defaults. This is what makes the
  -- missing signup trigger safe.
  coalesce(up.product_email,   true)  as product_email,
  coalesce(up.marketing_email, false) as marketing_email,
  up.unsubscribe_token
from public.profiles p
left join public.user_preferences up on up.user_id = p.id
where p.email is not null            -- phone-only identities have none
  and p.suspended_at is null         -- 0018: a suspension reaches every path
  and not exists (
    select 1 from public.email_suppression s where s.email = p.email
  );

comment on view public.mailable_users is
  'Who may be emailed and about what. Carries the suspension, null-address and suppression gates so no campaign can forget them. security_invoker.';

grant select on public.mailable_users to authenticated;

commit;

-- ── open questions for review ──────────────────────────────────────────────
-- 1. unsubscribe_token never rotates. If a forwarded email leaks one, the
--    holder can toggle that user's preferences for good. Options: rotate on
--    use, or accept it (the blast radius is "someone else unsubscribed you",
--    which is annoying and not dangerous). Decide before shipping.
-- 2. mailable_users is security_invoker, so the send job must read it as
--    service_role to see everyone. Confirm that is the intent: it means the
--    job is the seventh justified service_db() caller and should be named as
--    such in CLAUDE.md alongside the other six.
