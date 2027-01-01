/* ============================================================
   THREE SOVIET BATTLES ON SCREEN (1 Jan 2027): the Now line, the morning paper and what you did, for missions 32, 33 and 34.
   Same shape as NOW, NEWS and DID in tools/happen_show.js. The events are in tools/events.js.
   ============================================================ */
Object.assign(NOW, {
  32: () => {
    const T = G.turn, f = G.flags;
    if (T < 4) return { at: [7, -1], t: goLine(`Get tanks over St. Michael’s bridge before turn 4.`) };
    return firstLost(['Town hall', 'St. Mary’s Church', 'Main station', 'Lower bridge'], (o) => goLine(`Get infantry ${{ 'Town hall': 'into the town hall', 'St. Mary’s Church': 'to St. Mary’s Church', 'Main station': 'into the main station', 'Lower bridge': 'onto the lower bridge' }[o]}.`)) || { t: shotLine('Hold what you have.') };
  },
  33: () => {
    const t = openTask('tapes'); if (G.truce >= G.turn) return { t: 'Nobody fires this turn. Move, then tap End turn.' };
    if (t) return { at: spotFor('Listening tower'), t: goLine(`Reach the tower by turn ${t.by}. The tapes are there.`) };
    return firstLost(['Listening tower', 'Ski lift', 'Forest road'], (o) => goLine(`Get infantry ${o === 'Forest road' ? 'onto' : 'to'} the ${o.toLowerCase()}.`)) || { t: shotLine('Hold the hill.') };
  },
  34: () => {
    if (G.truce >= G.turn) return { t: 'Nobody fires. Move your platoons, then tap End turn.' }; if (G.turn === 1) return { t: 'Let them come. Tap End turn.' };
    const o = ['Münchberg', 'Autobahn exit', 'Road home', 'Schlegel'].find((n) => ownerOf(n) && ownerOf(n) !== 'US'); return o ? holdLine(o, /exit/.test(o) ? 'the autobahn exit' : /home/.test(o) ? 'the road home' : o) : { t: shotLine(G.turn < 7 ? 'Hold all three places.' : 'Hold the town, the exit and the road home.') };
  },
});
Object.assign(NEWS, {
  32: (s) => { const f = G.flags, out = G.people.out; return [s.grade > 1 && !s.draw ? 'Hof has fallen' : s.grade > 0 && !s.draw ? 'Half of Hof is lost' : 'Hof holds', `${out ? 'Four hundred people left on the last train. Soviet guns let it pass.' : f.shut ? 'Soviet guns cut the railway. Four hundred people are still under the station.' : ''} The town hall burned down in the fighting.`]; },
  33: (s) => { const f = G.flags, t = G.tasks.some((x) => x.id === 'tapes' && x.state === 'done'); return [ownerOf('Listening tower') === 'US' ? 'The tower on the Kornberg is silent' : 'The tower still listens', `${t ? 'Six hours of Soviet orders never reached the newspapers.' : 'The crew burned the tapes before the Soviets came in.'} ${f.mercy ? 'Four wounded Americans were sent down the hill with their lights on.' : ''}`]; },
  34: (s) => { const f = G.flags; return [s.grade > 0 && !s.draw ? 'Americans stopped at Münchberg' : 'Münchberg is free', `${f.home ? 'An East German tank company drove home to Plauen. Nobody fired on it.' : f.gaveup ? 'An East German tank company hung out white sheets and stopped fighting.' : f.stay ? 'An East German tank company fought to its last tank.' : ''}`]; },
});
Object.assign(DID, {
  32: () => { const f = G.flags, a = unitOf('Akhmetov'); return [picked('pontoon', 'You built the floating bridge beside the town hall.', 'You built the floating bridge at St. Mary’s.'), G.people.out ? 'You let the train through. 400 people got out.' : f.shut ? 'You shelled the track. Nobody got out.' : '', a ? a.alive ? 'Lieutenant Akhmetov is alive.' : 'Lieutenant Akhmetov was killed.' : ''].filter(Boolean); },
  33: () => { const b = unitOf('Beketov'); return [picked('radio', 'You fooled them with a false order.', 'You kept your radios silent.'), G.tasks.some((x) => x.id === 'tapes' && x.state === 'done') ? 'You got the tapes.' : 'They burned the tapes.', picked('keller', 'You let the wounded go.', 'You questioned Sergeant Keller first.'), b ? b.alive ? 'Lieutenant Beketov is alive.' : 'Lieutenant Beketov was killed.' : ''].filter(Boolean); },
  34: () => { const f = G.flags; return [picked('fuel', 'You gave the fuel to the T-80s.', 'You gave the fuel to the aircraft.'), f.home ? 'You sent Captain Brandt’s men home.' : f.gaveup ? 'You kept Captain Brandt’s men. They gave up on turn 8.' : f.stay ? 'You kept Captain Brandt’s men to the end.' : ''].filter(Boolean); },
});
