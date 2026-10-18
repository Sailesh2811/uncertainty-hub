"""
Project briefs: the prose, guided steps, starter code and solutions of each
project workspace, served by GET /api/projects/{slug}/brief.

They used to ship in the frontend bundle (lib/projectWorkspaces/<slug>.js), so
the paywall on a project was a check on the page and anyone could read every
brief out of the JavaScript. The text now lives in content/projects/<slug>.json
and leaves the server only for an account that has the project. What stays in
the bundle is each step's validator, a function of the run's output, which the
frontend merges back in by step index.

Files are read once and cached, like lessons (see lesson_content.py). The slug
is checked against the roster before it reaches a path, so a request cannot
name a file outside this folder.
"""

import json
import os
from functools import lru_cache

from app.services.project_index import project_exists

BRIEFS_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "content", "projects")


def brief_path(slug):
    return os.path.join(BRIEFS_PATH, f"{slug}.json")


def has_brief(slug):
    """True when `slug` is on the roster and has a workspace brief."""
    return project_exists(slug) and os.path.isfile(brief_path(slug))


@lru_cache(maxsize=None)
def load_brief(slug):
    """The brief for `slug`. Raises FileNotFoundError for anything that is not
    a roster project with a brief."""
    if not project_exists(slug):
        raise FileNotFoundError(slug)
    with open(brief_path(slug), encoding="utf-8") as f:
        return json.load(f)
