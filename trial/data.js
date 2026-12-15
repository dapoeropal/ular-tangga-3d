// =========================================================================
// DATA.JS FULL — 12 ARENA 3D, 4 LEVEL, 45 KARAKTER (+5 HOT WHEELS),
// FIX WARNA POKEMON/MOBIL/NAGA/HEWAN, SFX & EFEK PARTIKEL
// =========================================================================
const TILE_SIZE = 2.0;
const BOARD_SIZE = TILE_SIZE * 10;

// Global Three.js & State Game
let scene = null, camera = null, renderer = null, controls = null;
let ambientLight = null, hemiLight = null, dirLight = null;

let worldGroup = new THREE.Group();
let boardGroup = new THREE.Group();
let laddersGroup = new THREE.Group();
let snakesGroup = new THREE.Group();
let mysteryBoxGroup = new THREE.Group();

let trophyGroup = null;
let shakerGroup = null, shakerLid = null;
let diceMeshes = [], diceLandingRings = [];

let LADDERS = [], SNAKES = [];
let LADDER_MAP = {}, SNAKE_MAP = {};
let ladderPaths = {}, snakeCurves = {};
let mysteryBoxes = [];
let players = [];

let currentThemeId = 'kota';
let currentLevelId = 'mudah';
let currentPlayerIdx = 0;
let setupPlayerCount = 2;

let isAnimating = false, isGameOver = false, isShakingDice = false;
let autoCamera = true, isCameraLerping = false, isChaseCam = false;
let cameraTargetPos = new THREE.Vector3();
let controlsTargetPos = new THREE.Vector3();
let targetFov = 45;
let screenShake = 0;

let clock = new THREE.Clock();
let floatingObjects = [], orbitObjects = [], ambientParticles = [], dragonsList = [];
let particles = [], fireParticles = [], effectRings = [], confettiPieces = [];

// =========================================================================
// 12 TEMA ARENA 3D
// =========================================================================
const THEME_ORDER = [
  'kota', 'konoha', 'bikinibottom', 'balap',
  'laut', 'pantai', 'purba', 'naga',
  'taman', 'permen', 'salju', 'angkasa'
];

