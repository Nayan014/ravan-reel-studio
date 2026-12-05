"""First-draft effect options from a scene's own words.

When an effect is chosen in the dashboard, this fills the options it can
take from what is said (a key word, a short phrase, a number, listed
points, the creator's name). It never invents facts: anything it cannot
find in the speech, such as a company, a place or chart data, is returned
as missing so the effect-tailor skill (or the creator) supplies it.
"""
import re

STOP = set('''a an and are as at be been but by can do for from get got had has have he her his how i if in into is it
its just like me more my no not now of on or our out over so some than that the their them then there these they
this to too up us very was we were what when where which who why will with you your yours im ive youre dont thats
going really actually'''.split())
NUMBER = re.compile(r'(?<![\w.])([$€£₹]?)(\d[\d,]*(?:\.\d+)?)\s*(%|k|m|x|\+)?', re.I)


def _words(text):
    return [w.strip('.,!?:;"\'()[]{}') for w in text.split() if w.strip('.,!?:;"\'()[]{}')]


def keyword(speech, topic=''):
    """The most telling word: the longest non-filler word in the speech, else in the topic."""
    for text in (speech, topic):
        words = [w for w in _words(text) if w.lower() not in STOP and len(w) > 2 and not w[0].isdigit()]
        if words:
            return max(words, key=len)
    return ''


def phrase(speech, most=5):
    words = _words(speech)
    return ' '.join(words[:most])


def number(speech):
    """(value, prefix, suffix, label) for the first number said, or None."""
    m = NUMBER.search(speech)
    if not m:
        return None
    value = float(m[2].replace(',', ''))
    suffix = (m[3] or '').upper() if (m[3] or '').lower() in ('k', 'm') else (m[3] or '')
    after = []
    for w in _words(speech[m.end():]):
        if w[0].isdigit() or len(after) == 3:
            break
        if w.lower() not in STOP:
            after.append(w)
    return value, m[1], suffix, ' '.join(after)


def points(speech):
    """Listed points: parts split on commas, 'and', 'then' or sentence ends, 2 to 6 of them."""
    parts = [p.strip(' .') for p in re.split(r',|;|\.|\band then\b|\bthen\b|\band\b', speech) if len(_words(p)) >= 1]
    parts = [' '.join(_words(p)[:5]) for p in parts if p]
    return parts[:6] if len(parts) >= 2 else []


def _fit(text, option):
    limit = option.get('max_length')
    return text[:limit].rstrip() if limit else text


def tailor_effect_options(entry, speech='', topic='', creator='', handle='', channel='', existing_options=None):
    """(options, missing) for a catalogue entry. Existing options are kept."""
    options = dict(existing_options or {})
    spec = entry['options']
    name = entry['name']
    word = keyword(speech, topic)
    found = {}
    if name == 'stat-counter':
        n = number(speech)
        if n:
            found.update(value=n[0], decimals=0 if n[0].is_integer() else 1, prefix=n[1], suffix=n[2], label=n[3])
    elif name in ('checklist', 'step-flow'):
        items = points(speech)
        if items:
            found['items' if name == 'checklist' else 'steps'] = items
    elif name == 'lower-third':
        found.update(name=creator, title=channel or handle)
    elif name in ('kinetic-title', 'highlight-box', 'handwrite'):
        found['text'] = phrase(speech, 4 if name == 'handwrite' else 5)
    elif name == 'word-behind':
        found['text'] = word.upper()
    elif 'text' in spec and spec['text']['type'] == 'text':
        found['text'] = word
    for key, value in found.items():
        if key in spec and key not in options and value not in ('', None, []):
            if isinstance(value, list):
                item = spec[key].get('item', {})
                value = [_fit(v, item) for v in value][:spec[key].get('max_items', len(value))]
            options[key] = _fit(value, spec[key]) if isinstance(value, str) else value
    missing = [k for k, o in spec.items() if o.get('required') and options.get(k) in (None, '', [])]
    return options, missing
