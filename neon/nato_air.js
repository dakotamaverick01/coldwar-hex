/* ============================================================
   Neon Air Job 4: MIL-STD-2525 / APP-6 Air & Air-Defence Icons
   (Autumn Forge, Hof Gap 1985)

   Contract:
     export function airIcon(type) -> SVG fragment string

   Drawing coordinates & line weights match neon/nato.js:
     viewBox 0 0 68 52 (rendered at 34 x 26 px, center (34, 23.5))
     ink = '#121614', stroke-width = 2.2 .. 2.4

   Supported unit types:
     Attack helicopter: 'AH1', 'MI24' (bow-tie rotor symbol)
     Air defence (SP):  'M163', 'ZSU' (also accepts 'ZSU23') (dome + tracked oval)
     Fixed-wing strike: 'A10', 'SU25' (fixed-wing propeller loop)
   ============================================================ */

const INK = '#121614';

export function airIcon(type) {
  const key = String(type || '').toUpperCase();

  // Attack helicopter: filled APP-6 rotary-wing bow-tie centered at (34, 23.5)
  if (key === 'AH1' || key === 'MI24') {
    const isUS = key === 'AH1';
    const xL = isUS ? 21 : 23.5;
    const xR = isUS ? 47 : 44.5;
    const yT = isUS ? 17.5 : 18.8;
    const yB = isUS ? 29.5 : 28.2;
    return (
      `<polygon points="${xL},${yT} 34,23.5 ${xL},${yB}" fill="${INK}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="miter"/>` +
      `<polygon points="${xR},${yT} 34,23.5 ${xR},${yB}" fill="${INK}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="miter"/>`
    );
  }

  // Self-propelled air defence: APP-6 dome arch + tracked armour oval
  if (key === 'M163' || key === 'ZSU' || key === 'ZSU23') {
    if (key === 'M163') {
      // Friendly rectangle frame: x=13..55, y=11..36
      return (
        `<path d="M 16,35.5 A 18,16.5 0 0 1 52,35.5" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<rect x="23" y="21.5" width="22" height="10" rx="5" fill="none" stroke="${INK}" stroke-width="2.2"/>`
      );
    }
    // Hostile diamond frame: top(34,8.5), right(55.5,23.5), bottom(34,38.5), left(12.5,23.5)
    return (
      `<path d="M 24,30.5 A 10,12 0 0 1 44,30.5" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<rect x="25.5" y="21.5" width="17" height="7.6" rx="3.8" fill="none" stroke="${INK}" stroke-width="2.0"/>`
    );
  }

  // Fixed-wing strike: APP-6 horizontal fixed-wing propeller / figure-8 loop
  if (key === 'A10' || key === 'SU25') {
    const isUS = key === 'A10';
    if (isUS) {
      return (
        `<path d="M 34,23.5 C 27,16.8 20.5,18.6 20.5,23.5 C 20.5,28.4 27,30.2 34,23.5 C 41,16.8 47.5,18.6 47.5,23.5 C 47.5,28.4 41,30.2 34,23.5 Z" ` +
        `fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
      );
    }
    return (
      `<path d="M 34,23.5 C 28.5,17.8 23,19.4 23,23.5 C 23,27.6 28.5,29.2 34,23.5 C 39.5,17.8 45,19.4 45,23.5 C 45,27.6 39.5,29.2 34,23.5 Z" ` +
      `fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
    );
  }

  return '';
}
