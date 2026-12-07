// BEACON AT DAWN — engine: walking, verbs, inventory, dialogue, puzzles.
// Click to walk. LOOK / USE / TALK verbs. Click an inventory object, then
// a hotspot, to use it there. H shows hotspot tags. M sound, P pause.
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = 1280, H = 720, SCENE_H = 560;

const state = {
  screen: "title",           // title | play | ending
  scene: "dock",
  verb: "use",
  selectedItem: null,
  inventory: [],
  flags: {},
  mira: { x: 430, y: 548, face: -1, tx: null, phase: 0, moving: false },
  pending: null,             // { hotspot, verb, item } to run on arrival
  dialogue: null,            // { lines, index, chars }
  hover: null,
  mouse: { x: 0, y: 0 },
  showTags: false,
  paused: false,
  muted: false,
  clicks: 0,
  hintsUsed: 0,
  startedAt: null,
  elapsed: 0,
  toast: null,
};

const VERB_BUTTONS = [
  { verb: "look", label: "👁 LOOK", x: 24, y: 592, w: 122, h: 54 },
  { verb: "use", label: "✋ USE", x: 156, y: 592, w: 122, h: 54 },
  { verb: "talk", label: "💬 TALK", x: 288, y: 592, w: 122, h: 54 },
];
const HINT_BUTTON = { x: 24, y: 656, w: 122, h: 44 };
const SOUND_BUTTON = { x: 156, y: 656, w: 122, h: 44 };
const PAUSE_BUTTON = { x: 288, y: 656, w: 122, h: 44 };
const SLOT = { x: 446, y: 600, size: 76, gap: 10, count: 6 };

// ---------- audio: everything synthesized, nothing loaded ----------
let audioCtx = null, ambientNodes = null;
function ensureAudio() {
  if (audioCtx || state.muted) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    startAmbientWaves();
  } catch (e) { audioCtx = null; }
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!audioCtx || state.muted) return;
  const t0 = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type || "sine"; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, vol, filterFreq, delay) {
  if (!audioCtx || state.muted) return;
  const t0 = audioCtx.currentTime + (delay || 0);
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource(); src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = filterFreq || 900;
  const gain = audioCtx.createGain(); gain.gain.value = vol || 0.15;
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(t0);
}
function startAmbientWaves() {
  if (!audioCtx || ambientNodes) return;
  const len = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3.2;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 420;
  const gain = audioCtx.createGain(); gain.gain.value = 0.05;
  const lfo = audioCtx.createOscillator(), lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.09; lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(); lfo.start();
  ambientNodes = { src, gain };
}
const sfx = {
  click: () => tone(620, 0.07, "triangle", 0.06),
  pickup: () => { tone(660, 0.12, "triangle", 0.1); tone(880, 0.16, "triangle", 0.1, null, 0.09); },
  unlock: () => { noiseBurst(0.08, 0.12, 2400); tone(340, 0.14, "square", 0.05, 520, 0.07); },
  pour: () => noiseBurst(0.7, 0.1, 700),
  crank: () => { for (let i = 0; i < 6; i++) noiseBurst(0.05, 0.09, 1800, i * 0.11); },
  match: () => { noiseBurst(0.16, 0.16, 3200); noiseBurst(0.5, 0.07, 600, 0.14); },
  flame: () => { noiseBurst(1.1, 0.12, 500); tone(392, 0.5, "sine", 0.08, null, 0.2);
                 tone(523, 0.6, "sine", 0.08, null, 0.45); tone(659, 0.9, "sine", 0.09, null, 0.7); },
  horn: () => { tone(147, 1.4, "sawtooth", 0.07); tone(220, 1.4, "sawtooth", 0.045); },
  purr: () => { for (let i = 0; i < 8; i++) tone(72, 0.09, "sine", 0.11, 60, i * 0.13); },
  meow: () => tone(720, 0.32, "sine", 0.08, 980),
  door: () => { noiseBurst(0.25, 0.08, 500); tone(196, 0.3, "triangle", 0.06, 147); },
  denied: () => tone(220, 0.16, "triangle", 0.07, 185),
};

