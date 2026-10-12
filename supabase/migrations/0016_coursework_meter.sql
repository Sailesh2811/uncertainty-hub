-- ═══════════════════════════════════════════════════════════════════════════
-- 0016 — coursework-run: a meter for code run from a project or assessment.
--
-- 0015 metered the Compiler and notebook (code-run) and left a project's code
-- track and an assessment's code question unmetered, chosen by a `surface`
-- field the browser sends. The browser's word is not a fact: any client could
-- send surface = 'project' from anywhere and run code free without limit.
--
-- Nothing the server holds can prove a run is coursework (a project editor
-- runs whatever is typed into it), so coursework is not free; it has its own
-- meter with an allowance far above what a student working through a project
-- or test uses in a day. Claiming "project" can now buy at most this many
-- extra runs a day, after which use_tool() charges credits like any tool.
-- The API meters every run and treats an unknown surface as code-run.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

insert into public.tool_meters (tool, free_per_day, cost) values
  ('coursework-run', 150, 1);

commit;
