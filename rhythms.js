/* Rhythm library: see and hear common patterns. Sounds are made in the browser, so there are no audio files.
 *
 * To add a rhythm, add an entry to RHYTHMS:
 *   beats  how many beats one pass lasts; the steps are split evenly between them
 *   bpm    starting tempo, in beats per minute
 *   swing  three steps per beat, counted 1 & 2 & with the & late
 *   flip   the pattern has a 3-side and a 2-side (written 3-2 here); the app offers 2-3 too
 *   rows   [label, sound, pattern]: X loud, x normal, o soft, . rest. Every row has the same length.
 */
(function () {
  'use strict';

  const RHYTHMS = [
    { group: 'Clave', id: 'son-clave', name: 'Son clave', origin: 'Cuba · son, salsa, mambo', beats: 4, bpm: 90, flip: true,
      about: 'The key pattern of salsa. Three strokes on one side, two on the other, and everything else in the band lines up with it.',
      rows: [['Claves', 'clave', 'X..X..X...X.X...']] },
    { group: 'Clave', id: 'rumba-clave', name: 'Rumba clave', origin: 'Cuba · guaguancó, yambú', beats: 4, bpm: 90, flip: true,
      about: 'Son clave with the third stroke pushed one step later. That one late note gives rumba its pull.',
      rows: [['Claves', 'clave', 'X..X...X..X.X...']] },
    { group: 'Clave', id: 'bossa-clave', name: 'Bossa nova clave', origin: 'Brazil · bossa nova', beats: 4, bpm: 72, flip: true,
      about: 'Son clave with the last stroke pushed one step later, so the pattern floats over the bar. Often played as a rim click.',
      rows: [['Rim', 'rim', 'X..X..X...X..X..']] },
    { group: 'Clave', id: 'son-clave-68', name: '6/8 son clave', origin: 'Cuba · Afro-Cuban 6/8', beats: 4, bpm: 100, flip: true,
      about: 'The same five strokes as son clave, felt in three steps per beat instead of four.',
      rows: [['Claves', 'clave', 'X.X.X..X.X..']] },
    { group: 'Clave', id: 'rumba-clave-68', name: '6/8 rumba clave', origin: 'Cuba · columbia, Afro-Cuban 6/8', beats: 4, bpm: 100, flip: true,
      about: 'Rumba clave in three steps per beat. Compare it with the 6/8 bell below: all five strokes sit inside it.',
      rows: [['Claves', 'clave', 'X.X..X.X.X..']] },

    { group: 'Lindy Hop and Balboa', id: 'four-beat', name: 'Four to the bar', origin: 'Kansas City swing · Count Basie', beats: 4, bpm: 160, swing: true, click: false,
      about: 'The engine of swing: bass, guitar and a barely-there kick on every beat, with a little more weight on 2 and 4.',
      rows: [['Guitar', 'strum', 'x..X..x..X..'], ['Bass', 'bass', 'X..X..X..X..'], ['Kick', 'kick', 'o..o..o..o..']] },
    { group: 'Lindy Hop and Balboa', id: 'two-beat', name: 'Two-beat', origin: 'Early swing · Jimmie Lunceford', beats: 4, bpm: 170, swing: true, click: false,
      about: 'The bass plays only on 1 and 3 and the guitar answers on 2 and 4, for a bouncier feel than four to the bar.',
      rows: [['Guitar', 'strum', '...X.....X..'], ['Bass', 'bass', 'X.....X.....']] },
    { group: 'Lindy Hop and Balboa', id: 'swing-hat', name: 'Swing hi-hat', origin: 'Swing era · Jo Jones', beats: 4, bpm: 150, swing: true, click: false,
      about: 'Open on 1 and 3, closed on 2 and 4. This carried the time before the ride cymbal took over.',
      rows: [['Open hat', 'openHat', 'X.....X.....'], ['Closed hat', 'hat', '...X.x...X.x'], ['Bass', 'bass', 'x..x..x..x..']] },
    { group: 'Lindy Hop and Balboa', id: 'swing', name: 'Swing ride', origin: 'Swing and later jazz', beats: 4, bpm: 170, swing: true, click: false,
      about: 'Ding, ding-a-ding. The hi-hat pedal closes on 2 and 4.',
      rows: [['Ride', 'ride', 'x..X.ox..X.o'], ['Hi-hat', 'hat', '...X.....X..']] },
    { group: 'Lindy Hop and Balboa', id: 'charleston', name: 'Charleston rhythm', origin: 'USA · 1920s onwards', beats: 4, bpm: 160, swing: true, click: false,
      about: 'Two hits: on 1, then just before 3. Named after the 1923 song, and still a favourite for horn and piano hits.',
      rows: [['Horns', 'horn', 'X....X......'], ['Bass', 'bass', 'x..x..x..x..']] },
    { group: 'Lindy Hop and Balboa', id: 'three-riff', name: 'Three-over-four riff', origin: 'Big band riffs', beats: 8, bpm: 160, swing: true, click: false,
      about: 'Steady swung notes with every third one accented, so the riff slides across the beat. The opening of In the Mood works this way.',
      rows: [['Horns', 'horn', 'X.oo.Xo.oX.oo.Xo.oX.oo.X'], ['Bass', 'bass', 'x..x..x..x..x..x..x..x..']] },
    { group: 'Lindy Hop and Balboa', id: 'la-pompe', name: 'La pompe', origin: 'France · Django Reinhardt', beats: 4, bpm: 200, swing: true, click: false,
      about: 'The gypsy jazz pump, common at Balboa tempos. A quick upstroke flicks into 1 and 3, then a short, strong chop lands on 2 and 4.',
      rows: [['Guitar', 'strum', 'x..X.ox..X.o'], ['Bass', 'bass', 'X.....X.....']] },
    { group: 'Lindy Hop and Balboa', id: 'shuffle', name: 'Shuffle', origin: 'USA · jump blues, boogie-woogie', beats: 4, bpm: 130, swing: true, click: false,
      about: 'Each beat splits in three and the middle step is skipped, which gives the long-short lope.',
      rows: [['Hi-hat', 'hat', 'X.oX.oX.oX.o'], ['Snare', 'snare', '...X.....X..'], ['Kick', 'kick', 'X.....X.....']] },
    { group: 'Lindy Hop and Balboa', id: 'clap-two-four', name: 'Clapping on 2 and 4', origin: 'Any swing dance floor', beats: 4, bpm: 140, swing: true, click: false,
      about: 'Where a swing crowd claps. Mute the clap and try to keep it going yourself.',
      rows: [['Clap', 'clap', '...X.....X..'], ['Bass', 'bass', 'x..x..x..x..']] },

    { group: 'Bells and timelines', id: 'bembe', name: '6/8 bell (bembé)', origin: 'West Africa and Cuba', beats: 4, bpm: 100,
      about: 'The seven-stroke bell heard across West African and Afro-Cuban music. Count four slow beats against it.',
      rows: [['Bell', 'bell', 'X.X.XX.X.X.X']] },
    { group: 'Bells and timelines', id: 'cascara', name: 'Cáscara', origin: 'Cuba · salsa timbales', beats: 4, bpm: 90, flip: true,
      about: 'Played on the shell of the timbales during verses. The clave row shows how the two fit together; tap a name to mute it.',
      rows: [['Shell', 'shell', 'X.xX.x.XX.X.Xx.x'], ['Clave', 'clave', 'x..x..x...x.x...']] },
    { group: 'Bells and timelines', id: 'shiko', name: 'Shiko', origin: 'West Africa', beats: 4, bpm: 90,
      about: 'A steady five-stroke bell pattern that stays close to the beat, so it is a good first one to clap.',
      rows: [['Bell', 'bell', 'X...X.X...X.X...']] },
    { group: 'Bells and timelines', id: 'soukous', name: 'Soukous', origin: 'Central Africa · Congo', beats: 4, bpm: 100,
      about: 'Starts like son clave, then lands two quick strokes side by side.',
      rows: [['Bell', 'bell', 'X..X..X...XX....']] },
    { group: 'Bells and timelines', id: 'gahu', name: 'Gahu', origin: 'Ghana · Ewe drumming', beats: 4, bpm: 96,
      about: 'Like son clave with a much later last stroke, which seems to tumble back into the start.',
      rows: [['Bell', 'bell', 'X..X..X...X...X.']] },

    { group: 'Building blocks', id: 'tresillo', name: 'Tresillo', origin: 'Caribbean, New Orleans, pop', beats: 2, bpm: 90,
      about: 'Long, long, short: 3 + 3 + 2. It is the 3-side of son clave and sits under a huge amount of pop.',
      rows: [['Claves', 'clave', 'X..X..X.']] },
    { group: 'Building blocks', id: 'cinquillo', name: 'Cinquillo', origin: 'Cuba · danzón', beats: 2, bpm: 72,
      about: 'Tresillo with two extra strokes filled in.',
      rows: [['Claves', 'clave', 'X.XX.XX.']] },
    { group: 'Building blocks', id: 'habanera', name: 'Habanera', origin: 'Cuba · also early tango', beats: 2, bpm: 72,
      about: 'Tresillo plus a stroke on the second beat, which grounds it.',
      rows: [['Drum', 'conga', 'X..xX.x.']] },
    { group: 'Building blocks', id: 'three-two', name: '3 against 2', origin: 'Polyrhythm', beats: 2, bpm: 72, click: false,
      about: 'Three even strokes in the time of two. Mute one row, clap it yourself, then swap.',
      rows: [['Three', 'clave', 'X.X.X.'], ['Two', 'conga', 'X..X..']] },
    { group: 'Building blocks', id: 'four-three', name: '4 against 3', origin: 'Polyrhythm', beats: 3, bpm: 72, click: false,
      about: 'Four even strokes in the time of three. The two rows only meet on the first step.',
      rows: [['Four', 'clave', 'X..X..X..X..'], ['Three', 'conga', 'X...X...X...']] },

    { group: 'Grooves', id: 'tumbao', name: 'Conga tumbao', origin: 'Cuba · salsa', beats: 4, bpm: 170, click: false,
      about: 'The basic conga part in salsa. Listen for the slap on 2 and the two open tones on 4 and.',
      rows: [['Open', 'conga', '......XX'], ['Slap', 'slap', '..X.....'], ['Touch', 'touch', 'oo.ooo..']] },
    { group: 'Grooves', id: 'bossa-groove', name: 'Bossa nova', origin: 'Brazil', beats: 4, bpm: 68, click: false,
      about: 'The clave on the rim over a soft, steady kick drum that echoes the surdo.',
      rows: [['Rim', 'rim', 'X..X..X...X..X..'], ['Hi-hat', 'hat', 'x.o.x.o.x.o.x.o.'], ['Kick', 'kick', 'x..oX..ox..oX..o']] },
    { group: 'Grooves', id: 'samba', name: 'Samba pulse', origin: 'Brazil', beats: 4, bpm: 100, click: false,
      about: 'The bones of a samba: the low surdo lands on beats 2 and 4 while the shaker runs in sixteenths.',
      rows: [['Shaker', 'shaker', 'XooxXooxXooxXoox'], ['High surdo', 'surdoHigh', 'x.......x.......'], ['Low surdo', 'surdoLow', '....X.......X...']] },
    { group: 'Grooves', id: 'dembow', name: 'Dembow', origin: 'Jamaica, Panama, Puerto Rico · reggaeton', beats: 4, bpm: 94, click: false,
      about: 'The reggaeton beat: a tresillo on the snare, minus its first stroke, over a kick on every beat.',
      rows: [['Snare', 'snare', '...X..X....X..X.'], ['Kick', 'kick', 'X...X...X...X...']] },
    { group: 'Grooves', id: 'one-drop', name: 'One drop', origin: 'Jamaica · reggae', beats: 4, bpm: 76, click: false,
      about: 'The first beat is left empty. Kick and rim land together on beat 3.',
      rows: [['Hi-hat', 'hat', 'x.o.X.o.x.o.X.o.'], ['Rim', 'rim', '........X.......'], ['Kick', 'kick', '........X.......']] },
    { group: 'Grooves', id: 'backbeat', name: 'Rock backbeat', origin: 'USA · rock, pop, soul', beats: 4, bpm: 100, click: false,
      about: 'Snare on 2 and 4. Most rock and pop drumming starts here.',
      rows: [['Hi-hat', 'hat', 'X.o.X.o.X.o.X.o.'], ['Snare', 'snare', '....X.......X...'], ['Kick', 'kick', 'X.......X.x.....']] },
    { group: 'Grooves', id: 'four-floor', name: 'Four on the floor', origin: 'Disco, house', beats: 4, bpm: 122, click: false,
      about: 'A kick on every beat, with the open hi-hat in the gaps between them.',
      rows: [['Open hat', 'openHat', '..X...X...X...X.'], ['Clap', 'clap', '....X.......X...'], ['Kick', 'kick', 'X...X...X...X...']] },
  ];

  const LEVEL = { X: 1, x: 0.7, o: 0.35 };
  const COUNTS = { 2: ['', '&'], 3: ['', '&', 'a'], 4: ['', 'e', '&', 'a'] };
  const MIN_BPM = 40;
  const MAX_BPM = 300;

  const $ = (id) => document.getElementById(id);
  const songView = $('song-view');
  const rhythmView = $('rhythm-view');
  const listEl = $('rhythm-list');
  const gridEl = $('rhythm-grid');
  const playBtn = $('rhythm-play');
  const tempoSlider = $('rhythm-tempo');
  const tempoValue = $('rhythm-tempo-value');
  const clickBox = $('rhythm-click');
  const flipEl = $('rhythm-flip');

  let current = RHYTHMS[0];
  let twoThree = false;
  let bpm = current.bpm;
  let clickChoice = null; // null: use the rhythm's own default
  const muted = new Set();

  const stepsIn = (r) => r.rows[0][2].length;
  const clickOn = () => (clickChoice === null ? current.click !== false : clickChoice);

  // A 2-3 pattern is the 3-2 one started from its second half.
  function patternOf(r, row) {
    const p = row[2];
    const half = p.length / 2;
    return r.flip && twoThree ? p.slice(half) + p.slice(0, half) : p;
  }

  // ---------- Sounds ----------
  let ctx = null;
  let master = null;
  let noise = null;

  function ensureAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const limiter = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function envelope(t, level, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.002 + decay);
    g.connect(bus);
    return g;
  }

  // Everything scheduled goes through `bus`, so Stop can silence notes already queued.
  let bus = null;

  function tone(t, level, decay, from, to = from, type = 'sine') {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + Math.min(decay, 0.09));
    osc.connect(envelope(t, level, decay));
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  function hiss(t, level, decay, filter, freq, q = 0.8) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(envelope(t, level, decay));
    src.start(t, Math.random() * 0.4);
    src.stop(t + decay + 0.02);
  }

  const SOUNDS = {
    clave: (t, v) => { tone(t, 0.6 * v, 0.07, 2450); tone(t, 0.15 * v, 0.03, 4900); },
    rim: (t, v) => { tone(t, 0.45 * v, 0.035, 1700, 1700, 'triangle'); hiss(t, 0.4 * v, 0.02, 'bandpass', 2600, 1.5); },
    bell: (t, v) => { tone(t, 0.14 * v, 0.22, 587, 587, 'square'); tone(t, 0.12 * v, 0.16, 845, 845, 'square'); },
    shell: (t, v) => { tone(t, 0.3 * v, 0.04, 1150, 1150, 'triangle'); hiss(t, 0.5 * v, 0.035, 'bandpass', 3800, 2); },
    kick: (t, v) => { tone(t, 1 * v, 0.24, 150, 50); tone(t, 0.12 * v, 0.02, 1100); },
    snare: (t, v) => { tone(t, 0.35 * v, 0.09, 230, 170, 'triangle'); hiss(t, 0.55 * v, 0.15, 'highpass', 1600); },
    clap: (t, v) => { for (const d of [0, 0.011, 0.022]) hiss(t + d, 0.5 * v, d === 0.022 ? 0.13 : 0.012, 'bandpass', 1500, 1.2); },
    hat: (t, v) => hiss(t, 0.32 * v, 0.045, 'highpass', 7500),
    openHat: (t, v) => hiss(t, 0.3 * v, 0.2, 'highpass', 7000),
    ride: (t, v) => { hiss(t, 0.18 * v, 0.3, 'highpass', 6500); tone(t, 0.06 * v, 0.35, 3150, 3150, 'triangle'); },
    shaker: (t, v) => hiss(t, 0.3 * v, 0.06, 'bandpass', 6200, 1),
    surdoLow: (t, v) => tone(t, 1 * v, 0.42, 92, 66),
    surdoHigh: (t, v) => tone(t, 0.7 * v, 0.28, 135, 104),
    conga: (t, v) => { tone(t, 0.75 * v, 0.24, 245, 212); hiss(t, 0.12 * v, 0.015, 'bandpass', 1800); },
    slap: (t, v) => { tone(t, 0.3 * v, 0.05, 420, 330); hiss(t, 0.6 * v, 0.05, 'bandpass', 2300, 1.4); },
    touch: (t, v) => { tone(t, 0.6 * v, 0.05, 180, 150); hiss(t, 0.3 * v, 0.02, 'bandpass', 900); },
    bass: (t, v) => { tone(t, 0.75 * v, 0.26, 98); tone(t, 0.16 * v, 0.12, 196, 196, 'triangle'); },
    strum: (t, v) => { [196, 247, 330, 440].forEach((f, i) => tone(t + i * 0.004, 0.13 * v, 0.09, f, f, 'triangle')); hiss(t, 0.16 * v, 0.03, 'bandpass', 3000); },
    horn: (t, v) => [294, 370, 440].forEach((f) => tone(t, 0.13 * v, 0.16, f, f, 'sawtooth')),
    click: (t, v) => tone(t, 0.16 * v, 0.03, 880, 880, 'triangle'),
  };

  // ---------- Playback ----------
  // Notes are queued slightly ahead on the audio clock, so the timing doesn't depend on the page.
  let timer = null;
  let nextStep = 0;
  let nextTime = 0;
  let queued = []; // steps waiting to light up: { step, time }
  let starting = 0;

  function schedule() {
    // Browsers slow timers down to about one a second in a hidden tab.
    const ahead = document.hidden ? 1.6 : 0.12;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.03;
    const steps = stepsIn(current);
    const perBeat = steps / current.beats;
    while (nextTime < ctx.currentTime + ahead) {
      for (const row of current.rows) {
        const level = LEVEL[patternOf(current, row)[nextStep]];
        if (level && !muted.has(row[0])) SOUNDS[row[1]](nextTime, level);
      }
      if (clickOn() && nextStep % perBeat === 0) SOUNDS.click(nextTime, nextStep === 0 ? 1.5 : 1);
      queued.push({ step: nextStep, time: nextTime });
      nextTime += 60 / bpm / perBeat;
      nextStep = (nextStep + 1) % steps;
    }
  }

  function silence() {
    clearInterval(timer);
    timer = null;
    queued = [];
    if (bus) {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
      const old = bus;
      setTimeout(() => old.disconnect(), 100);
      bus = null;
    }
    lightStep(-1);
  }

  async function play() {
    const attempt = ++starting;
    // On iPhones this lets the sound through when the ring switch is on silent.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ensureAudio();
    window.PocketSong.pause();
    if (ctx.state !== 'running') await ctx.resume();
    if (attempt !== starting) return; // stopped or restarted while waiting
    silence();
    bus = ctx.createGain();
    bus.connect(master);
    nextStep = 0;
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 25);
    schedule();
    requestAnimationFrame(followPlayback);
    syncPlayState();
  }

  function stop() {
    starting++;
    silence();
    syncPlayState();
  }

  const isPlaying = () => timer !== null;
  const toggle = () => (isPlaying() ? stop() : play());

  let following = false;
  function followPlayback(now) {
    if (following === now) return;
    following = now;
    if (!isPlaying()) return;
    const heard = ctx.currentTime - (ctx.outputLatency || 0);
    let due = null;
    while (queued.length && queued[0].time <= heard) due = queued.shift();
    if (due) lightStep(due.step);
    requestAnimationFrame(followPlayback);
  }

  // ---------- Drawing ----------
  let litCells = [];
  function lightStep(step) {
    litCells.forEach((c) => c.classList.remove('now'));
    litCells = step < 0 ? [] : Array.from(rhythmView.querySelectorAll(
      `#rhythm-grid [data-step="${step}"], #mini-steps [data-step="${step}"], .rhythm-item.active [data-step="${step}"]`));
    litCells.forEach((c) => c.classList.add('now'));
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function cells(r, pattern) {
    const perBeat = pattern.length / r.beats;
    const wrap = el('div', 'steps');
    wrap.style.setProperty('--steps', pattern.length);
    [...pattern].forEach((mark, i) => {
      const cell = el('span', 'step');
      if (mark !== '.') cell.classList.add('hit', { X: 'loud', x: 'mid', o: 'soft' }[mark]);
      if (i % perBeat === 0) cell.classList.add('beat');
      cell.dataset.step = i;
      wrap.append(cell);
    });
    return wrap;
  }

  function countName(r, i) {
    const perBeat = stepsIn(r) / r.beats;
    const beat = Math.floor(i / perBeat) + 1;
    if (r.swing && i % perBeat) return i % perBeat === 2 ? '&' : '';
    return i % perBeat === 0 ? String(beat) : COUNTS[perBeat][i % perBeat];
  }

  function drawGrid() {
    gridEl.replaceChildren();
    const steps = stepsIn(current);
    const perBeat = steps / current.beats;

    const counts = el('div', 'steps counts mono');
    counts.style.setProperty('--steps', steps);
    counts.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < steps; i++) {
      const c = el('span', i % perBeat === 0 ? 'count beat' : 'count', countName(current, i));
      c.dataset.step = i;
      counts.append(c);
    }
    gridEl.append(el('span'), counts);

    for (const row of current.rows) {
      const pattern = patternOf(current, row);
      const off = muted.has(row[0]);
      const label = el('button', 'row-label', row[0]);
      label.type = 'button';
      label.title = off ? 'Unmute' : 'Mute';
      label.setAttribute('aria-pressed', String(!off));
      label.addEventListener('click', () => {
        if (off) muted.delete(row[0]); else muted.add(row[0]);
        drawGrid();
        [...gridEl.querySelectorAll('.row-label')].find((b) => b.textContent === row[0]).focus();
      });
      const strip = cells(current, pattern);
      strip.classList.toggle('muted', off);
      strip.setAttribute('role', 'img');
      const spoken = [...pattern].flatMap((m, i) => {
        if (m === '.') return [];
        const beat = Math.floor(i / perBeat) + 1;
        return i % perBeat === 0 ? [`${beat}`] : [`${beat} ${countName(current, i)}`];
      });
      strip.setAttribute('aria-label', `${row[0]} plays on ${spoken.join(', ')}`);
      gridEl.append(label, strip);
    }
  }

  function drawDetail() {
    $('rhythm-name').textContent = current.name;
    $('rhythm-origin').textContent = current.origin;
    $('rhythm-about').textContent = current.about;
    flipEl.classList.toggle('hidden', !current.flip);
    flipEl.querySelectorAll('button').forEach((b) => {
      const on = (b.dataset.flip === '2-3') === twoThree;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    clickBox.checked = clickOn();
    showTempo();
    drawGrid();
  }

  function showTempo() {
    tempoSlider.value = bpm;
    tempoValue.textContent = `${bpm} BPM`;
  }

  function setTempo(value) {
    bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value)));
    showTempo();
  }

  function drawList() {
    let group = null;
    let box = null;
    for (const r of RHYTHMS) {
      if (r.group !== group) {
        group = r.group;
        const section = el('section', 'rhythm-group');
        section.dataset.group = group;
        section.append(el('h3', '', group));
        box = el('div', 'rhythm-items');
        section.append(box);
        listEl.append(section);
      }
      const item = el('button', 'rhythm-item');
      item.type = 'button';
      item.dataset.id = r.id;
      item.addEventListener('click', () => choose(r));
      box.append(item);
    }
  }

  function syncList() {
    for (const item of listEl.querySelectorAll('.rhythm-item')) {
      const r = RHYTHMS.find((x) => x.id === item.dataset.id);
      const strip = cells(r, patternOf(r, r.rows[0]));
      strip.setAttribute('aria-hidden', 'true');
      item.replaceChildren(el('span', 'rhythm-item-name', r.name), strip);
      item.classList.toggle('active', r === current);
      item.setAttribute('aria-current', String(r === current));
    }
    $('mini-name').textContent = current.name;
    const mini = cells(current, patternOf(current, current.rows[0]));
    mini.setAttribute('aria-hidden', 'true');
    $('mini-steps').replaceChildren(mini);
  }

  function syncPlayState() {
    const on = isPlaying();
    $('rhythm-play-icon').classList.toggle('hidden', on);
    $('rhythm-stop-icon').classList.toggle('hidden', !on);
    playBtn.setAttribute('aria-label', on ? 'Stop' : 'Play');
    $('mini-play').setAttribute('aria-label', on ? 'Stop' : 'Play');
    rhythmView.classList.toggle('playing', on);
  }

  // Tapping a rhythm plays it; tapping the one that is playing stops it.
  function choose(r) {
    if (r === current && isPlaying()) { stop(); return; }
    if (r !== current) {
      current = r;
      bpm = r.bpm;
      muted.clear();
      drawDetail();
      syncList();
    }
    play();
    const card = $('rhythm-detail');
    if (card.getBoundingClientRect().top < 0) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      card.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    }
  }

  // ---------- Phone layout: group filter, mini player, slide-up player ----------
  const sheet = $('rhythm-detail');
  const closeBtn = $('rhythm-close');
  const phone = matchMedia('(max-width: 760px)');

  function openSheet() {
    rhythmView.classList.add('sheet-open');
    document.body.classList.add('sheet-lock');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    closeBtn.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!rhythmView.classList.contains('sheet-open')) return;
    rhythmView.classList.remove('sheet-open');
    document.body.classList.remove('sheet-lock');
    sheet.removeAttribute('role');
    sheet.removeAttribute('aria-modal');
    sheet.style.transform = '';
    $('mini-open').focus({ preventScroll: true });
  }

  $('mini-open').addEventListener('click', openSheet);
  $('mini-play').addEventListener('click', toggle);
  closeBtn.addEventListener('click', closeSheet);
  $('rhythm-backdrop').addEventListener('click', closeSheet);
  phone.addEventListener('change', closeSheet);

  // Drag the top of the player down to put it away.
  let dragFrom = null;
  sheet.addEventListener('pointerdown', (e) => {
    if (!phone.matches || !e.target.closest('.sheet-close, .rhythm-head') || e.target.closest('.segmented')) return;
    dragFrom = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (dragFrom === null) return;
    sheet.style.transition = 'none';
    sheet.style.transform = `translateY(${Math.max(0, e.clientY - dragFrom)}px)`;
  });
  const endDrag = (e) => {
    if (dragFrom === null) return;
    const moved = e.clientY - dragFrom;
    dragFrom = null;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (e.type === 'pointerup' && moved > 90) closeSheet();
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Previous / next keep the music going only if it was playing.
  function stepRhythm(by) {
    const next = RHYTHMS[(RHYTHMS.indexOf(current) + by + RHYTHMS.length) % RHYTHMS.length];
    const wasPlaying = isPlaying();
    choose(next);
    if (!wasPlaying) stop();
  }
  $('rhythm-prev').addEventListener('click', () => stepRhythm(-1));
  $('rhythm-next').addEventListener('click', () => stepRhythm(1));
  sheet.querySelectorAll('[data-tempo]').forEach((b) => {
    b.addEventListener('click', () => setTempo(bpm + Number(b.dataset.tempo)));
  });

  function drawFilter() {
    const box = $('rhythm-filter');
    for (const name of ['All', ...new Set(RHYTHMS.map((r) => r.group))]) {
      const chip = el('button', name === 'All' ? 'chip active' : 'chip', name);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(name === 'All'));
      chip.addEventListener('click', () => {
        box.querySelectorAll('.chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
          c.setAttribute('aria-pressed', String(c === chip));
        });
        listEl.querySelectorAll('.rhythm-group').forEach((g) => {
          g.classList.toggle('filtered-out', name !== 'All' && g.dataset.group !== name);
        });
        window.scrollTo({ top: 0 });
        chip.scrollIntoView({ block: 'nearest', inline: 'center' });
      });
      box.append(chip);
    }
  }

  // ---------- Controls ----------
  playBtn.addEventListener('click', toggle);
  tempoSlider.addEventListener('input', () => setTempo(Number(tempoSlider.value)));
  clickBox.addEventListener('change', () => { clickChoice = clickBox.checked; });
  flipEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    twoThree = b.dataset.flip === '2-3';
    drawDetail();
    syncList();
    if (isPlaying()) play(); // start again from the new first side
  });

  window.addEventListener('keydown', (e) => {
    if (rhythmView.classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') {
      closeSheet();
    } else if (e.code === 'Space') {
      // Space on a focused button or checkbox keeps its normal meaning.
      if (document.activeElement.matches('button, input[type="checkbox"]')) return;
      e.preventDefault();
      toggle();
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault();
      setTempo(bpm + (e.code === 'ArrowUp' ? 5 : -5));
    }
  });

  document.addEventListener('visibilitychange', () => { if (isPlaying()) schedule(); });

  // ---------- Switching between Song and Rhythms ----------
  const tabs = Array.from(document.querySelectorAll('.view-tab'));
  function showView(view) {
    const rhythms = view === 'rhythms';
    rhythmView.classList.toggle('hidden', !rhythms);
    songView.classList.toggle('hidden', rhythms);
    tabs.forEach((t) => {
      const on = t.dataset.view === view;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    document.querySelectorAll('.shortcuts').forEach((s) => s.classList.toggle('hidden', s.dataset.view !== view));
    if (!rhythms) {
      stop();
      closeSheet();
      window.dispatchEvent(new Event('resize')); // the waveform can't measure itself while hidden
    }
  }
  const viewFromAddress = () => showView(location.hash === '#rhythms' ? 'rhythms' : 'song');
  window.addEventListener('hashchange', viewFromAddress);
  // A song dropped onto the page while in Rhythms brings the song view back.
  window.addEventListener('pocket:song-opened', () => { if (location.hash === '#rhythms') location.hash = ''; });

  drawFilter();
  drawList();
  syncList();
  drawDetail();
  viewFromAddress();
})();
