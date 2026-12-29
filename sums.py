"""Update the hashes in build.mjs and online.mjs after changing files in web/."""
import hashlib
import re

digest = lambda name: hashlib.sha256(open('web/' + name, 'rb').read()).hexdigest()[:16]

text = open('build.mjs').read()
text = re.sub(r'"([\w.]+)": "[0-9a-f]{16}"', lambda m: f'"{m[1]}": "{digest(m[1])}"', text)
open('build.mjs', 'w').write(text)

text = open('online.mjs').read()
for key, name in (('SUM', 'online.js'), ('SUM2', 'ladder.js')):
    text = re.sub(rf"\b{key} = '\w*'", f"{key} = '{digest(name)}'", text)
open('online.mjs', 'w').write(text)