// ---------- helpers ----------
function hasItem(id) { return state.inventory.includes(id); }
function giveItem(id) { if (!hasItem(id)) state.inventory.push(id); }
function takeItem(id) {
  state.inventory = state.inventory.filter((i) => i !== id);
  if (state.selectedItem === id) state.selectedItem = null;
}
function swapItem(from, to) {
  const i = state.inventory.indexOf(from);
  if (i >= 0) state.inventory[i] = to; else giveItem(to);
  if (state.selectedItem === from) state.selectedItem = null;
}
function say(lines) {
  const arr = (Array.isArray(lines) ? lines : [lines]).map((l) =>
    typeof l === "string" ? { who: "Mira", text: l } : l);
  state.dialogue = { lines: arr, index: 0, chars: 0 };
}
function jobsDone() { return OBJECTIVES.filter((o) => o.done(state)).length; }
function currentObjective() {
  const next = OBJECTIVES.find((o) => !o.done(state));
  return next ? next.text : "Watch the Aurora come home";
}
function saveProgress() {
  try {
    localStorage.setItem("beacon-at-dawn-save", JSON.stringify({
      scene: state.scene, inventory: state.inventory, flags: state.flags,
      elapsed: state.elapsed, clicks: state.clicks,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem("beacon-at-dawn-save");
    if (!raw) return false;
    const data = JSON.parse(raw);
    state.scene = data.scene; state.inventory = data.inventory || [];
    state.flags = data.flags || {}; state.elapsed = data.elapsed || 0;
    state.clicks = data.clicks || 0;
    state.mira.x = 640; state.screen = "play";
    say("Back on the dock. The night is where I left it.");
    return true;
  } catch (e) { return false; }
}
function hasSave() {
  try { return !!localStorage.getItem("beacon-at-dawn-save"); } catch (e) { return false; }
}

// ---------- the puzzle chain ----------
function lookAt(id) {
  const f = state.flags;
  const lines = {
    bram: "Bram has kept this light for forty years. Tonight his hands shake too much for the stairs.",
    boat: "The Gull. In this sea she'd swamp before the reef. We stay, and we light the lamp.",
    crate: f.crateOpen ? "Straw, twine, and the smell of paraffin. The key was hiding in here."
                       : "This month's supplies, still nailed shut. Something brass glints through a crack.",
    bench: f.gotCan ? "Bram's bench. His tea has gone cold, poor man."
                    : "Bram's bench — and his empty oil can, waiting to be useful.",
    cottage: "Warm windows, cold door. Biscuit's sister is asleep in the glass, lucky thing.",
    boathouseDoor: "The boathouse: oil, spare parts, and one very opinionated cat.",
    lighthouseDoor: f.doorUnlocked ? "Open. The stairs smell of iron and old oil."
                                   : "Locked fast. The great lamp waits at the top of these stairs.",
    sea: "The reef, the storm, and somewhere out there the Aurora, trusting us.",
    barrel: "Lamp oil, a full barrel. The tap drips once a minute, like a slow clock.",
    shelf: f.gotWick ? "Tins, jars, twine — everything except what you need, once you've taken it."
                     : "Tins and jars… and a roll of spare wicks, labelled in Bram's careful hand.",
    net: f.gotCrank ? "Just a net now. Biscuit will claim it by morning."
                    : "A fishing net over the crates. Something metal glints underneath it.",
    cat: "Biscuit, boathouse cat, chief inspector of nets. She approves of nothing.",
    window: "Rain, reef, and the moon doing its best. Dawn is not far behind it.",
    exitDock: "Back out to the dock, the rain, and Bram.",
    lampGlass: f.lit ? "She burns. Forty years of keepers would nod at that flame."
                     : "The great lamp. Fresnel rings, a clean burner — and no flame. Yet.",
    reservoir: f.oilIn ? "Full of oil. The lamp will drink well tonight."
                       : "The reservoir is dry. A lamp without oil is just expensive glass.",
    shutterWheel: f.shutterOpen ? "Shutters open. Nothing stands between the flame and the sea."
                : f.crankOn ? "The crank is seated. One good turn opens the shutters."
                            : "The shutter wheel, missing its crank handle. The socket is empty.",
    logbook: { who: "Logbook", text: "“Storm took the flame, 3:40 a.m. Keeper's note: wick, oil, shutters, then fire. In that order. — B.”" },
    gallery: f.lit ? "The Aurora, turning for the channel. She sees us. She sees us!"
                   : "Through the glass: the reef, the storm, and a ship's light, waiting.",
    exitLamp: "Down the iron stairs to the dock.",
  };
  say(lines[id] || "Nothing special.");
}

function talkTo(id) {
  const f = state.flags;
  if (id === "bram") {
    if (!f.talkedBram) {
      f.talkedBram = true; f.gotMatches = true; giveItem("matches");
      say([
        { who: "Bram", text: "Mira! The storm took the beacon an hour ago — and the Aurora comes at dawn." },
        { who: "Mira", text: "Then we relight it, Bram. Tell me what the lamp needs." },
        { who: "Bram", text: "A key, oil, a fresh wick, and the crank for the shutters. Start with that crate." },
        { who: "Bram", text: "Take my matches — waxed pouch, bone dry. Fire comes last, mind. Wick, oil, shutters, then fire." },
      ]);
      sfx.pickup();
    } else if (f.lit) {
      say([{ who: "Bram", text: "You kept the light, keeper. Forty years I waited to say that to someone." }]);
    } else {
      const hint = HINTS[Math.min(jobsDone(), HINTS.length - 1)];
      say([{ who: "Bram", text: hint }]);
    }
    return;
  }
  if (id === "cat") {
    sfx.meow();
    say([
      { who: "Mira", text: "Biscuit. Inspector. Anything to report?" },
      { who: "Biscuit", text: "Mrrp. (The net, obviously. Check the net.)" },
    ]);
    return;
  }
  say("No answer. It is, after all, not alive.");
}

function changeScene(scene, miraX, face) {
  state.scene = scene;
  state.mira.x = miraX; state.mira.tx = null; state.mira.moving = false;
  state.mira.face = face || 1;
  state.hover = null; state.pending = null;
  sfx.door(); saveProgress();
}

function useHotspot(id, item) {
  const f = state.flags;
  // item-on-hotspot first: the heart of every point-and-click
  if (item) {
    if (id === "lighthouseDoor" && item === "key" && !f.doorUnlocked) {
      f.doorUnlocked = true; sfx.unlock();
      say([
        "The brass key turns like it was oiled yesterday. Bram looks after his locks.",
        "Up the iron stairs, then. Mind the third step — it sings.",
      ]);
      saveProgress(); return;
    }
    if (id === "barrel" && item === "can") {
      swapItem("can", "fullcan"); f.canFull = true; sfx.pour();
      say("Glug… glug… full. Lamp oil, and not a drop spilled. Bram would approve.");
      saveProgress(); return;
    }
    if (id === "lampGlass" && item === "wick") {
      takeItem("wick"); f.wickIn = true; sfx.pickup();
      say("The fresh wick seats into the burner, trimmed and true. One job done.");
      saveProgress(); return;
    }
    if (id === "reservoir" && item === "fullcan") {
      swapItem("fullcan", "can"); f.oilIn = true; sfx.pour();
      say("Oil into the reservoir, slow and steady. The lamp can drink now.");
      saveProgress(); return;
    }
    if (id === "shutterWheel" && item === "crank") {
      takeItem("crank"); f.crankOn = true; sfx.unlock();
      say("The crank handle clicks into its socket. Now — one good turn of the wheel.");
      saveProgress(); return;
    }
    if (id === "lampGlass" && item === "matches") { lightTheBeacon(); return; }
    if (id === "lampGlass" && item === "rag") {
      f.polished = true; sfx.click();
      say("A quick polish of the great glass. If we're lighting her, she'll shine properly.");
      return;
    }
    if (id === "cat" && item === "rag") {
      sfx.purr();
      say("Biscuit accepts the rag as a throne. This changes nothing, and everything.");
      return;
    }
    sfx.denied();
    say("That doesn't belong there. Think like a keeper, Mira.");
    return;
  }
  // plain USE
  switch (id) {
    case "bram": talkTo("bram"); return;
    case "cat":
      sfx.purr();
      say("A scratch behind the ears. Biscuit purrs like a small engine. Morale restored.");
      return;
    case "crate":
      if (!f.crateOpen) {
        f.crateOpen = true; f.gotKey = true; giveItem("key"); giveItem("rag");
        sfx.pickup();
        say([
          "The lid comes up with a sigh of nails. Straw, twine… and there —",
          "The brass lighthouse key, and an oil rag. Into my pockets you go.",
        ]);
        saveProgress();
      } else lookAt("crate");
      return;
    case "bench":
      if (!f.gotCan) {
        f.gotCan = true; giveItem("can"); sfx.pickup();
        say("Bram's oil can. Empty, but the boathouse barrel will fix that.");
        saveProgress();
      } else lookAt("bench");
      return;
    case "boathouseDoor": changeScene("boathouse", 190, 1); return;
    case "lighthouseDoor":
      if (f.doorUnlocked) changeScene("lamp", 1080, -1);
      else if (hasItem("key")) say("Locked. The brass key is in my pocket — click it, then click the door.");
      else { sfx.denied(); say("Locked fast. I need the lighthouse key before these stairs are mine."); }
      return;
    case "exitDock": changeScene("dock", 1005, -1); return;
    case "exitLamp": changeScene("dock", 1105, -1); return;
    case "barrel":
      if (hasItem("can")) { useHotspot("barrel", "can"); }
      else if (hasItem("fullcan")) say("The can is already full. No sense carrying the whole barrel.");
      else say("Lamp oil. I need a can to carry it in — Bram keeps one on his bench.");
      return;
    case "shelf":
      if (!f.gotWick) {
        f.gotWick = true; giveItem("wick"); sfx.pickup();
        say("One spare wick, trimmed and ready. Bram labels everything. Everything.");
        saveProgress();
      } else lookAt("shelf");
      return;
    case "net":
      if (!f.gotCrank) {
        f.netMoved = true; f.gotCrank = true; giveItem("crank"); sfx.pickup();
        say([
          "Under the net, under a coil of rope… the shutter crank handle!",
          "Whoever tidied this boathouse owes the Aurora an apology.",
        ]);
        saveProgress();
      } else lookAt("net");
      return;
    case "shutterWheel":
      if (f.shutterOpen) say("Open already. The sea can see whatever we light.");
      else if (f.crankOn) {
        f.shutterOpen = true; sfx.crank();
        say("Creak… clank… the shutters fold back like eyelids. The lamp can see the sea now.");
        saveProgress();
      } else if (hasItem("crank")) say("The socket is empty — click the crank handle, then click the wheel.");
      else { sfx.denied(); say("The wheel won't turn without its crank handle. Where would Bram's tidier hide it?"); }
      return;
    case "lampGlass": {
      const missing = [];
      if (!f.wickIn) missing.push("a fresh wick");
      if (!f.oilIn) missing.push("oil in the reservoir");
      if (!f.shutterOpen) missing.push("the shutters open");
      if (!missing.length && hasItem("matches")) {
        say("Wick, oil, shutters — all ready. Click Bram's matches, then click the lamp. Fire comes last.");
      } else if (!missing.length) {
        say("All ready — but I need dry matches. Bram keeps his in a waxed pouch.");
      } else {
        say("Not yet. The lamp still needs " + missing.join(", ") + ".");
      }
      return;
    }
    case "reservoir":
      if (hasItem("fullcan")) useHotspot("reservoir", "fullcan");
      else lookAt("reservoir");
      return;
    default: lookAt(id);
  }
}

function lightTheBeacon() {
  const f = state.flags;
  const missing = [];
  if (!f.wickIn) missing.push("a fresh wick in the burner");
  if (!f.oilIn) missing.push("oil in the reservoir");
  if (!f.shutterOpen) missing.push("the shutters open");
  if (missing.length) {
    sfx.denied();
    say("Not yet — fire comes last. The lamp still needs " + missing.join(", ") + ".");
    return;
  }
  f.lit = true;
  sfx.match(); setTimeout(() => sfx.flame(), 350); setTimeout(() => sfx.horn(), 1600);
  say([
    "One match. One breath held. The wick catches —",
    { who: "Mira", text: "There. Burn bright, old girl. Show her the way home." },
    { who: "Bram", text: "Hear that horn? The Aurora sees us. You kept the light, keeper." },
  ]);
  saveProgress();
}

function interact(hotspot, verb, item) {
  if (verb === "look" && !item) lookAt(hotspot.id);
  else if (verb === "talk" && !item) talkTo(hotspot.id);
  else useHotspot(hotspot.id, item);
}

function combineItems(a, b) {
  const pair = [a, b].sort().join("+");
  if (pair === "rag+wick") say("I wipe the wick clean with the rag. Spotless. Bram-grade.");
  else if (pair === "can+rag" || pair === "fullcan+rag") say("I polish the can. It changes nothing, but it shines with intent.");
  else if (pair === "key+rag") say("The key gleams. Locks respect a gleaming key.");
  else say("Those two have nothing to say to each other.");
}

// ---------- input ----------
function hotspotAt(x, y) {
  const list = HOTSPOTS[state.scene] || [];
  // smallest matching hotspot wins, so doors beat the buildings behind them
  let best = null;
  for (const hs of list) {
    if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) {
      if (!best || hs.w * hs.h < best.w * best.h) best = hs;
    }
  }
  return best;
}
function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
function slotAt(x, y) {
  for (let i = 0; i < SLOT.count; i++) {
    const sx = SLOT.x + i * (SLOT.size + SLOT.gap);
    if (x >= sx && x <= sx + SLOT.size && y >= SLOT.y && y <= SLOT.y + SLOT.size) return i;
  }
  return -1;
}

function advanceDialogue() {
  const d = state.dialogue;
  if (!d) return;
  const line = d.lines[d.index];
  if (d.chars < line.text.length) { d.chars = line.text.length; return; }
  d.index++; d.chars = 0;
  if (d.index >= d.lines.length) {
    state.dialogue = null;
    if (state.flags.lit && state.screen === "play") state.screen = "ending";
  }
}

function startGame(fresh) {
  if (fresh) {
    state.scene = "dock"; state.inventory = []; state.flags = {};
    state.elapsed = 0; state.clicks = 0; state.hintsUsed = 0;
    state.mira.x = 430; state.mira.face = -1; state.selectedItem = null;
    try { localStorage.removeItem("beacon-at-dawn-save"); } catch (e) {}
  }
  state.screen = "play";
  state.startedAt = performance.now();
  if (fresh) say(OPENING);
}

function handleClick(x, y) {
  ensureAudio();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  state.clicks++;
  if (state.screen === "title") {
    if (hasSave() && x > 490 && x < 790 && y > 520 && y < 572) { loadProgress(); return; }
    if (x > 490 && x < 790 && y > 452 && y < 512) { startGame(true); return; }
    return;
  }
  if (state.screen === "ending") {
    if (x > 490 && x < 790 && y > 560 && y < 616) { startGame(true); return; }
    if (state.dialogue) advanceDialogue();
    return;
  }
  if (state.paused) { state.paused = false; return; }
  if (state.dialogue) { advanceDialogue(); return; }

  for (const b of VERB_BUTTONS) {
    if (inRect(x, y, b)) { state.verb = b.verb; state.selectedItem = null; sfx.click(); return; }
  }
  if (inRect(x, y, HINT_BUTTON)) {
    state.hintsUsed++;
    state.showTags = true;
    say([{ who: "Hint", text: HINTS[Math.min(jobsDone(), HINTS.length - 1)] }]);
    return;
  }
  if (inRect(x, y, SOUND_BUTTON)) {
    state.muted = !state.muted;
    if (ambientNodes) ambientNodes.gain.gain.value = state.muted ? 0 : 0.05;
    return;
  }
  if (inRect(x, y, PAUSE_BUTTON)) { state.paused = true; return; }

  const slot = slotAt(x, y);
  if (slot >= 0) {
    const item = state.inventory[slot];
    if (!item) return;
    if (state.verb === "look" && !state.selectedItem) {
      say(ITEMS[item].blurb); return;
    }
    if (state.selectedItem && state.selectedItem !== item) {
      combineItems(state.selectedItem, item);
      state.selectedItem = null; return;
    }
    state.selectedItem = state.selectedItem === item ? null : item;
    sfx.click();
    return;
  }

  if (y > SCENE_H) return;
  const hs = hotspotAt(x, y);
  if (hs) {
    const item = state.selectedItem;
    state.selectedItem = null;
    state.mira.tx = hs.walkTo;
    state.pending = { hotspot: hs, verb: item ? "use" : state.verb, item };
    if (Math.abs(state.mira.x - hs.walkTo) < 14) {
      state.mira.face = hs.face; state.mira.tx = null;
      const p = state.pending; state.pending = null;
      interact(p.hotspot, p.verb, p.item);
    }
  } else {
    state.pending = null;
    state.mira.tx = Math.max(80, Math.min(1200, x));
  }
}

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  handleClick(x, y);
});
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  state.mouse.x = (e.clientX - rect.left) * (W / rect.width);
  state.mouse.y = (e.clientY - rect.top) * (H / rect.height);
  state.hover = state.screen === "play" && state.mouse.y <= SCENE_H
    ? hotspotAt(state.mouse.x, state.mouse.y) : null;
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "l") state.verb = "look";
  else if (k === "u") state.verb = "use";
  else if (k === "t") state.verb = "talk";
  else if (k === "h") state.showTags = !state.showTags;
  else if (k === "m") handleClick(SOUND_BUTTON.x + 4, SOUND_BUTTON.y + 4);
  else if (k === "p" || k === "escape") state.paused = !state.paused;
  else if (k === " " || k === "enter") {
    e.preventDefault();
    if (state.screen === "title") startGame(true);
    else if (state.dialogue) advanceDialogue();
  }
});