const THEMES = {
  kota: {
    id: 'kota',
    name: 'Kota Pahlawan',
    icon: '🏙️',
    desc: 'Metropolis gedung kaca neon & jalan layang nanjak-turun',
    cardBg: 'from-slate-800 via-blue-700 to-cyan-500',
    tags: ['🏙️ Gedung Neon', '🛣️ Jalan Layang', '🚁 Drone'],
    skyHex: 0x0f172a, fogHex: 0x1e293b,
    ambientColor: 0xbae6fd, ambientGround: 0x1e293b,
    dirColor: 0xe0f2fe, dirIntensity: 0.92,
    islandHex: 0x1e293b, dirtHex: 0x0f172a, frameHex: 0x38bdf8,
    tilePalette: ['#1e293b', '#334155', '#1d4ed8', '#0f766e'],
    tileText: '#ffffff',
    ladderRail: 0x38bdf8, ladderRung: 0xfef08a,
    snakePalettes: [['#ef4444', '#991b1b'], ['#a855f7', '#581c87'], ['#f97316', '#9a3412'], ['#10b981', '#065f46']]
  },
  konoha: {
    id: 'konoha',
    name: 'Desa Konoha',
    icon: '🍥',
    desc: 'Tebing Hokage, lembah sungai, gerbang Torii & sakura gugur',
    cardBg: 'from-orange-500 via-amber-500 to-emerald-500',
    tags: ['🗿 Tebing Hokage', '🌸 Sakura', '⛩️ Torii'],
    isNew: true,
    skyHex: 0x60a5fa, fogHex: 0xbae6fd,
    ambientColor: 0xffffff, ambientGround: 0x86efac,
    dirColor: 0xfffbeb, dirIntensity: 0.92,
    islandHex: 0x22c55e, dirtHex: 0x78350f, frameHex: 0xb91c1c,
    tilePalette: ['#fef3c7', '#bbf7d0', '#fde68a', '#fbcfe8'],
    tileText: '#1e293b',
    ladderRail: 0xb45309, ladderRung: 0xfde68a,
    snakePalettes: [['#7c3aed', '#4c1d95'], ['#16a34a', '#14532d'], ['#ea580c', '#9a3412'], ['#0284c7', '#0c4a6e']]
  },
  bikinibottom: {
    id: 'bikinibottom',
    name: 'Bikini Bottom',
    icon: '🍍',
    desc: 'Rumah Nanas, Krusty Krab, ubur-ubur & bukit pasir bawah laut',
    cardBg: 'from-cyan-500 via-teal-500 to-amber-400',
    tags: ['🍍 Rumah Nanas', '🍔 Krusty Krab', '🫧 Gelembung'],
    isNew: true,
    skyHex: 0x22d3ee, fogHex: 0x67e8f9,
    ambientColor: 0xe0f2fe, ambientGround: 0xfde68a,
    dirColor: 0xfffbeb, dirIntensity: 0.90,
    islandHex: 0xf59e0b, dirtHex: 0xb45309, frameHex: 0xf97316,
    tilePalette: ['#fef08a', '#bae6fd', '#fbcfe8', '#a7f3d0'],
    tileText: '#0f172a',
    ladderRail: 0xf97316, ladderRung: 0xfef08a,
    snakePalettes: [['#ec4899', '#9d174d'], ['#8b5cf6', '#4c1d95'], ['#059669', '#064e3b'], ['#f59e0b', '#b45309']]
  },
  balap: {
    id: 'balap',
    name: 'Sirkuit Balap',
    icon: '🏁',
    desc: 'Sirkuit roller-coaster naik-turun, tribun penonton & balon udara',
    cardBg: 'from-red-600 via-orange-500 to-amber-400',
    tags: ['🏎️ Drift Track', '🏁 Tribun', '🎈 Balon Udara'],
    skyHex: 0x38bdf8, fogHex: 0xbae6fd,
    ambientColor: 0xffffff, ambientGround: 0x4ade80,
    dirColor: 0xfffbeb, dirIntensity: 0.92,
    islandHex: 0x22c55e, dirtHex: 0x78350f, frameHex: 0xef4444,
    tilePalette: ['#334155', '#475569', '#1e293b', '#64748b'],
    tileText: '#ffffff',
    ladderRail: 0xef4444, ladderRung: 0xffffff,
    snakePalettes: [['#facc15', '#a16207'], ['#38bdf8', '#0369a1'], ['#f43f5e', '#9f1239'], ['#4ade80', '#15803d']]
  },
  laut: {
    id: 'laut',
    name: 'Bawah Laut',
    icon: '🐠',
    desc: 'Spiral keong Atlantis, karang warna-warni, kerang mutiara & peti emas',
    cardBg: 'from-blue-700 via-cyan-600 to-teal-400',
    tags: ['🌀 Spiral Atlantis', '🐚 Kerang Mutiara', '💰 Harta Karun'],
    skyHex: 0x0369a1, fogHex: 0x0e7490,
    ambientColor: 0xbae6fd, ambientGround: 0x0e7490,
    dirColor: 0xe0f2fe, dirIntensity: 0.90,
    islandHex: 0x0e7490, dirtHex: 0x082f49, frameHex: 0x38bdf8,
    tilePalette: ['#0284c7', '#0369a1', '#0891b2', '#0d9488'],
    tileText: '#ffffff',
    ladderRail: 0xfacc15, ladderRung: 0xe0f2fe,
    snakePalettes: [['#f43f5e', '#9f1239'], ['#f97316', '#9a3412'], ['#c084fc', '#6b21a8'], ['#fde047', '#ca8a04']]
  },
  pantai: {
    id: 'pantai',
    name: 'Pantai Tropis',
    icon: '🏝️',
    desc: 'Laguna biru, pohon kelapa, payung pantai, mercusuar & kapal layar',
    cardBg: 'from-sky-400 via-cyan-400 to-amber-300',
    tags: ['🌴 Kelapa', '🏖️ Payung', '⛵ Kapal Layar'],
    skyHex: 0x38bdf8, fogHex: 0xe0f2fe,
    ambientColor: 0xffffff, ambientGround: 0xfef08a,
    dirColor: 0xfffbeb, dirIntensity: 0.92,
    islandHex: 0xfde047, dirtHex: 0xb45309, frameHex: 0xd97706,
    tilePalette: ['#fef9c3', '#bae6fd', '#fed7aa', '#bbf7d0'],
    tileText: '#1e293b',
    ladderRail: 0xb45309, ladderRung: 0xfef3c7,
    snakePalettes: [['#0ea5e9', '#0369a1'], ['#f97316', '#9a3412'], ['#ec4899', '#9d174d'], ['#10b981', '#047857']]
  },
  purba: {
    id: 'purba',
    name: 'Hutan Purba',
    icon: '🌋',
    desc: 'Lembah gunung berapi, fosil tulang raksasa & sarang telur dino',
    cardBg: 'from-emerald-800 via-lime-700 to-orange-600',
    tags: ['🌋 Gunung Berapi', '🦴 Fosil Dino', '🥚 Telur'],
    skyHex: 0x14532d, fogHex: 0x365314,
    ambientColor: 0xd9f99d, ambientGround: 0x3f6212,
    dirColor: 0xfef08a, dirIntensity: 0.92,
    islandHex: 0x3f6212, dirtHex: 0x292524, frameHex: 0x65a30d,
    tilePalette: ['#3f6212', '#4d7c0f', '#57534e', '#44403c'],
    tileText: '#ffffff',
    ladderRail: 0xa16207, ladderRung: 0xfde68a,
    snakePalettes: [['#f97316', '#9a3412'], ['#84cc16', '#3f6212'], ['#ef4444', '#7f1d1d'], ['#eab308', '#854d0e']]
  },
  naga: {
    id: 'naga',
    name: 'Kerajaan Naga',
    icon: '🐉',
    desc: 'Spiral tebing magma, jurang lahar menyala, obor api & 4 naga hidup',
    cardBg: 'from-red-800 via-orange-600 to-amber-500',
    tags: ['🔥 Jurang Lahar', '🐉 4 Naga Api', '🌀 Spiral'],
    skyHex: 0x450a0a, fogHex: 0x7c2d12,
    ambientColor: 0xfed7aa, ambientGround: 0x450a0a,
    dirColor: 0xffedd5, dirIntensity: 0.95,
    islandHex: 0x292524, dirtHex: 0x1c1917, frameHex: 0xf97316,
    tilePalette: ['#450a0a', '#7c2d12', '#292524', '#57534e'],
    tileText: '#ffffff',
    ladderRail: 0xfacc15, ladderRung: 0xf97316,
    snakePalettes: [['#f97316', '#9a3412'], ['#a855f7', '#581c87'], ['#facc15', '#a16207'], ['#10b981', '#065f46']]
  },
  taman: {
    id: 'taman',
    name: 'Taman Ceria',
    icon: '🌻',
    desc: 'Spiral bukit hijau, air mancur taman, pepohonan & kebun bunga',
    cardBg: 'from-emerald-400 via-green-500 to-lime-400',
    tags: ['⛲ Air Mancur', '🌺 Bunga', '🌀 Spiral'],
    skyHex: 0x7dd3fc, fogHex: 0xe0f2fe,
    ambientColor: 0xffffff, ambientGround: 0x86efac,
    dirColor: 0xfffbeb, dirIntensity: 0.90,
    islandHex: 0x4ade80, dirtHex: 0x78350f, frameHex: 0x16a34a,
    tilePalette: ['#dcfce7', '#fef9c3', '#dbeafe', '#fce7f3'],
    tileText: '#14532d',
    ladderRail: 0xd97706, ladderRung: 0xfef08a,
    snakePalettes: [['#ef4444', '#991b1b'], ['#8b5cf6', '#5b21b6'], ['#f97316', '#c2410c'], ['#0ea5e9', '#0369a1']]
  },
  permen: {
    id: 'permen',
    name: 'Dunia Permen',
    icon: '🍭',
    desc: 'Turun dari bukit kue ke lembah permen, donat raksasa & cupcake',
    cardBg: 'from-pink-500 via-fuchsia-400 to-amber-300',
    tags: ['🍩 Donat', '🧁 Cupcake', '🍭 Lolipop'],
    skyHex: 0xfbcfe8, fogHex: 0xfce7f3,
    ambientColor: 0xffffff, ambientGround: 0xf9a8d4,
    dirColor: 0xfffbeb, dirIntensity: 0.90,
    islandHex: 0xf9a8d4, dirtHex: 0xdb2777, frameHex: 0xec4899,
    tilePalette: ['#fce7f3', '#fef3c7', '#e0f2fe', '#dcfce7'],
    tileText: '#831843',
    ladderRail: 0xec4899, ladderRung: 0xffffff,
    snakePalettes: [['#f43f5e', '#9f1239'], ['#a855f7', '#6b21a8'], ['#06b6d4', '#0e7490'], ['#f59e0b', '#b45309']]
  },
  salju: {
    id: 'salju',
    name: 'Kerajaan Salju',
    icon: '❄️',
    desc: 'Jalur ski pegunungan es, kastil kristal, igloo & manusia salju',
    cardBg: 'from-sky-400 via-blue-400 to-indigo-400',
    tags: ['🏰 Kastil Es', '⛄ Snowman', '❄️ Hujan Salju'],
    skyHex: 0xbae6fd, fogHex: 0xe0f2fe,
    ambientColor: 0xffffff, ambientGround: 0xbae6fd,
    dirColor: 0xffffff, dirIntensity: 0.90,
    islandHex: 0xe0f2fe, dirtHex: 0x64748b, frameHex: 0x0284c7,
    tilePalette: ['#f0f9ff', '#e0f2fe', '#bae6fd', '#dbeafe'],
    tileText: '#0c4a6e',
    ladderRail: 0x0284c7, ladderRung: 0xffffff,
    snakePalettes: [['#6366f1', '#312e81'], ['#ec4899', '#9d174d'], ['#0d9488', '#115e59'], ['#f97316', '#9a3412']]
  },
  angkasa: {
    id: 'angkasa',
    name: 'Luar Angkasa',
    icon: '🚀',
    desc: 'Spiral nebula melayang, planet Saturnus, roket & armada UFO',
    cardBg: 'from-indigo-900 via-purple-700 to-cyan-500',
    tags: ['🪐 Saturnus', '🛸 UFO', '🚀 Roket'],
    skyHex: 0x020617, fogHex: 0x1e1b4b,
    ambientColor: 0xc4b5fd, ambientGround: 0x1e1b4b,
    dirColor: 0xe0f2fe, dirIntensity: 0.95,
    islandHex: 0x1e1b4b, dirtHex: 0x0f172a, frameHex: 0x22d3ee,
    tilePalette: ['#312e81', '#1e1b4b', '#4c1d95', '#1e3a8a'],
    tileText: '#ffffff',
    ladderRail: 0x22d3ee, ladderRung: 0xfef08a,
    snakePalettes: [['#e879f9', '#86198f'], ['#38bdf8', '#075985'], ['#a3e635', '#3f6212'], ['#fb923c', '#9a3412']]
  }
};

