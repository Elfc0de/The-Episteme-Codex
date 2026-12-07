#!/usr/bin/env python3
"""Χτίζει το index.html από το src/ και το template/shell.html (χωρίς εξωτερικά εργαλεία)."""
import json, html, sys, os
root = os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(os.path.join(root, p), encoding='utf-8', newline='').read().replace('\r\n', '\n')  # ανθεκτικό σε Windows checkout (CRLF)
def esc(s): return html.escape(s, quote=True).replace('&#x27;', '&#39;')
meta = json.loads(rd('src/passages.json'))
parts = ['<tw-storydata ' + rd('src/storydata.attrs') + '>',
         '<style role="stylesheet" id="twine-user-stylesheet" type="text/twine-css">' + rd('src/story.css') + '</style>',
         '<script role="script" id="twine-user-script" type="text/twine-javascript">' + '\n'.join(rd('src/js/' + f) for f in sorted(os.listdir(os.path.join(root, 'src', 'js'))) if f.endswith('.js')) + '</script>']
for m in meta:
    text = rd(f"src/passages/{m['name']}.tw")
    parts.append(f'<tw-passagedata pid="{m["pid"]}" name="{esc(m["name"])}" tags="{esc(m["tags"])}" position="{m["position"]}" size="{m["size"]}">{esc(text)}</tw-passagedata>')
parts.append('</tw-storydata>')
out = rd('template/shell.html').replace('{{STORYDATA}}', ''.join(parts))
dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'dist', 'index.html')
dest = os.path.abspath(dest)
os.makedirs(os.path.dirname(dest), exist_ok=True)
open(dest, 'w', encoding='utf-8', newline='').write(out)
print('built', dest, len(out), 'bytes,', len(meta), 'passages')
