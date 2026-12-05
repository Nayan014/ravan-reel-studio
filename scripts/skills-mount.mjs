// scripts/ai_brain.py mounts this studio's own skills (skills/) and the shared AI Brain's global skills into
// .agents/skills/<name>. The effects package, its .venv and its caches live in that brain copy.
import {existsSync, realpathSync} from 'node:fs';
import {join} from 'node:path';

export const SKILLS_MOUNT = '.agents/skills';
export const MISSING_EFFECTS = 'Effects are not mounted at .agents/skills/effects. Run: python3 scripts/ai_brain.py';

export const skillDir = (root, name) => join(root, SKILLS_MOUNT, name);

// Real folder of the mounted effects package, or null while the brain is not mounted.
export function effectsDir(root) {
  const dir = skillDir(root, 'effects');
  try {
    return existsSync(join(dir, 'SKILL.md')) ? realpathSync(dir) : null;
  } catch {
    return null;
  }
}

export const effectsPython = root =>
  join(skillDir(root, 'effects'), '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