// ---------- drawing the interface ----------
function wrapText(c, text, maxWidth) {
  const words = text.split(" "), lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (c.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawHotspotMarks(c, t) {
  const list = HOTSPOTS[state.scene] || [];
  for (const hs of list) {
    const isHover = state.hover && state.hover.id === hs.id;
    if (isHover) {
      c.save();
      c.strokeStyle = "rgba(255,217,140,0.95)"; c.lineWidth = 3;
      c.setLineDash([9, 7]); c.lineDashOffset = -t * 26;
      rr(c, hs.x + 3, hs.y + 3, hs.w - 6, hs.h - 6, 14); c.stroke();
      c.restore();
    }
    // a gentle sparkle marks everything usable
    if (hs.id !== "sea") {
      const sx = hs.x + hs.w / 2, sy = hs.y + 16 + Math.sin(t * 2.6 + hs.x) * 4;
      c.save(); c.globalAlpha = isHover ? 1 : 0.75;
      c.fillStyle = "#ffe9ae";
      poly(c, [[sx, sy - 9], [sx + 3, sy - 3], [sx + 9, sy], [sx + 3, sy + 3],
               [sx, sy + 9], [sx - 3, sy + 3], [sx - 9, sy], [sx - 3, sy - 3]]);
      c.fill(); c.restore();
    }
    if ((state.showTags || isHover) && hs.id !== "sea") {
      c.font = "bold 16px Georgia";
      const label = hs.label;
      const tw = c.measureText(label).width + 22;
      const tx = Math.max(6, Math.min(W - tw - 6, hs.x + hs.w / 2 - tw / 2));
      const ty = Math.max(8, hs.y - 34);
      c.fillStyle = isHover ? "rgba(122,77,16,0.95)" : "rgba(10,26,40,0.88)";
      rr(c, tx, ty, tw, 27, 13); c.fill();
      c.strokeStyle = "#ffd98c"; c.lineWidth = 1.6; rr(c, tx, ty, tw, 27, 13); c.stroke();
      c.fillStyle = "#fff3d6"; c.textAlign = "center";
      c.fillText(label, tx + tw / 2, ty + 19);
    }
  }
}

function drawDialogue(c) {
  const d = state.dialogue;
  if (!d) return;
  const line = d.lines[d.index];
  const x = 104, y = 450, w = 1072, h = 100;
  c.fillStyle = "rgba(8,20,32,0.90)"; rr(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, x, y, w, h, 18); c.stroke();
  const whoColors = { Mira: "#b87718", Bram: "#2e5d7a", Biscuit: "#b85f2e",
                      Hint: "#3f7a4a", Logbook: "#6d4a2e" };
  c.fillStyle = whoColors[line.who] || "#33424e";
  rr(c, x + 22, y - 17, 150, 36, 18); c.fill();
  c.strokeStyle = "#ffd98c"; c.lineWidth = 2; rr(c, x + 22, y - 17, 150, 36, 18); c.stroke();
  c.fillStyle = "#fff8e8"; c.font = "bold 20px Georgia"; c.textAlign = "center";
  c.fillText(line.who, x + 97, y + 8);
  c.font = "25px Georgia"; c.textAlign = "left"; c.fillStyle = "#f7efdc";
  const shown = line.text.slice(0, Math.floor(d.chars));
  wrapText(c, shown, w - 70).slice(0, 3).forEach((ln, i) => {
    c.fillText(ln, x + 34, y + 46 + i * 31);
  });
  c.fillStyle = "#ffd98c"; c.font = "bold 18px Georgia"; c.textAlign = "right";
  c.fillText(d.index + 1 < d.lines.length ? "click ▸" : "click ✓", x + w - 24, y + h - 16);
}

function drawBottomBar(c) {
  vgrad(c, 0, SCENE_H, W, H - SCENE_H, [[0, "#2a2118"], [1, "#171008"]]);
  c.fillStyle = "#c9a45c"; c.fillRect(0, SCENE_H, W, 4);
  for (const b of VERB_BUTTONS) {
    const active = state.verb === b.verb && !state.selectedItem;
    c.fillStyle = active ? "#b87718" : "#3a2c1c";
    rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = active ? "#ffe9ae" : "#8c6d3a"; c.lineWidth = active ? 3.4 : 2;
    rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
    c.fillStyle = "#fff3d6"; c.font = "bold 21px Georgia"; c.textAlign = "center";
    c.fillText(b.label, b.x + b.w / 2, b.y + 36);
  }
  const small = [
    [HINT_BUTTON, "💡 HINT"],
    [SOUND_BUTTON, state.muted ? "🔇 SOUND" : "🔊 SOUND"],
    [PAUSE_BUTTON, "⏸ PAUSE"],
  ];
  for (const [b, label] of small) {
    c.fillStyle = "#2e2115"; rr(c, b.x, b.y, b.w, b.h, 10); c.fill();
    c.strokeStyle = "#6d5230"; c.lineWidth = 2; rr(c, b.x, b.y, b.w, b.h, 10); c.stroke();
    c.fillStyle = "#e8dcc0"; c.font = "bold 17px Georgia"; c.textAlign = "center";
    c.fillText(label, b.x + b.w / 2, b.y + 29);
  }
  // inventory strip
  c.fillStyle = "#ffd98c"; c.font = "bold 16px Georgia"; c.textAlign = "left";
  c.fillText("🎒 INVENTORY" + (state.selectedItem
    ? " — using: " + ITEMS[state.selectedItem].name + " (click a hotspot)"
    : " — click an object, then a hotspot"), SLOT.x, SLOT.y - 14);
  for (let i = 0; i < SLOT.count; i++) {
    const sx = SLOT.x + i * (SLOT.size + SLOT.gap);
    const item = state.inventory[i];
    const selected = item && state.selectedItem === item;
    c.fillStyle = selected ? "#6d4a16" : "#241a10";
    rr(c, sx, SLOT.y, SLOT.size, SLOT.size, 12); c.fill();
    c.strokeStyle = selected ? "#ffe9ae" : "#8c6d3a";
    c.lineWidth = selected ? 3.6 : 2;
    rr(c, sx, SLOT.y, SLOT.size, SLOT.size, 12); c.stroke();
    if (item) {
      drawItemIcon(c, item, sx + SLOT.size / 2, SLOT.y + 30, 54);
      c.fillStyle = "#f2e6c8"; c.font = "bold 11.5px Georgia"; c.textAlign = "center";
      const name = ITEMS[item].name.replace(" Handle", "").replace("Dry ", "");
      c.fillText(name, sx + SLOT.size / 2, SLOT.y + SLOT.size - 7);
    }
  }
  // objective + progress ladder
  const ox = 982, ow = 274;
  c.fillStyle = "rgba(10,26,40,0.85)"; rr(c, ox, 584, ow, 122, 14); c.fill();
  c.strokeStyle = "#8c6d3a"; c.lineWidth = 2; rr(c, ox, 584, ow, 122, 14); c.stroke();
  c.fillStyle = "#ffd98c"; c.font = "bold 15px Georgia"; c.textAlign = "left";
  c.fillText("⚓ NEXT JOB", ox + 16, 608);
  c.fillStyle = "#f7efdc"; c.font = "bold 19px Georgia";
  wrapText(c, currentObjective(), ow - 32).slice(0, 2).forEach((ln, i) => {
    c.fillText(ln, ox + 16, 634 + i * 23);
  });
  for (let i = 0; i < OBJECTIVES.length; i++) {
    const cx = ox + 24 + i * 34, cy = 690;
    c.fillStyle = OBJECTIVES[i].done(state) ? "#7fb069" : "#3a4652";
    ell(c, cx, cy, 11, 11); c.fill();
    c.strokeStyle = "#c9a45c"; c.lineWidth = 1.8; ell(c, cx, cy, 11, 11); c.stroke();
    if (OBJECTIVES[i].done(state)) {
      c.fillStyle = "#10240f"; c.font = "bold 13px Georgia"; c.textAlign = "center";
      c.fillText("✓", cx, cy + 4.5);
    }
  }
}

function drawTopHud(c) {
  c.fillStyle = "rgba(8,20,32,0.82)"; rr(c, 18, 16, 330, 44, 22); c.fill();
  c.strokeStyle = "rgba(201,164,92,0.8)"; c.lineWidth = 2; rr(c, 18, 16, 330, 44, 22); c.stroke();
  c.fillStyle = "#fff3d6"; c.font = "bold 19px Georgia"; c.textAlign = "left";
  c.fillText("🗼 " + SCENE_NAMES[state.scene], 38, 45);
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  const clock = mins + ":" + String(secs).padStart(2, "0");
  c.fillStyle = "rgba(8,20,32,0.82)"; rr(c, 1010, 16, 252, 44, 22); c.fill();
  c.strokeStyle = "rgba(201,164,92,0.8)"; rr(c, 1010, 16, 252, 44, 22); c.stroke();
  c.fillStyle = "#fff3d6"; c.textAlign = "center";
  c.fillText("Jobs " + jobsDone() + "/" + OBJECTIVES.length + " · ⏱ " + clock, 1136, 45);
  if (state.hover && !state.dialogue) {
    const verbWord = state.selectedItem
      ? "Use " + ITEMS[state.selectedItem].name + " on"
      : state.verb === "look" ? "Look at" : state.verb === "talk" ? "Talk to" : "Use";
    const label = verbWord + " " + state.hover.label;
    c.font = "bold 19px Georgia";
    const tw = c.measureText(label).width + 30;
    const tx = Math.max(8, Math.min(W - tw - 8, state.mouse.x + 18));
    const ty = Math.min(SCENE_H - 48, state.mouse.y + 22);
    c.fillStyle = "rgba(8,20,32,0.92)"; rr(c, tx, ty, tw, 38, 19); c.fill();
    c.strokeStyle = "#ffd98c"; c.lineWidth = 2; rr(c, tx, ty, tw, 38, 19); c.stroke();
    c.fillStyle = "#fff3d6"; c.textAlign = "center";
    c.fillText(label, tx + tw / 2, ty + 26);
  }
}

function drawTitle(c, t) {
  paintDockScene(c, t, state);
  drawBram(c, 215, 548, t);
  drawMira(c, 430, 548, 0.98, -1, t * 2, false);
  c.fillStyle = "rgba(6,16,28,0.55)"; c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.fillStyle = "#ffd98c"; c.font = "bold 26px Georgia";
  c.fillText("A  P O I N T - A N D - C L I C K   A D V E N T U R E", W / 2, 120);
  c.fillStyle = "#fff8e8"; c.font = "bold 96px Georgia";
  c.shadowColor = "rgba(0,0,0,0.7)"; c.shadowBlur = 18; c.shadowOffsetY = 5;
  c.fillText("BEACON AT DAWN", W / 2, 218);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = "#f2e6c8"; c.font = "25px Georgia";
  c.fillText("The storm took the light. The mail ship comes at dawn.", W / 2, 272);
  c.fillText("One apprentice keeper, three rooms, seven small honest jobs.", W / 2, 306);
  c.font = "20px Georgia"; c.fillStyle = "#bcd8ea";
  c.fillText("Click to walk · LOOK / USE / TALK · click an object, then a hotspot", W / 2, 356);
  c.fillText("H hotspot tags · L/U/T verbs · M sound · P pause", W / 2, 386);
  c.fillStyle = "#b87718"; rr(c, 490, 452, 300, 60, 30); c.fill();
  c.strokeStyle = "#ffe9ae"; c.lineWidth = 3; rr(c, 490, 452, 300, 60, 30); c.stroke();
  c.fillStyle = "#fff8e8"; c.font = "bold 27px Georgia";
  c.fillText("▶  BEGIN THE NIGHT", W / 2, 491);
  if (hasSave()) {
    c.fillStyle = "rgba(10,26,40,0.9)"; rr(c, 490, 520, 300, 52, 26); c.fill();
    c.strokeStyle = "#8c6d3a"; c.lineWidth = 2; rr(c, 490, 520, 300, 52, 26); c.stroke();
    c.fillStyle = "#f2e6c8"; c.font = "bold 22px Georgia";
    c.fillText("Continue the night", W / 2, 554);
  }
}

function drawEnding(c, t) {
  paintScene(c, t);
  drawCharacters(c, t);
  c.fillStyle = "rgba(6,16,28,0.45)"; c.fillRect(0, 0, W, SCENE_H);
  const x = 340, y = 96, w = 600, h = 330;
  c.fillStyle = "rgba(10,26,40,0.94)"; rr(c, x, y, w, h, 24); c.fill();
  c.strokeStyle = "#ffd98c"; c.lineWidth = 3.5; rr(c, x, y, w, h, 24); c.stroke();
  c.textAlign = "center";
  c.fillStyle = "#ffd98c"; c.font = "bold 24px Georgia";
  c.fillText("✦  THE AURORA COMES HOME  ✦", W / 2, y + 58);
  c.fillStyle = "#fff8e8"; c.font = "bold 64px Georgia";
  c.fillText("THE END", W / 2, y + 132);
  c.font = "23px Georgia"; c.fillStyle = "#f2e6c8";
  c.fillText("Wick, oil, shutters, fire — in that order.", W / 2, y + 180);
  c.fillText("Mira kept the light. Bram can rest now.", W / 2, y + 212);
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  c.font = "bold 21px Georgia"; c.fillStyle = "#bcd8ea";
  c.fillText("Jobs " + jobsDone() + "/" + OBJECTIVES.length +
             " · Time " + mins + ":" + String(secs).padStart(2, "0") +
             " · Clicks " + state.clicks +
             " · Hints " + state.hintsUsed, W / 2, y + 262);
  if (state.flags.polished) {
    c.fillStyle = "#ffd98c"; c.font = "19px Georgia";
    c.fillText("★ And the great glass gleams, polished by hand.", W / 2, y + 296);
  }
  c.fillStyle = "#b87718"; rr(c, 490, 560, 300, 56, 28); c.fill();
  c.strokeStyle = "#ffe9ae"; c.lineWidth = 3; rr(c, 490, 560, 300, 56, 28); c.stroke();
  c.fillStyle = "#fff8e8"; c.font = "bold 24px Georgia";
  c.fillText("↻  PLAY AGAIN", W / 2, 597);
}

function paintScene(c, t) {
  if (state.scene === "dock") paintDockScene(c, t, state);
  else if (state.scene === "boathouse") paintBoathouseScene(c, t, state);
  else paintLampScene(c, t, state);
}
function drawCharacters(c, t) {
  if (state.scene === "dock") drawBram(c, 215, 548, t);
  drawMira(c, state.mira.x, state.mira.y, 0.98, state.mira.face,
           state.mira.moving ? state.mira.phase : t * 2, state.mira.moving);
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === "title") { drawTitle(ctx, t); return; }
  if (state.screen === "ending") {
    drawEnding(ctx, t);
    drawBottomBar(ctx);
    drawDialogue(ctx);
    return;
  }
  paintScene(ctx, t);
  drawCharacters(ctx, t);
  drawHotspotMarks(ctx, t);
  drawTopHud(ctx);
  drawBottomBar(ctx);
  drawDialogue(ctx);
  if (state.paused) {
    ctx.fillStyle = "rgba(6,16,28,0.72)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff8e8"; ctx.font = "bold 64px Georgia"; ctx.textAlign = "center";
    ctx.fillText("⏸ PAUSED", W / 2, 330);
    ctx.font = "24px Georgia"; ctx.fillStyle = "#bcd8ea";
    ctx.fillText("Click or press P to keep the light", W / 2, 380);
  }
}

// ---------- main loop ----------
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now / 1000;
  if (state.screen === "play" && !state.paused) {
    state.elapsed += dt;
    if (state.dialogue) state.dialogue.chars += dt * 55;
    const m = state.mira;
    if (m.tx !== null && !state.dialogue) {
      const dx = m.tx - m.x;
      if (Math.abs(dx) < 6) {
        m.x = m.tx; m.tx = null; m.moving = false;
        if (state.pending) {
          const p = state.pending; state.pending = null;
          m.face = p.hotspot.face;
          interact(p.hotspot, p.verb, p.item);
        }
      } else {
        m.face = dx > 0 ? 1 : -1;
        m.x += Math.sign(dx) * Math.min(Math.abs(dx), 360 * dt);
        m.phase += dt * 11;
        m.moving = true;
      }
    } else m.moving = false;
  }
  draw(t);
  requestAnimationFrame(frame);
}

