#!/usr/bin/env python3
"""Εξάγει το index.html (Twine/SugarCube) σε αρχεία πηγής στο src/ και δημιουργεί το template/shell.html."""
import re, html, json, sys, os
src_html = sys.argv[1]
t = open(src_html, encoding='utf-8').read()
i = t.find('<tw-storydata'); j = t.find('</tw-storydata>') + len('</tw-storydata>')
shell = t[:i] + '{{STORYDATA}}' + t[j:]
open('template/shell.html', 'w', encoding='utf-8', newline='').write(shell)
sd = t[i:j]
head = re.match(r'<tw-storydata([^>]*)>', sd).group(1)
open('src/storydata.attrs', 'w', encoding='utf-8', newline='').write(head.strip())
css = re.search(r'(<style role="stylesheet"[^>]*>)(.*?)</style>', sd, re.S)
js = re.search(r'(<script role="script"[^>]*>)(.*?)</script>', sd, re.S)
open('src/story.css', 'w', encoding='utf-8', newline='').write(css.group(2))
open('src/story.js', 'w', encoding='utf-8', newline='').write(js.group(2))
meta = []
for attrs, body in re.findall(r'<tw-passagedata([^>]*)>(.*?)</tw-passagedata>', sd, re.S):
    a = dict(re.findall(r'(\S+?)="([^"]*)"', attrs))
    name = html.unescape(a['name'])
    open(f'src/passages/{name}.tw', 'w', encoding='utf-8', newline='').write(html.unescape(body))
    meta.append({'name': name, 'pid': a['pid'], 'tags': a.get('tags', ''), 'position': a['position'], 'size': a['size']})
json.dump(meta, open('src/passages.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('passages', len(meta))
