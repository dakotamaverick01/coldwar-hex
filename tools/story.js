/* ============================================================
   THE STORY AT HOF: a short scene before each campaign battle and one at the end (the owner, 23 Dec 2026: "Build it as shown").
   Key = battle id in BATTLES (tools/campaign_rules.js), "end" after the last one. Most battles are reached only after a win or only
   after a loss, so their lines can say what happened. Where both roads meet (g, end) `win` / `lose` hold the lines for each.
   One line: [picture in neon/portraits, words, how it is spoken]. At most 110 characters. All people are invented.
   Recordings: assets/snd/story/<id>_<part><number>.mp3, made by tools/voice/make_story.py from this file.
   A scene shows once (C.seen in the saved campaign); the briefing has a button to play it again.
   ============================================================ */
const STORY = {
  a: { lines: [['wendt_firm', 'I was ordered to fire on Plauen, Captain. My daughter was standing in that crowd.'],
      ['whitlow_calm', 'You brought nine thousand people to my bridge, Colonel. Nobody asked me either.'],
      ['whitlow_hard', 'It is 07:40. Moscow has stopped talking. Load up.']] },
  b: { lines: [['sorokin_sure', 'American commander at the bridge. My name is Sorokin. You fought well this morning.'],
      ['sorokin_sure', 'But you are guarding a door, Captain. I have already walked around the house.'],
      ['whitlow_calm', 'He is on our frequency. Find out how. And get me somebody at the airfield.']] },
  h: { lines: [['sorokin_sure', 'American commander at the bridge. My name is Sorokin. You held longer than I expected.'],
      ['sorokin_sure', 'Some of your men are on my side of the river. Give me Colonel Wendt, and they go home.'],
      ['whitlow_hard', 'Nobody gets traded. Tell our people up north we are coming out, all of us.']] },
  i: { lines: [['katrin_work', 'We have sixty beds left to move, and the road north of Hof is full of Soviet tanks.'],
      ['whitlow_tired', 'How long do you need?'],
      ['katrin_work', 'Longer than you have. Please go anyway.']] },
  c: { lines: [['wendt_firm', 'He will use the airfield. It is flat, it is fast, and it is what I would do.'],
      ['whitlow_tired', 'What is behind it?'],
      ['wendt_firm', 'The camps, Captain. Everyone who crossed your bridge.']] },
  d: { lines: [['wendt_grief', 'I offered them my life for a ceasefire. They did not even answer.'],
      ['sorokin_doubt', 'I passed your colonel’s offer on to Moscow, Captain. I was told to attack.'],
      ['whitlow_hard', 'Then this was never about him.']] },
  e: { lines: [['katrin_work', 'The last three trains leave at noon. I am on the third.'],
      ['whitlow_calm', 'Then the line stays open until the third one is through.'],
      ['wendt_firm', 'My tanks are old, Captain, but they are here. Tell us where to stand.']] },
  f: { lines: [['katrin_afraid', 'The train has stopped. There are soldiers on the platform, and they are not yours.'],
      ['whitlow_hard', 'Stay with your patients. We are coming up the line.'],
      ['wendt_firm', 'My daughter is on that train. My tanks go in with yours.']] },
  j: { lines: [['whitlow_tired', 'The tower has six hours of Soviet radio on tape. None of it is about Hof.'],
      ['wendt_firm', 'Ships. Airfields. These orders were written in the spring. Long before Plauen.'],
      ['whitlow_hard', 'They only needed an excuse. Hold that hill until the whole world has heard it.']] },
  k: { lines: [['whitlow_tired', 'The crew got out. The tapes did not. Six hours of Soviet radio, and none of it is about Hof.'],
      ['wendt_firm', 'Ships and airfields, they said. Then this was planned long before Plauen.'],
      ['whitlow_hard', 'I want those tapes. Go up and get them.']] },
  l: { lines: [['sorokin_doubt', 'You have heard the tapes, Captain. So have I, now. I was told a different story.'],
      ['whitlow_calm', 'Then turn around, General.'],
      ['sorokin_doubt', 'You know that I cannot. I am sorry about tomorrow.']] },
  m: { lines: [['katrin_afraid', 'We are moving the camp again. The third time this week. Some of them will not survive a fourth.'],
      ['sorokin_doubt', 'You have heard the tapes, Captain. So have I, now. I was told a different story.'],
      ['whitlow_hard', 'He can tell it to somebody else. We go in at 08:30.']] },
  g: { win: [['whitlow_calm', 'They are pulling back. First time all week I have seen the backs of their tanks.']],
    lose: [['whitlow_tired', 'We are out of road and nearly out of tanks. They think we are finished.']],
    lines: [['wendt_firm', 'There are four hundred people in the cellars at Mödlareuth. I know where the wall is weak.'],
      ['whitlow_hard', 'For forty years nobody drove a tank through that wall. Friday is a good day to start.']] },
  end: {
    win: [['katrin_work', 'They are walking through the gap you made. Some of them are carrying their front doors.'],
      ['wendt_grief', 'Plauen is twenty kilometers further. I left people there.'],
      ['whitlow_tired', 'We have orders to stop here, Colonel. There are landings on the coast. It is not over.']],
    lose: [['wendt_grief', 'I can see the roofs of Mödlareuth from here. I cannot reach it.'],
      ['sorokin_doubt', 'Bury your dead, Captain. I will do the same. Nobody will shoot before morning.'],
      ['whitlow_tired', 'There are landings on the coast now. This is only the beginning.']] },
};
const STORY_WHO = { sorokin: ['Sorokin', 'Soviet general, on your radio'], whitlow: ['Whitlow', 'Captain, US cavalry'], wendt: ['Wendt', 'Colonel, East German army'], katrin: ['Katrin Wendt', 'Nurse, Hof hospital'] };
const storyLines = (id, won) => { const s = STORY[id], part = (k) => (s[k] || []).map((l, i) => ({ pic: l[0], text: l[1], snd: `${id}_${k}${i + 1}` })); return s ? part(won ? 'win' : 'lose').concat(part('lines')) : []; };
const storyCss = document.createElement('style');
storyCss.textContent = `
#gStory { position:fixed; inset:0; z-index:80; background:#171b14 url(./assets/briefing/table.webp) 50%/cover; color:#1d1a17; font:17px/1.42 var(--type); -webkit-tap-highlight-color:transparent; touch-action:manipulation; overflow:hidden; } #gStory * { box-sizing:border-box; min-width:0; }
#gStory .in { position:absolute; inset:0; display:grid; grid-template:auto minmax(0,1fr) auto/minmax(0,1fr); max-width:560px; margin:auto; padding:calc(env(safe-area-inset-top,0px) + 8px) 12px calc(env(safe-area-inset-bottom,0px) + 12px); }
#gStory button { font:inherit; color:inherit; background:none; border:0; padding:0; text-align:left; cursor:pointer; } #gStory .top { display:flex; justify-content:space-between; align-items:center; color:#efe9d9; padding:0 4px 6px; font-weight:700; } #gStory .top button { min-height:44px; padding:0 6px; text-decoration:underline; text-underline-offset:3px; }
#gStory .ph { position:relative; margin:4px 10px -26px; padding:9px 9px 34px; background:#f4f1e7; box-shadow:0 4px 14px #000b; transform:rotate(var(--r)); animation:stIn .3s ease-out; } #gStory .ph i { display:block; height:100%; background:50% 0/cover; } #gStory .ph:before { content:""; position:absolute; z-index:2; top:-13px; left:34px; width:16px; height:52px; border:2.5px solid #8b8f92; border-radius:9px; box-shadow:inset 0 0 0 1px #5d6163,1px 1px 2px #0006; transform:rotate(4deg); }
@keyframes stIn { from { opacity:0; transform:rotate(0) translateY(-8px); } }
#gStory .say { position:relative; z-index:3; width:100%; min-height:236px; padding:17px 18px 14px !important; background:url(./assets/briefing/paper.webp); box-shadow:0 -2px 12px #0009; display:flex; flex-direction:column; } #gStory .n { font:800 32px/1 var(--print); } #gStory .dim { font-size:14px; border-bottom:2px solid; padding-bottom:6px; } #gStory .w { font-size:19px; line-height:1.4; margin:12px 0 10px; }
#gStory .row { display:flex; align-items:center; } #gStory .ft { margin-top:auto; display:flex; justify-content:space-between; align-items:center; font-weight:700; } #gStory .ft b { color:#a5180f; } #gStory .d { display:flex; gap:7px; } #gStory .d i { width:10px; height:10px; border:1.5px solid #1d1a17; border-radius:50%; } #gStory .d .x { background:#1d1a17; }
#gStory .sig { display:none; gap:3px; align-items:flex-end; height:18px; margin-left:12px; } #gStory .on .sig { display:flex; } #gStory .sig i { width:4px; height:5px; background:#a5180f; animation:stSig .5s ease-in-out infinite alternate; } #gStory .sig i:nth-child(2) { animation-delay:-.2s; } #gStory .sig i:nth-child(3) { animation-delay:-.37s; } #gStory .sig i:nth-child(4) { animation-delay:-.1s; } @keyframes stSig { to { height:18px; } }
@media (min-width:820px) { #gStory .in { max-width:1080px; grid-template:auto minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr); padding:3vh 24px 5vh; align-items:center; } #gStory .top { grid-column:1/3; } #gStory .ph { margin:0 -14px 0 0; height:min(78vh,640px); } #gStory .say { min-height:min(52vh,400px); padding:26px 28px 20px !important; } #gStory .w { font-size:24px; } #gStory .n { font-size:42px; } #gStory .dim { font-size:16px; } }
@media (prefers-reduced-motion:reduce) { #gStory * { animation:none !important; } }`;
document.head.appendChild(storyCss);
let storySnd = null;                          // one player for all lines: iPhones only let a player that a tap started go on
function storyScene(id, won, when, then) {    // shows the scene, then calls `then`. Call it from a tap, or the first line stays silent
  const L = storyLines(id, won); if (!L.length) { then(); return; }
  const el = mk('div', 'gStory', ''); let n = 0, on = true; try { on = localStorage.getItem('af-snd') !== '0'; } catch (e) {}
  const snd = storySnd || (storySnd = new Audio()); for (const l of L) new Image().src = `./neon/portraits/${l.pic}.webp`;
  const end = () => { snd.pause(); snd.onended = snd.onerror = null; el.remove(); then(); };
  const show = () => {
    const l = L[n], who = STORY_WHO[l.pic.split('_')[0]];
    el.innerHTML = `<div class="in"><div class="top"><span>${when}</span><button data-skip>Skip</button></div><div class="ph" style="--r:${[-1.3, 1, -0.6][n % 3]}deg"><i style="background-image:url(./neon/portraits/${l.pic}.webp)"></i></div><button class="say ${on ? 'on' : ''}"><span class="row"><b class="n">${who[0]}</b><span class="sig"><i></i><i></i><i></i><i></i></span></span><span class="dim">${who[1]}</span><span class="w">${l.text}</span><span class="ft"><span class="d">${L.map((_, i) => `<i class="${i === n ? 'x' : ''}"></i>`).join('')}</span><b>${n < L.length - 1 ? 'Next' : id.endsWith('end') ? 'Close' : 'Briefing'} ▸</b></span></button></div>`;
    if (STORY[id].mute) { el.querySelector('.say').classList.remove('on'); return; }
    const quiet = () => { const s = el.querySelector('.say'); if (s) s.classList.remove('on'); }; snd.pause(); if (!on) return;
    const at = n; snd.onended = snd.onerror = quiet; snd.src = `./assets/snd/story/${l.snd}.mp3`; snd.play().catch(() => { if (n === at) quiet(); });
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.skip !== undefined || ++n >= L.length) end(); else show(); });
  show();
}