// ---------- screenshot staging: real states of the real game ----------
function stageShot(name) {
  state.screen = "play";
  state.showTags = true;
  state.elapsed = 214;
  if (name === "cover") {
    state.scene = "dock";
    state.flags = { talkedBram: true, gotMatches: true, crateOpen: true,
                    gotKey: true, gotCan: true };
    state.inventory = ["key", "can"];
    state.mira.x = 430; state.mira.face = -1;
    state.hover = HOTSPOTS.dock.find((h) => h.id === "lighthouseDoor");
    state.mouse = { x: 1212, y: 420 };
    say([{ who: "Bram", text: "The Aurora comes at dawn, Mira — that beacon must burn. Wick, oil, shutters, then fire." }]);
    state.dialogue.chars = 999;
  } else if (name === "boathouse") {
    state.scene = "boathouse";
    state.flags = { talkedBram: true, gotMatches: true, crateOpen: true,
                    gotKey: true, gotCan: true, canFull: true, gotWick: true };
    state.inventory = ["matches", "key", "fullcan", "wick"];
    state.mira.x = 700; state.mira.face = 1;
    state.hover = HOTSPOTS.boathouse.find((h) => h.id === "net");
    state.mouse = { x: 890, y: 450 };
    say("Something metal glints under the fishing net… the crank handle, I'll bet.");
    state.dialogue.chars = 999;
  } else if (name === "lamp") {
    state.scene = "lamp";
    state.flags = { talkedBram: true, gotMatches: true, crateOpen: true,
                    gotKey: true, gotCan: true, canFull: true, gotWick: true,
                    gotCrank: true, doorUnlocked: true, wickIn: true,
                    oilIn: true, crankOn: true, shutterOpen: true };
    state.inventory = ["matches", "key", "can"];
    state.mira.x = 880; state.mira.face = -1;
    state.hover = HOTSPOTS.lamp.find((h) => h.id === "lampGlass");
    state.mouse = { x: 640, y: 250 };
    say("Wick, oil, shutters — all ready. One dry match, and she burns.");
    state.dialogue.chars = 999;
  } else if (name === "end") {
    state.scene = "dock";
    state.flags = { talkedBram: true, gotMatches: true, crateOpen: true,
                    gotKey: true, gotCan: true, canFull: true, gotWick: true,
                    gotCrank: true, doorUnlocked: true, wickIn: true,
                    oilIn: true, crankOn: true, shutterOpen: true,
                    lit: true, polished: true };
    state.inventory = ["matches", "key"];
    state.mira.x = 292; state.mira.face = 1;
    state.screen = "ending";
    state.elapsed = 486; state.clicks = 47; state.hintsUsed = 1;
  }
}

