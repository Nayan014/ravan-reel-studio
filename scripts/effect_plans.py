"""The studio's view of the effects engine mounted from the AI Brain.

One place for the effect catalogue, the engine commands, and moving plans
saved with the earlier effects (numbered ids under a shot's "vibha" field)
to the current engine (effect names under "effects").
"""
import copy
import hashlib
import json
from pathlib import Path

from skills_mount import skill_dir

STUDIO = Path(__file__).resolve().parents[1]

# Earlier catalogue ids mapped to the nearest current effect, or None where nothing is close.
LEGACY = {
    '1': None, '2': None, '3': 'face-lock', '4': None, '5': 'punch-in', '6': 'word-behind', '7': 'spotlight',
    '8': 'checklist', '9': 'cinematic-grade', '10': None, '11': 'checklist', '12': 'notification-stack',
    '13': None, '14': 'speed-ramp', '15': 'glitch-cut', '16': None, '17': None, '18': None, '19': None,
    '20': 'zoom-blur', '21': 'word-behind', '22': 'handwrite', '23': None, '24': 'colour-pop',
    '25': 'kinetic-title', '26': 'word-behind', '27': 'checklist', '28': 'film-look', '29': 'highlight-box',
    '30': None, '31': None, '32': 'side-by-side', '33': None, '34': None, '35': None, '36': 'checklist',
    '37': 'stat-counter', '38': None, '39': None, '40': 'checklist', '41': 'word-behind', '42': 'slow-push',
    '43': 'punch-in', '44': 'notification-stack', '45': None, '46': 'highlight-box', '47': None, '48': None,
    '49': 'strike-word', '50': 'handwrite', '51': None, 'b1': 'spotlight', 'b2': 'word-behind', 'b3': 'stat-counter',
}
OPTION_RENAMES = {'color': 'colour'}
# Options that name a project file; the engine needs them as absolute paths.
MEDIA_OPTIONS = ('media', 'image', 'before', 'after', 'india_outline')


def effects_root():
    return skill_dir('effects', STUDIO)


def catalogue():
    """Offered effects keyed by name (hidden ones such as studio-light are applied by the workflow)."""
    rows = json.loads((effects_root() / 'references/catalogue.json').read_text(encoding='utf-8'))
    return {row['name']: row for row in rows if not row.get('hidden')}


def camera_effects():
    return {name for name, row in catalogue().items() if row['group'] == 'camera'}


def engine_digest():
    """Changes whenever the engine's code, fonts or models change, so cached renders are redone."""
    root = effects_root()
    files = [p for name in ('scripts', 'fonts', 'models') for p in sorted((root / name).rglob('*'))
             if p.is_file() and '__pycache__' not in p.parts]
    h = hashlib.sha256()
    for path in files:
        h.update(str(path.relative_to(root)).encode())
        h.update(hashlib.sha256(path.read_bytes()).digest())
    return h.hexdigest()


def render_command(runtime, plan, source, out, width):
    return [runtime, effects_root() / 'scripts/effects.py', 'render', '--plan', plan, source, out, '--width', str(width)]


def still_command(runtime, plan, source, out, times, width, comparison=None):
    """Writes out (one time) or <stem>_<t:.2f><suffix> per time, exactly as the render would look."""
    return [runtime, effects_root() / 'scripts/effects.py', 'still', '--plan', plan, source, out,
            '--at', ','.join(str(t) for t in times), '--width', str(width),
            *(['--comparison', comparison] if comparison else [])]


def still_files(out, times):
    out = Path(out)
    return [out] if len(times) == 1 else [out.with_name(f'{out.stem}_{t:.2f}{out.suffix}') for t in times]


def check_options(name, options, entries=None):
    """Unknown or missing required options are caught here; the engine checks values when it runs."""
    entries = entries or catalogue()
    entry = entries.get(name)
    if entry is None:
        raise ValueError(f'Unknown effect {name!r}. Choose one from the effects catalogue.')
    if not isinstance(options, dict):
        raise ValueError(f'{name}: options must be an object.')
    unknown = set(options) - set(entry['options'])
    if unknown:
        raise ValueError(f'{name}: unknown option(s) {", ".join(sorted(unknown))}. '
                         f'Options: {", ".join(entry["options"]) or "none"}.')
    missing = [k for k, o in entry['options'].items() if o.get('required') and options.get(k) in (None, '', [])]
    if missing:
        raise ValueError(f'{name}: set {", ".join(missing)} from what is said in the scene.')
    return entry


def _fits(value, option):
    """Whether an earlier option value is valid as is for the current option; otherwise it is dropped."""
    kind = option['type']
    if kind == 'text':
        return isinstance(value, str) and len(value) <= option.get('max_length', len(value))
    if kind == 'colour':
        return isinstance(value, str) and len(value) == 7 and value.startswith('#')
    if kind == 'choice':
        return value in option.get('values', [])
    if kind == 'number':
        return type(value) in (int, float) and option.get('min', value) <= value <= option.get('max', value)
    return False


def _migrate_effect(effect, entries):
    """(new effect or None, note). Keeps timing and the options the new effect understands."""
    old = str(effect.get('id', '')).lower()
    if old in entries:
        return effect, None
    name = LEGACY.get(old)
    if name is None or name not in entries:
        return None, f'#{effect.get("id")} has no counterpart in the current effects'
    allowed = entries[name]['options']
    options = {}
    for key, value in (effect.get('options') or {}).items():
        key = OPTION_RENAMES.get(key, key)
        if key in allowed and _fits(value, allowed[key]):
            options[key] = value
    row = {'id': name, 'name': name, 'start': effect['start'], 'end': effect['end'], 'options': options,
           'migrated_from': effect.get('id')}
    try:
        check_options(name, options, entries)
    except ValueError:
        row['needs_review'] = True
    return row, f'#{effect.get("id")} became {name}'


def migrate_shot(shot, entries=None):
    """Move a shot saved with the earlier effects to the current ones. Returns notes, empty if nothing changed."""
    if 'vibha' not in shot:
        return []
    entries = entries or catalogue()
    old = shot.pop('vibha') or {}
    effects, notes = [], []
    for effect in old.get('effects', []):
        row, note = _migrate_effect(copy.deepcopy(effect), entries)
        if row:
            effects.append(row)
        if note:
            notes.append(note)
    status = old.get('status', 'pending')
    if status == 'selected' and not effects:
        status = 'pending'    # nothing carried over: the creator chooses again
    shot['effects'] = {'status': status, 'effects': effects}
    if notes:
        shot['effects']['migration'] = notes
    return notes or ['moved to the current effects']


def migrate_plan(plan):
    entries = None
    changed = False
    for shot in plan.get('shots', []):
        if 'vibha' in shot:
            entries = entries or catalogue()
            migrate_shot(shot, entries)
            changed = True
    return changed
