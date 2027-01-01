"""Builds the menu page index.html (no 3D). tools/assemble_bridge_page.py runs it last; the shared parts are also used there."""
import json, re

def scoped(css, layer=':is(#gMenu,#gCamp) '):      # puts the two menu layers in front of every selector of tools/menu.css (tools/briefing/soviet.css: only #gMenu with class su)
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    def rule(m):
        sel = m.group(1).strip()
        if sel.startswith((':root', '@', '#gMenu', 'from', 'to{')) or sel == 'to': return m.group(0)
        return ','.join(layer + s.strip() for s in sel.split(',')) + '{'
    return re.sub(r'([^{}]+)\{', rule, css)

read = lambda p: open(p).read()
def menu_part():      # goes into both pages
    after = {int(a): [b, c] for a, b, c in re.findall(r"\n    (\d+): \{ day:.*?\bwin: '([^']*)', lose: '([^']*)'", read('tools/briefing/briefs.js'), flags=re.S)}      # one line for a win, one for a loss
    return 'const AFTERWORDS = ' + json.dumps(after, ensure_ascii=False) + ';\nconst MENU_CSS = ' + json.dumps(scoped(read('tools/menu.css')) + scoped(read('tools/briefing/soviet.css'), '#gMenu.su ')) + ';\nconst PLACES = ' + json.dumps(json.loads(read('data/places.json')), ensure_ascii=False) + ';\n' + read('tools/briefing/grease.js') + read('tools/briefing/soviet.js') + read('tools/briefing/map_view.js') + read('tools/campaign_core.js') + read('tools/menu_screens.js') + '\n' + read('tools/field_manual.js') + read('tools/music.js')

def titles():         # mission id -> title, for the loading screen
    out = {int(a): b for a, b in re.findall(r"\bid: (\d+),[^\n]*?title: '([^']*)'", read('tools/game_rules.js'))}
    out.update({int(a): b for a, b in re.findall(r"\bid: (\d+),.*?title: '([^']*)'", read('neon/missions.js'), flags=re.S)})
    draft = {int(a) for a in re.findall(r"\bid: (\d+),[^\n]*?draft: true", read('tools/game_rules.js'))}      # on no list yet
    ids = sorted(i for p in json.loads(read('data/places.json')) for i in p['ids'])
    assert ids == sorted(set(out) - draft), f'data/places.json lists missions {ids}, the game has {sorted(out)}'
    return out

def build(neon, hexjs, warm):
    rules = ''.join(read(f'tools/{f}.js') + '\n' for f in ('order_of_battle', 'landing', 'commander', 'tutorial_rules', 'events', 'naval_rules', 'game_rules', 'save_battle', 'campaign_rules', 'war_rules', 'story', 'story_baltic', 'story_norway'))
    parts = neon + hexjs + rules + read('tools/save_page.js') + '\n' + menu_part() + '\nconst BPLACES = ' + json.dumps(json.loads(read('data/briefing.json')), ensure_ascii=False) + ';\n' + ''.join(read(f'tools/{f}.js') + '\n' for f in ('briefing/briefs', 'briefing/brief_screen', 'campaign_screens', 'war_screens')) + '\nconst WARM = ' + json.dumps(warm) + ';\nconst MAP_OF = ' + json.dumps(json.load(open('data/maps/index.json'))) + ';\n'
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>Autumn Forge</title>
<meta name="description" content="Turn-based strategy at the Hof Gap, 1985.">
<meta name="theme-color" content="#171c12">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Autumn Forge">
<link rel="apple-touch-icon" href="./assets/menu/icon-180.png">
<link rel="icon" type="image/png" href="./assets/menu/icon-180.png">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="preload" as="image" href="./assets/briefing/title_p.webp" media="(max-width:819px)">
<link rel="preload" as="image" href="./assets/briefing/title_l.webp" media="(min-width:820px)">
<link rel="preload" as="font" type="font/woff2" href="./assets/fonts/OverpassMono-Bold.woff2" crossorigin>
<style>html,body{{margin:0;height:100%;background:#171c12;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}}</style>
</head>
<body>
<script type="module">
""" + read('tools/home_page.js').replace('//@@PARTS@@', parts) + '</script>\n</body>\n</html>\n'
    open('index.html', 'w').write(html); print('menu page', len(html))