// =========================================================================
// 4 LEVEL TANTANGAN
// =========================================================================
const LEVEL_ORDER = ['mudah', 'sedang', 'susah', 'ekstrem'];

const LEVELS = {
  mudah: {
    id: 'mudah', num: 1, name: 'Mudah', icon: '🌱',
    desc: 'Banyak tangga, ular santai',
    ladderCount: 7, snakeCount: 4, mysteryCount: 8,
    badgeClass: 'bg-emerald-100 text-emerald-800',
    btnClass: 'from-emerald-400 to-green-500 text-white'
  },
  sedang: {
    id: 'sedang', num: 2, name: 'Sedang', icon: '🔥',
    desc: 'Seimbang & seru',
    ladderCount: 6, snakeCount: 5, mysteryCount: 7,
    badgeClass: 'bg-amber-100 text-amber-900',
    btnClass: 'from-amber-400 to-orange-500 text-white'
  },
  susah: {
    id: 'susah', num: 3, name: 'Susah', icon: '⚡',
    desc: '2 Ular Bos di dekat Finish',
    ladderCount: 5, snakeCount: 7, mysteryCount: 6,
    badgeClass: 'bg-orange-100 text-orange-900',
    btnClass: 'from-orange-500 to-red-500 text-white'
  },
  ekstrem: {
    id: 'ekstrem', num: 4, name: 'Ekstrem', icon: '💀',
    desc: 'Ular Bos raksasa 98 → 5!',
    ladderCount: 4, snakeCount: 9, mysteryCount: 5,
    badgeClass: 'bg-rose-100 text-rose-900',
    btnClass: 'from-rose-600 to-purple-700 text-white'
  }
};

