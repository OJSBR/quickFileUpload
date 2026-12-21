#!/usr/bin/env python3
"""Writes locale/<code>/locale.po from tools/translations.json (keys in KEYS order)."""
import json, os

KEYS = ['displayName', 'description', 'reviewDetails']
PREFIX = 'plugins.generic.quickFileUpload.'
REVIEWED = {'en', 'pt', 'pt_BR', 'es', 'ca', 'gl', 'fr', 'fr_CA', 'it', 'de', 'nl'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def esc(s):
    return s.replace('\\', '\\\\').replace('"', '\\"')


data = json.load(open(os.path.join(ROOT, 'tools', 'translations.json'), encoding='utf-8'))
for code, values in data.items():
    assert len(values) == len(KEYS), code
    out = ['msgid ""', 'msgstr ""', '"MIME-Version: 1.0\\n"', '"Content-Type: text/plain; charset=UTF-8\\n"',
           '"Content-Transfer-Encoding: 8bit\\n"', '"Last-Translator: OJSBR\\n"', '"Language-Team: OJSBR\\n"',
           '"Language: %s\\n"' % code, '']
    for key, value in zip(KEYS, values):
        if code not in REVIEWED:
            out.append('#, fuzzy')
        out += ['msgid "%s%s"' % (PREFIX, key), 'msgstr "%s"' % esc(value), '']
    os.makedirs(os.path.join(ROOT, 'locale', code), exist_ok=True)
    open(os.path.join(ROOT, 'locale', code, 'locale.po'), 'w', encoding='utf-8').write('\n'.join(out))
print(len(data), 'locales')
