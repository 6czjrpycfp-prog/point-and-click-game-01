// BEACON AT DAWN — story data: items, hotspots, dialogue, objectives.
// Mira, apprentice keeper, must relight the Gullrock beacon before the
// mail ship Aurora reaches the reef at dawn. One storm, three rooms,
// one chain of small honest jobs.
"use strict";

const ITEMS = {
  key:     { name: "Brass Key",   blurb: "Heavy, warm from the crate straw. It fits the lighthouse door." },
  can:     { name: "Oil Can",     blurb: "An empty lamp-oil can. It rattles when I shake it." },
  fullcan: { name: "Full Oil Can", blurb: "Full of lamp oil now. Careful — no spilling on the stairs." },
  matches: { name: "Dry Matches", blurb: "Bram keeps them in a waxed pouch. Bone dry." },
  wick:    { name: "Spare Wick",  blurb: "A clean cotton wick, trimmed and ready for the lamp." },
  crank:   { name: "Crank Handle", blurb: "The shutter crank. Someone hid it under the fishing net." },
  rag:     { name: "Oil Rag",     blurb: "Smells of paraffin and old summers." },
};

// Hotspot rectangles are in the 1280x720 stage space. walkTo is where Mira
// stands to use the thing; face is the way she turns when she gets there.
const HOTSPOTS = {
  dock: [
    { id: "bram",    label: "Old Bram",        x: 150, y: 300, w: 120, h: 235, walkTo: 330, face: -1 },
    { id: "boat",    label: "Rowboat Gull",    x: 60,  y: 398, w: 300, h: 105, walkTo: 390, face: -1 },
    { id: "crate",   label: "Supply Crate",    x: 470, y: 412, w: 130, h: 95,  walkTo: 520, face: 1 },
    { id: "bench",   label: "Keeper's Bench",  x: 640, y: 416, w: 170, h: 90,  walkTo: 700, face: 1 },
    { id: "cottage", label: "Keeper's Cottage", x: 820, y: 250, w: 210, h: 290, walkTo: 880, face: 1 },
    { id: "boathouseDoor", label: "Boathouse", x: 1045, y: 330, w: 105, h: 210, walkTo: 1065, face: 1 },
    { id: "lighthouseDoor", label: "Lighthouse Door", x: 1160, y: 300, w: 105, h: 245, walkTo: 1150, face: 1 },
    { id: "sea",     label: "The Reef & Sea",  x: 0,   y: 120, w: 430, h: 200, walkTo: 420, face: -1 },
  ],
  boathouse: [
    { id: "barrel",  label: "Oil Barrel",      x: 130, y: 330, w: 150, h: 205, walkTo: 330, face: -1 },
    { id: "shelf",   label: "Supply Shelf",    x: 380, y: 210, w: 330, h: 190, walkTo: 540, face: 1 },
    { id: "net",     label: "Fishing Net",     x: 760, y: 380, w: 260, h: 150, walkTo: 850, face: 1 },
    { id: "cat",     label: "Biscuit the Cat", x: 1060, y: 398, w: 150, h: 105, walkTo: 1030, face: 1 },
    { id: "window",  label: "Storm Window",    x: 820, y: 120, w: 260, h: 190, walkTo: 930, face: 1 },
    { id: "exitDock", label: "Door to the Dock", x: 40, y: 300, w: 80, h: 240, walkTo: 150, face: -1 },
  ],
  lamp: [
    { id: "lampGlass", label: "The Great Lamp", x: 470, y: 112,  w: 340, h: 330, walkTo: 640, face: 1 },
    { id: "reservoir", label: "Oil Reservoir",  x: 520, y: 420, w: 240, h: 95,  walkTo: 600, face: 1 },
    { id: "shutterWheel", label: "Shutter Wheel", x: 900, y: 300, w: 170, h: 220, walkTo: 920, face: 1 },
    { id: "logbook", label: "Keeper's Logbook", x: 180, y: 400, w: 190, h: 110, walkTo: 300, face: -1 },
    { id: "gallery", label: "Gallery Window", x: 60,  y: 110, w: 300, h: 260, walkTo: 300, face: -1 },
    { id: "exitLamp", label: "Stairs Down",   x: 1120, y: 330, w: 120, h: 215, walkTo: 1120, face: 1 },
  ],
};

const SCENE_NAMES = {
  dock: "Gullrock Dock — 4:47 a.m.",
  boathouse: "The Boathouse",
  lamp: "The Lamp Room",
};

// The visible ladder: each step ticks off in the HUD as Mira does the job.
const OBJECTIVES = [
  { id: "talk",    text: "Hear Bram out",            done: (s) => s.flags.talkedBram },
  { id: "key",     text: "Find the lighthouse key",  done: (s) => s.flags.gotKey },
  { id: "oil",     text: "Fill the oil can",         done: (s) => s.flags.canFull || s.flags.oilIn },
  { id: "wick",    text: "Fetch a spare wick",       done: (s) => s.flags.gotWick || s.flags.wickIn },
  { id: "crank",   text: "Recover the crank handle", done: (s) => s.flags.gotCrank || s.flags.crankOn },
  { id: "lamp",    text: "Ready the great lamp",     done: (s) => s.flags.wickIn && s.flags.oilIn && s.flags.shutterOpen },
  { id: "light",   text: "Light the beacon",         done: (s) => s.flags.lit },
];

const HINTS = [
  "Talk to Old Bram by the rowboat. He knows what the night needs.",
  "The supply crate on the dock was never unpacked. Open it.",
  "Take the oil can from the keeper's bench, then fill it at the boathouse barrel.",
  "Spare wicks live on the boathouse supply shelf.",
  "Something glints under the fishing net in the boathouse. Move the net.",
  "Unlock the lighthouse door with the brass key, then ready the lamp: wick, oil, crank.",
  "Strike Bram's dry matches on the great lamp. Dawn is coming.",
  "The beacon burns. Watch the Aurora answer.",
];

const OPENING = [
  { who: "Bram", text: "Mira! The storm took the beacon an hour ago — and the Aurora comes at dawn." },
  { who: "Mira", text: "Then we relight it, Bram. Tell me what the lamp needs." },
  { who: "Bram", text: "A key, oil, a fresh wick, and the crank for the shutters. Start with that crate." },
];

const ENDING = [
  { who: "Mira", text: "There. Burn bright, old girl. Show her the way home." },
  { who: "Bram", text: "Hear that horn? The Aurora sees us. You kept the light, keeper." },
];