// ---------- headless self-test: plays the whole solution ----------
function runSelfTest() {
  const log = [];
  const check = (name, ok) => log.push((ok ? "PASS " : "FAIL ") + name);
  const clearDialogue = () => { while (state.dialogue) advanceDialogue(); };
  const act = (id, verb, item) => {
    const hs = (HOTSPOTS[state.scene] || []).find((h) => h.id === id);
    if (!hs) { log.push("FAIL missing hotspot " + id + " in " + state.scene); return; }
    state.mira.x = hs.walkTo;
    interact(hs, verb || "use", item || null);
    clearDialogue();
  };
  startGame(true); clearDialogue();
  act("bram", "talk"); check("matches from Bram", hasItem("matches"));
  act("crate"); check("key from crate", hasItem("key"));
  act("bench"); check("oil can from bench", hasItem("can"));
  act("lighthouseDoor", "use", "key"); check("door unlocked", !!state.flags.doorUnlocked);
  act("boathouseDoor"); check("entered boathouse", state.scene === "boathouse");
  act("barrel", "use", "can"); check("can filled", hasItem("fullcan"));
  act("shelf"); check("wick taken", hasItem("wick"));
  act("net"); check("crank taken", hasItem("crank"));
  act("cat", "talk"); check("cat talked", true);
  act("exitDock"); check("back on dock", state.scene === "dock");
  act("lighthouseDoor"); check("entered lamp room", state.scene === "lamp");
  act("lampGlass", "use", "matches"); check("early light refused", !state.flags.lit);
  act("lampGlass", "use", "wick"); check("wick installed", !!state.flags.wickIn);
  act("reservoir", "use", "fullcan"); check("oil poured", !!state.flags.oilIn);
  act("shutterWheel", "use", "crank"); check("crank seated", !!state.flags.crankOn);
  act("shutterWheel"); check("shutters open", !!state.flags.shutterOpen);
  act("lampGlass", "use", "matches"); check("beacon lit", !!state.flags.lit);
  check("ending reached", state.screen === "ending");
  check("all jobs done", jobsDone() === OBJECTIVES.length);
  const verdict = log.every((l) => l.startsWith("PASS")) ? "SELFTEST OK" : "SELFTEST FAILED";
  document.title = verdict;
  const el = document.getElementById("fallback");
  if (el) el.textContent = verdict + " :: " + log.join(" | ");
  console.log(verdict, log.join("\n"));
}

const params = new URLSearchParams(location.search);
if (params.get("shot")) stageShot(params.get("shot"));
requestAnimationFrame(frame);
if (params.get("test")) runSelfTest();
window.__beacon = { state, handleClick, interact, stageShot };