function setActiveLevel(levelId) {
  if (LEVELS[levelId]) currentLevelId = levelId;
}

// Helper agar semua nama properti warna yang dibaca characters.js selalu terisi!
function makeCharColors(mainHex, accentHex, bellyHex = null) {
  const sec = accentHex !== undefined ? accentHex : mainHex;
  const bel = bellyHex !== null ? bellyHex : sec;
  return {
    color: mainHex,
    hex: mainHex,
    colorHex: mainHex,
    bodyHex: mainHex,
    bodyColor: mainHex,
    mainHex: mainHex,
    primaryHex: mainHex,
    accent: sec,
    accentColor: sec,
    accentHex: sec,
    secondaryHex: sec,
    trimHex: sec,
    stripeHex: sec,
    wingHex: sec,
    earHex: sec,
    bellyHex: bel,
    bellyColor: bel
  };
}

// =========================================================================
// 45 KARAKTER 3D (MOBIL, HEWAN, NAGA, GUGU, POKEMON, AVENGERS, NARUTO, SPONGEBOB, HOT WHEELS)
// =========================================================================
const CHARACTERS = [
  // 0–4: 5 Mobil Balap
  { id: 'car_red', label: 'Ferrari Merah', defaultName: 'Merah', evoLabel: 'Hyper Red GT', emoji: '🏎️', isCar: true, ...makeCharColors(0xef4444, 0xfacc15, 0x1e293b), bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-300', turnBorder: 'border-red-500' },
  { id: 'car_blue', label: 'Turbo Biru', defaultName: 'Biru', evoLabel: 'Blue Nitro X', emoji: '🚙', isCar: true, ...makeCharColors(0x3b82f6, 0x38bdf8, 0x1e293b), bg: 'bg-blue-200', cardClass: 'bg-blue-50 border-blue-300', turnBorder: 'border-blue-500' },
  { id: 'car_yellow', label: 'Bumble Kuning', defaultName: 'Kuning', evoLabel: 'Gold Racer V12', emoji: '🚕', isCar: true, ...makeCharColors(0xfacc15, 0x0f172a, 0x1e293b), bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-300', turnBorder: 'border-yellow-500' },
  { id: 'car_green', label: 'Drift Hijau', defaultName: 'Hijau', evoLabel: 'Emerald Drift', emoji: '🚗', isCar: true, ...makeCharColors(0x22c55e, 0xffffff, 0x1e293b), bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-300', turnBorder: 'border-emerald-500' },
  { id: 'car_purple', label: 'Phantom Ungu', defaultName: 'Ungu', evoLabel: 'Phantom Cyber', emoji: '🚘', isCar: true, ...makeCharColors(0xa855f7, 0x22d3ee, 0x1e293b), bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-300', turnBorder: 'border-purple-500' },

  // 5–9: 5 Hewan Chibi
  { id: 'cat', label: 'Kucing Oren', defaultName: 'Meong', evoLabel: 'Super Kucing Emas', emoji: '🐱', isAnimal: true, ...makeCharColors(0xf97316, 0xffedd5, 0xfef3c7), bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-300', turnBorder: 'border-orange-500' },
  { id: 'bunny', label: 'Kelinci Pink', defaultName: 'Mochi', evoLabel: 'Starlight Bunny', emoji: '🐰', isAnimal: true, ...makeCharColors(0xf472b6, 0xfbcfe8, 0xffffff), bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-300', turnBorder: 'border-pink-500' },
  { id: 'panda', label: 'Panda Chibi', defaultName: 'Panda', evoLabel: 'Kungfu Panda', emoji: '🐼', isAnimal: true, ...makeCharColors(0xf8fafc, 0x1e293b, 0xffffff), bg: 'bg-slate-200', cardClass: 'bg-slate-50 border-slate-300', turnBorder: 'border-slate-500' },
  { id: 'fox', label: 'Rubah Ceria', defaultName: 'Rubah', evoLabel: 'Nine-Tail Fox', emoji: '🦊', isAnimal: true, ...makeCharColors(0xea580c, 0xfef3c7, 0xfff7ed), bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-500' },
  { id: 'bear', label: 'Beruang Madu', defaultName: 'Bobo', evoLabel: 'King Grizzly', emoji: '🐻', isAnimal: true, ...makeCharColors(0x92400e, 0xfde68a, 0xfef3c7), bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-400', turnBorder: 'border-amber-600' },

  // 10–14: 5 Naga 3D
  { id: 'dragon_fire', label: 'Naga Api', defaultName: 'Draco', evoLabel: 'Inferno Dragon', emoji: '🐉', isDragon: true, ...makeCharColors(0xdc2626, 0xfacc15, 0xfde047), bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-300', turnBorder: 'border-red-600' },
  { id: 'dragon_ice', label: 'Naga Es', defaultName: 'Frost', evoLabel: 'Glacier Dragon', emoji: '🐲', isDragon: true, ...makeCharColors(0x0ea5e9, 0xbae6fd, 0xe0f2fe), bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-300', turnBorder: 'border-sky-500' },
  { id: 'dragon_gold', label: 'Naga Emas', defaultName: 'Aurelia', evoLabel: 'Solar Emperor Dragon', emoji: '✨', isDragon: true, ...makeCharColors(0xeab308, 0xfef08a, 0xfffbeb), bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-400', turnBorder: 'border-yellow-500' },
  { id: 'dragon_emerald', label: 'Naga Zamrud', defaultName: 'Verde', evoLabel: 'Emerald Sky Dragon', emoji: '🦎', isDragon: true, ...makeCharColors(0x16a34a, 0x86efac, 0xdcfce7), bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-300', turnBorder: 'border-emerald-500' },
  { id: 'dragon_shadow', label: 'Naga Bayangan', defaultName: 'Shadow', evoLabel: 'Night Fury Alpha', emoji: '🦇', isDragon: true, ...makeCharColors(0x581c87, 0xc084fc, 0x9333ea), bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-400', turnBorder: 'border-purple-600' },

  // 15–19: 5 GuGu Gaga 3D
  { id: 'gugu_classic', label: 'GuGu Klasik', defaultName: 'GuGu', evoLabel: 'Super GuGu Snow', emoji: '🐧', isGugu: true, ...makeCharColors(0x1e293b, 0x38bdf8, 0xf8fafc), bg: 'bg-slate-200', cardClass: 'bg-slate-50 border-slate-300', turnBorder: 'border-slate-600' },
  { id: 'gugu_pink', label: 'Gaga Pink', defaultName: 'Gaga', evoLabel: 'Princess Gaga', emoji: '🎀', isGugu: true, ...makeCharColors(0xec4899, 0xfbcfe8, 0xfff1f2), bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-300', turnBorder: 'border-pink-500' },
  { id: 'gugu_sky', label: 'GuGu Biru', defaultName: 'Bubu', evoLabel: 'Frost Rider GuGu', emoji: '❄️', isGugu: true, ...makeCharColors(0x0284c7, 0xbae6fd, 0xf0f9ff), bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-300', turnBorder: 'border-sky-500' },
  { id: 'gugu_gold', label: 'GuGu Emas', defaultName: 'Gogo', evoLabel: 'King GuGu Gold', emoji: '👑', isGugu: true, ...makeCharColors(0xf59e0b, 0xfef08a, 0xfffbeb), bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-500' },
  { id: 'gugu_ninja', label: 'GuGu Ninja', defaultName: 'Kuro', evoLabel: 'Shadow GuGu', emoji: '🥷', isGugu: true, ...makeCharColors(0x0f172a, 0xef4444, 0x334155), bg: 'bg-indigo-200', cardClass: 'bg-indigo-50 border-indigo-300', turnBorder: 'border-indigo-600' },

  // 20–24: 5 Pokémon 3D
  { id: 'pikachu', label: 'Pikachu', defaultName: 'Pikachu', evoLabel: 'Raichu Petir', emoji: '⚡', isPokemon: true, ...makeCharColors(0xfacc15, 0xef4444, 0xfef08a), bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-400', turnBorder: 'border-yellow-500' },
  { id: 'charmander', label: 'Charmander', defaultName: 'Charmander', evoLabel: 'Charizard Sayap Api', emoji: '🔥', isPokemon: true, ...makeCharColors(0xf97316, 0xfef08a, 0xfde68a), bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-400', turnBorder: 'border-orange-500' },
  { id: 'squirtle', label: 'Squirtle', defaultName: 'Squirtle', evoLabel: 'Blastoise Meriam', emoji: '💧', isPokemon: true, ...makeCharColors(0x38bdf8, 0xb45309, 0xfde68a), bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-400', turnBorder: 'border-sky-500' },
  { id: 'bulbasaur', label: 'Bulbasaur', defaultName: 'Bulbasaur', evoLabel: 'Venusaur Bunga', emoji: '🌿', isPokemon: true, ...makeCharColors(0x2dd4bf, 0x15803d, 0x22c55e), bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-400', turnBorder: 'border-emerald-500' },
  { id: 'eevee', label: 'Eevee', defaultName: 'Eevee', evoLabel: 'Sylveon Cahaya', emoji: '🦊', isPokemon: true, ...makeCharColors(0xb45309, 0xfef3c7, 0xfffbeb), bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-500' },

  // 25–29: 5 Avengers 3D
  { id: 'ironman', label: 'Iron Man', defaultName: 'Iron Man', evoLabel: 'Iron Man Mark 85 Nano-Wings', emoji: '🦾', isAvenger: true, ...makeCharColors(0xdc2626, 0xfacc15, 0x38bdf8), bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-400', turnBorder: 'border-red-600' },
  { id: 'cap', label: 'Captain America', defaultName: 'Cap', evoLabel: 'Captain Worthy Mjolnir', emoji: '🛡️', isAvenger: true, ...makeCharColors(0x1d4ed8, 0xef4444, 0xffffff), bg: 'bg-blue-200', cardClass: 'bg-blue-50 border-blue-400', turnBorder: 'border-blue-600' },
  { id: 'thor', label: 'Thor', defaultName: 'Thor', evoLabel: 'Thor Stormbreaker', emoji: '🔨', isAvenger: true, ...makeCharColors(0x334155, 0xdc2626, 0x38bdf8), bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-400', turnBorder: 'border-sky-600' },
  { id: 'spiderman', label: 'Spider-Man', defaultName: 'Spidey', evoLabel: 'Iron Spider', emoji: '🕷️', isAvenger: true, ...makeCharColors(0xe11d48, 0x1d4ed8, 0xffffff), bg: 'bg-rose-200', cardClass: 'bg-rose-50 border-rose-400', turnBorder: 'border-rose-600' },
  { id: 'hulk', label: 'Hulk', defaultName: 'Hulk', evoLabel: 'World Breaker Hulk', emoji: '💚', isAvenger: true, ...makeCharColors(0x16a34a, 0x7c3aed, 0x22c55e), bg: 'bg-green-200', cardClass: 'bg-green-50 border-green-400', turnBorder: 'border-green-600' },

  // 30–34: 5 Ninja Konoha (Naruto)
  { id: 'naruto', label: 'Naruto Uzumaki', defaultName: 'Naruto', evoLabel: 'Naruto Kurama Sage Mode', emoji: '🍥', isNaruto: true, ...makeCharColors(0xf97316, 0xfacc15, 0x1e293b), bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-400', turnBorder: 'border-orange-500' },
  { id: 'sasuke', label: 'Sasuke Uchiha', defaultName: 'Sasuke', evoLabel: 'Sasuke Susanoo Rinnegan', emoji: '⚡', isNaruto: true, ...makeCharColors(0x312e81, 0xa855f7, 0xe2e8f0), bg: 'bg-indigo-200', cardClass: 'bg-indigo-50 border-indigo-400', turnBorder: 'border-indigo-600' },
  { id: 'sakura', label: 'Sakura Haruno', defaultName: 'Sakura', evoLabel: 'Sakura Byakugou', emoji: '🌸', isNaruto: true, ...makeCharColors(0xf472b6, 0xe11d48, 0xfce7f3), bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-400', turnBorder: 'border-pink-500' },
  { id: 'kakashi', label: 'Kakashi Hatake', defaultName: 'Kakashi', evoLabel: 'Kakashi Double Sharingan', emoji: '🥷', isNaruto: true, ...makeCharColors(0x15803d, 0x94a3b8, 0x1e293b), bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-400', turnBorder: 'border-emerald-600' },
  { id: 'hinata', label: 'Hinata Hyuga', defaultName: 'Hinata', evoLabel: 'Hinata Twin Lion Fists', emoji: '🔮', isNaruto: true, ...makeCharColors(0x6366f1, 0xc4b5fd, 0xf5f3ff), bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-400', turnBorder: 'border-purple-500' },

  // 35–39: 5 Karakter Bikini Bottom (SpongeBob)
  { id: 'spongebob', label: 'SpongeBob', defaultName: 'SpongeBob', evoLabel: 'Super Goofy Goober', emoji: '🧽', isSpongebob: true, ...makeCharColors(0xfacc15, 0x92400e, 0xffffff), bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-400', turnBorder: 'border-yellow-500' },
  { id: 'patrick', label: 'Patrick Star', defaultName: 'Patrick', evoLabel: 'Elastic Waistband', emoji: '⭐', isSpongebob: true, ...makeCharColors(0xf472b6, 0x84cc16, 0xa855f7), bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-400', turnBorder: 'border-pink-500' },
  { id: 'squidward', label: 'Squidward', defaultName: 'Squidward', evoLabel: 'Handsome Squidward', emoji: '🐙', isSpongebob: true, ...makeCharColors(0x2dd4bf, 0x92400e, 0x99f6e4), bg: 'bg-teal-200', cardClass: 'bg-teal-50 border-teal-400', turnBorder: 'border-teal-500' },
  { id: 'mrkrabs', label: 'Mr. Krabs', defaultName: 'Mr. Krabs', evoLabel: 'Golden Dollar Krabs', emoji: '🦀', isSpongebob: true, ...makeCharColors(0xdc2626, 0x38bdf8, 0x1e3a8a), bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-400', turnBorder: 'border-red-600' },
  { id: 'sandy', label: 'Sandy Cheeks', defaultName: 'Sandy', evoLabel: 'Karate Master Sandy', emoji: '🐿️', isSpongebob: true, ...makeCharColors(0xd97706, 0xf8fafc, 0xfef3c7), bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-400', turnBorder: 'border-amber-500' },

  // 40–44: 5 Mobil Hot Wheels 3D
  { id: 'hw_twinmill', label: 'Twin Mill Flame', defaultName: 'Twin Mill', evoLabel: 'Twin Mill Gold Supercharged', emoji: '🔥', isCar: true, isHotWheels: true, ...makeCharColors(0xf97316, 0xfacc15, 0x1e293b), bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-300', turnBorder: 'border-orange-500' },
  { id: 'hw_boneshaker', label: 'Bone Shaker Rod', defaultName: 'Bone Shaker', evoLabel: 'Bone Shaker Hellfire', emoji: '💀', isCar: true, isHotWheels: true, ...makeCharColors(0xdc2626, 0x1e293b, 0x0f172a), bg: 'bg-rose-200', cardClass: 'bg-slate-100 border-rose-400', turnBorder: 'border-red-600' },
  { id: 'hw_shark', label: 'Sharkruiser Jaw', defaultName: 'Sharkruiser', evoLabel: 'Megalodon Turbo', emoji: '🦈', isCar: true, isHotWheels: true, ...makeCharColors(0x0284c7, 0x38bdf8, 0xe0f2fe), bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-400', turnBorder: 'border-sky-500' },
  { id: 'hw_deora', label: 'Deora II Wave', defaultName: 'Deora II', evoLabel: 'Deora II Hydro Jet', emoji: '🏄', isCar: true, isHotWheels: true, ...makeCharColors(0x06b6d4, 0xfacc15, 0xe0f2fe), bg: 'bg-cyan-200', cardClass: 'bg-cyan-50 border-cyan-400', turnBorder: 'border-cyan-500' },
  { id: 'hw_cyber', label: 'Nitro Cyber X', defaultName: 'Nitro Cyber', evoLabel: 'Hyper Cyber Overdrive', emoji: '⚡', isCar: true, isHotWheels: true, ...makeCharColors(0x9333ea, 0x22d3ee, 0x1e1b4b), bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-400', turnBorder: 'border-purple-500' }
];

const DEFAULT_NAMES_SET = new Set(CHARACTERS.map(c => c.defaultName));

let setupPlayersConfig = [
  { name: 'Naruto', charIndex: 30, isBot: false },
  { name: 'Twin Mill', charIndex: 40, isBot: true },
  { name: 'Iron Man', charIndex: 25, isBot: true },
  { name: 'Pikachu', charIndex: 20, isBot: true },
  { name: 'SpongeBob', charIndex: 35, isBot: true }
];

// =========================================================================
// WEB AUDIO SYNTHESIZER (SFX GAME)
// =========================================================================
window.sfx = {
  muted: false,
  ctx: null,
  _getCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  playTone(freq = 440, dur = 0.12, type = 'sine', vol = 0.14, endFreq = null) {
    if (this.muted) return;
    try {
      const ctx = this._getCtx(); if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + dur);
    } catch (e) {}
  },
  playClick() { this.playTone(640, 0.06, 'triangle', 0.12, 880); },
  playHop() { this.playTone(320, 0.11, 'sine', 0.13, 640); },
  playCarNos() { this.playTone(150, 0.18, 'sawtooth', 0.09, 420); },
  playSnowSlide() { this.playTone(520, 0.14, 'triangle', 0.08, 280); },
  playDragonFly() { this.playTone(180, 0.22, 'triangle', 0.11, 290); },
  playRepulsor() { this.playTone(880, 0.16, 'sawtooth', 0.08, 320); },
  playThunder() { this.playTone(140, 0.28, 'sawtooth', 0.14, 48); },
  playWebZip() { this.playTone(720, 0.13, 'sine', 0.10, 1240); },
  playHulkSmash() { this.playTone(120, 0.28, 'square', 0.16, 36); },
  playPokemonStep() { this.playTone(460, 0.10, 'triangle', 0.12, 760); },
  playClash() { this.playTone(260, 0.14, 'sawtooth', 0.15, 95); },
  playRasengan() { this.playTone(380, 0.25, 'sine', 0.14, 980); },
  playChargeUp() { this.playTone(240, 0.28, 'triangle', 0.13, 740); },
  playShockwave() { this.playTone(190, 0.22, 'sawtooth', 0.14, 55); },
  playGubrak() { this.playTone(135, 0.24, 'square', 0.15, 42); },
  playStartled() { this.playTone(620, 0.18, 'sawtooth', 0.12, 240); },
  playSlideWhistle() { this.playTone(840, 0.42, 'sine', 0.13, 180); },
  playSpeedRing(idx = 0) { this.playTone(520 + idx * 120, 0.14, 'triangle', 0.13, 780 + idx * 140); },
  playEvolution() {
    [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.playTone(f, 0.18, 'triangle', 0.14), i * 110));
  },
  playBonusSix() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.14, 'sine', 0.13), i * 85));
  },
  playWin() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.20, 'triangle', 0.15), i * 130));
  },
  playCupSnap() { this.playTone(280, 0.08, 'triangle', 0.13, 140); },
  playDiceRattle() { this.playTone(420 + Math.random() * 240, 0.045, 'square', 0.06, 220); },
  playDiceBounce(intensity = 1.0) { this.playTone(220 + intensity * 140, 0.07, 'triangle', 0.12 * intensity, 90); }
};

// =========================================================================
// EFEK PARTIKEL & GELOMBANG 3D
// =========================================================================
window.spawnBurstParticles = function (pos, type = 'ladder', count = 16) {
  if (!scene || !pos) return;
  const palettes = {
    ladder: [0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6],
    snake:  [0xc084fc, 0xf43f5e, 0xfacc15],
    dust:   [0xfef3c7, 0xe2e8f0, 0xd6d3d1],
    gamma:  [0x4ade80, 0x22c55e, 0xfef08a]
  };
  const cols = palettes[type] || palettes.ladder;
  const geo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 1 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos.x, pos.y + 0.35, pos.z);
    const a = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 3.2;
    m.userData = {
      vel: new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 3.4, Math.sin(a) * spd),
      life: 1.0,
      decay: 1.4 + Math.random() * 0.8
    };
    scene.add(m);
    particles.push(m);
  }
};

window.spawnShockwaveRing = function (pos, colorHex = 0xfacc15, maxScale = 3.0, maxAge = 0.5) {
  if (!scene || !pos) return;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, pos.y + 0.08, pos.z);
  ring.userData = { age: 0, maxAge, maxScale };
  scene.add(ring);
  effectRings.push(ring);
};

window.spawnSpeedRing = function (pos, dirVec, colorHex = 0x38bdf8) {
  if (!scene || !pos) return;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.05, 8, 22),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
  );
  ring.position.copy(pos);
  if (dirVec && dirVec.lengthSq() > 0.001) {
    ring.lookAt(pos.clone().add(dirVec));
  }
  ring.userData = { age: 0, maxAge: 0.48, maxScale: 2.2 };
  scene.add(ring);
  effectRings.push(ring);
};

window.spawnMoveTrail = function (pos, dirVec, type = 'star') {
  if (!scene || !pos) return;
  const colorMap = {
    nos: 0x38bdf8,
    fire: 0xf97316,
    kurama: 0xf97316,
    wind: 0xe0f2fe,
    sakura: 0xf9a8d4,
    thunder: 0x60a5fa,
    repulsor: 0x38bdf8,
    dust: 0xe2e8f0,
    snake: 0xc084fc,
    star: 0xfef08a
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(type === 'dust' ? 0.14 : 0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: colorMap[type] || 0xfef08a, transparent: true, opacity: 0.85 })
  );
  m.position.copy(pos);
  const d = (dirVec && dirVec.lengthSq() > 0.001) ? dirVec.clone().normalize() : new THREE.Vector3(0, 1, 0);
  m.userData = {
    vel: d.multiplyScalar(1.2 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.8 + Math.random() * 0.8, (Math.random() - 0.5) * 0.6)),
    life: 0.75,
    decay: 1.9
  };
  scene.add(m);
  particles.push(m);
};

window.spawnFireBreath = function (originPos, dirVec, speedScale = 1.0, count = 3) {
  if (!scene || !originPos) return;
  const fwd = (dirVec && dirVec.lengthSq() > 0.001) ? dirVec.clone().normalize() : new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const fp = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 })
    );
    fp.position.copy(originPos);
    const vel = fwd.clone().multiplyScalar((3.5 + Math.random() * 2.2) * speedScale);
    vel.x += (Math.random() - 0.5) * 0.9;
    vel.y += (Math.random() - 0.5) * 0.7;
    vel.z += (Math.random() - 0.5) * 0.9;
    fp.userData = { vel, age: 0, maxAge: 0.45 + Math.random() * 0.25 };
    scene.add(fp);
    fireParticles.push(fp);
  }
};

window.clearConfetti = function () {
  confettiPieces.forEach(c => scene && scene.remove(c));
  confettiPieces = [];
};

window.spawnWinConfetti = function () {
  if (!scene) return;
  clearConfetti();
  const cols = [0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80, 0xc084fc, 0xf97316];
  const geo = new THREE.BoxGeometry(0.22, 0.04, 0.34);
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
    m.position.set((Math.random() - 0.5) * 20, 10 + Math.random() * 10, (Math.random() - 0.5) * 20);
    m.userData = {
      fallSpeed: 2.0 + Math.random() * 2.4,
      rotSpeed: new THREE.Vector3(Math.random() * 5, Math.random() * 5, 0)
    };
    scene.add(m);
    confettiPieces.push(m);
  }
};

// =========================================================================
// TAMBAH MOBIL BANTENG (INDEX 45) & LABEL EVOLUSI MONSTER CAR HOT WHEELS
// =========================================================================
(function registerBullAndMonsterLabels() {
  if (typeof CHARACTERS === 'undefined') return;

  const monsterLabels = {
    hw_twinmill: 'Twin Mill Monster Car 4x4',
    hw_boneshaker: 'Bone Shaker Monster Car 4x4',
    hw_shark: 'Sharkruiser Monster Car 4x4',
    hw_deora: 'Deora II Monster Car 4x4',
    hw_cyber: 'Nitro Cyber Monster Car 4x4'
  };
  CHARACTERS.forEach(c => {
    if (monsterLabels[c.id]) c.evoLabel = monsterLabels[c.id];
  });

  if (!CHARACTERS.some(c => c.id === 'hw_bull')) {
    const bullChar = {
      id: 'hw_bull',
      label: 'Bull Rampage Banteng',
      defaultName: 'Banteng',
      evoLabel: 'Monster Bull Rampage 4x4',
      emoji: '🐂',
      isCar: true,
      isHotWheels: true,
      ...(typeof makeCharColors === 'function'
        ? makeCharColors(0xb91c1c, 0xfacc15, 0x7f1d1d)
        : { color: 0xb91c1c, accentColor: 0xfacc15 }),
      bg: 'bg-red-200',
      cardClass: 'bg-red-50 border-red-400',
      turnBorder: 'border-red-600'
    };
    CHARACTERS.push(bullChar);
    if (typeof DEFAULT_NAMES_SET !== 'undefined' && DEFAULT_NAMES_SET instanceof Set) {
      DEFAULT_NAMES_SET.add(bullChar.defaultName);
    }
  }
})();

// =========================================================================
// SINKRONKAN ID ASLI CHARACTERS.JS (MOBIL PIXAR, HEWAN CHIBI & OUTFIT GUGU)
// =========================================================================
(function syncOriginalCharIds() {
  if (typeof CHARACTERS === 'undefined') return;

  // 0–4: Cocokkan ID Mobil Pixar (kilat, siren, kuning, trukto)
  const carIds = ['kilat', 'siren', 'kuning', 'trukto', 'car_purple'];
  carIds.forEach((cid, i) => { if (CHARACTERS[i]) CHARACTERS[i].id = cid; });

  // 5–9: Cocokkan ID Hewan Chibi (kiko, lulu, bobi, dodo, pipo)
  const animalMap = [
    { id: 'kiko', label: 'Kucing Kiko', defaultName: 'Kiko' },
    { id: 'lulu', label: 'Kelinci Lulu', defaultName: 'Lulu' },
    { id: 'bobi', label: 'Beruang Bobi', defaultName: 'Bobi' },
    { id: 'dodo', label: 'Dino Dodo', defaultName: 'Dodo' },
    { id: 'pipo', label: 'Bebek Pipo', defaultName: 'Pipo' }
  ];
  animalMap.forEach((a, i) => {
    const c = CHARACTERS[5 + i];
    if (c) { c.id = a.id; c.label = a.label; c.defaultName = a.defaultName; }
  });

  // 15–19: Cocokkan properti outfit GuGu Gaga
  const guguOutfits = ['classic', 'pink', 'mint', 'royal', 'purple'];
  guguOutfits.forEach((out, i) => {
    if (CHARACTERS[15 + i]) CHARACTERS[15 + i].outfit = out;
  });
})();
