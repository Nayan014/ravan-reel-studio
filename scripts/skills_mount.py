"""Locate skills mounted from the shared AI Brain.

scripts/ai_brain.py links this studio's own skills (skills/) and the brain's global skills into
.agents/skills/<name> (also .claude/ and .gemini/). The effects package, its .venv and its caches live
in that brain copy, next to its setup.sh.
"""
from pathlib import Path

STUDIO = Path(__file__).resolve().parents[1]
MOUNT = Path('.agents/skills')


def skill_dir(name, studio=STUDIO):
    """Mounted skill folder as a studio path (not resolved), or a clear error when the brain is not mounted."""
    path = studio / MOUNT / name
    if not (path / 'SKILL.md').is_file():
        raise FileNotFoundError(f'Skill "{name}" is not mounted at {(MOUNT / name).as_posix()}. '
                                'Run: python3 scripts/ai_brain.py')
    return path


def effects_runtime(studio=STUDIO):
    """Real effects folder in the brain, where setup.sh keeps .venv and .cache."""
    return skill_dir('effects', studio).resolve()
