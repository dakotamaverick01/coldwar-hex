"""Visitor counter (GoatCounter: no cookies, no personal data). tools/assemble_bridge_page.py runs it last, on both built pages.
Dashboard: https://whiskey7.goatcounter.com, shared with Whiskey 7. This game is "autumn-forge" (the menu) and "autumn-forge/battle-<mission id>".
Only the live address counts: not test copies, local runs or computer plays (?auto, ?pr). ?count=off stops counting on that device, ?count=on starts it again."""
import json, re

def add():
    text = open('tools/game_rules.js').read() + open('neon/missions.js').read()
    names = {int(i): t for i, t in re.findall(r"\bid: (\d+),(?:(?!\bid: \d).)*?\btitle: '((?:[^'\\]|\\.)*)'", text, flags=re.S)}
    assert len(names) >= 34, f'visit counter: only {len(names)} battle names found'
    tag = """<script>/* visitor counter: tools/visit_count.py */
(() => { try {
  if (location.hostname !== 'dakotamaverick01.github.io') return;
  const q = new URL(document.URL).searchParams, c = q.get('count'), m = +q.get('m');
  if (c === 'off') { localStorage.setItem('skipgc', 't'); alert('Your visits are not counted on this device.'); }
  if (c === 'on') { localStorage.removeItem('skipgc'); alert('Your visits are counted on this device.'); }
  if (q.has('auto') || q.has('pr') || localStorage.getItem('skipgc') === 't') return;
  const battle = location.pathname.endsWith('/mission-bridge.html'), name = NAMES[m];
  if (battle && !name) return;
  window.goatcounter = { path: 'autumn-forge' + (battle ? '/battle-' + m : ''), title: 'Autumn Forge' + (battle ? ': ' + name : ''), no_events: true };
  const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = 'https://whiskey7.goatcounter.com/count'; document.head.append(s);
} catch (e) {} })();
</script>
""".replace('NAMES', json.dumps(names, ensure_ascii=False, separators=(',', ':')))
    for page in ('index.html', 'mission-bridge.html'):
        s = open(page).read(); i = s.rindex('</body>')
        open(page, 'w').write(s[:i] + tag + s[i:])
