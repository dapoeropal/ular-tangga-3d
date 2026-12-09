// =========================================================================
// DATA 30 KARAKTER, 10 ARENA 3D SPEKTAKULER, 4 LEVEL & AUDIO LENGKAP
// =========================================================================
const CHARACTERS = [
  // 0-4: Mobil Balap
  { id: 'kilat', isCar: true, defaultName: 'Kilat', label: 'Mobil Balap Merah', evoLabel: 'Hyper Kilat Turbo', emoji: '🏎️', color: '#ef4444', hex: 0xef4444, bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-300', turnBorder: 'border-red-400' },
  { id: 'trukto', isCar: true, defaultName: 'Trukto', label: 'Truk Derek Ceria', evoLabel: 'Monster Trukto Emas', emoji: '🚚', color: '#b45309', hex: 0xb45309, bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-500' },
  { id: 'biru', isCar: true, defaultName: 'Biru', label: 'Mobil Sport Biru', evoLabel: 'Super GT Biru', emoji: '🚙', color: '#0ea5e9', hex: 0x0ea5e9, bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-300', turnBorder: 'border-sky-400' },
  { id: 'kuning', isCar: true, defaultName: 'Kuning', label: 'Mobil Turbo Kuning', evoLabel: 'Golden Jet Kuning', emoji: '🚕', color: '#eab308', hex: 0xeab308, bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-300', turnBorder: 'border-yellow-400' },
  { id: 'siren', isCar: true, defaultName: 'Siren', label: 'Mobil Polisi Lucu', evoLabel: 'Robocop Siren Turbo', emoji: '🚓', color: '#1e293b', hex: 0x1e293b, bg: 'bg-slate-200', cardClass: 'bg-slate-100 border-slate-400', turnBorder: 'border-blue-500' },
  // 5-9: Hewan Chibi
  { id: 'kiko', isCar: false, defaultName: 'Kiko', label: 'Kucing Oren', evoLabel: 'Raja Kiko Emas', emoji: '🐱', color: '#fb923c', hex: 0xfb923c, bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-300', turnBorder: 'border-orange-400' },
  { id: 'bobi', isCar: false, defaultName: 'Bobi', label: 'Beruang Madu', evoLabel: 'Super Bobi Ksatria', emoji: '🐻', color: '#d97706', hex: 0xd97706, bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-400' },
  { id: 'lulu', isCar: false, defaultName: 'Lulu', label: 'Kelinci Pink', evoLabel: 'Putri Lulu Bintang', emoji: '🐰', color: '#f472b6', hex: 0xf472b6, bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-300', turnBorder: 'border-pink-400' },
  { id: 'dodo', isCar: false, defaultName: 'Dodo', label: 'Dino Hijau', evoLabel: 'Rex Dodo Emas', emoji: '🦖', color: '#22c55e', hex: 0x22c55e, bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-300', turnBorder: 'border-emerald-400' },
  { id: 'pipo', isCar: false, defaultName: 'Pipo', label: 'Penguin Biru', evoLabel: 'Kaisar Pipo Salju', emoji: '🐧', color: '#0ea5e9', hex: 0x0ea5e9, bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-300', turnBorder: 'border-sky-400' },
  // 10-14: Naga 3D
  { id: 'drako', isDragon: true, defaultName: 'Drako', label: 'Naga Api Merah', evoLabel: 'Raja Naga Api', emoji: '🐉', color: '#dc2626', hex: 0xdc2626, wingHex: 0xf97316, bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-300', turnBorder: 'border-red-500' },
  { id: 'zephyr', isDragon: true, defaultName: 'Zephyr', label: 'Naga Es Biru', evoLabel: 'Kaisar Naga Es', emoji: '🐲', color: '#0284c7', hex: 0x0284c7, wingHex: 0x38bdf8, bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-300', turnBorder: 'border-sky-500' },
  { id: 'jade', isDragon: true, defaultName: 'Jade', label: 'Naga Rimba Hijau', evoLabel: 'Dewa Naga Rimba', emoji: '🐉', color: '#16a34a', hex: 0x16a34a, wingHex: 0x84cc16, bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-300', turnBorder: 'border-emerald-500' },
  { id: 'solaris', isDragon: true, defaultName: 'Solaris', label: 'Naga Petir Emas', evoLabel: 'Naga Surya Agung', emoji: '🐲', color: '#eab308', hex: 0xeab308, wingHex: 0xfde047, bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-300', turnBorder: 'border-yellow-500' },
  { id: 'nox', isDragon: true, defaultName: 'Nox', label: 'Naga Kristal Ungu', evoLabel: 'Naga Galaksi Ungu', emoji: '🐉', color: '#7e22ce', hex: 0x7e22ce, wingHex: 0xc084fc, bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-300', turnBorder: 'border-purple-500' },
  // 15-19: GuGu Gaga 3D
  { id: 'gugu_klasik', isGugu: true, outfit: 'classic', defaultName: 'GuGu', label: 'GuGu Pinguin Klasik', evoLabel: 'Super GuGu Sayap Emas', emoji: '🐧', color: '#334155', hex: 0x27272a, bellyHex: 0xf8fafc, accentHex: 0xcbd5e1, bg: 'bg-slate-200', cardClass: 'bg-slate-100 border-slate-400', turnBorder: 'border-slate-700' },
  { id: 'gugu_pink', isGugu: true, outfit: 'pink', defaultName: 'GuGu Pink', label: 'GuGu Stroberi', evoLabel: 'Ratu GuGu Stroberi', emoji: '🎀', color: '#ec4899', hex: 0xf472b6, bellyHex: 0xfff1f2, accentHex: 0xe11d48, bg: 'bg-pink-200', cardClass: 'bg-pink-50 border-pink-300', turnBorder: 'border-pink-500' },
  { id: 'gugu_mint', isGugu: true, outfit: 'mint', defaultName: 'GuGu Mint', label: 'GuGu Pinguin Mint', evoLabel: 'Super GuGu Kristal', emoji: '🍀', color: '#10b981', hex: 0x14b8a6, bellyHex: 0xf0fdfa, accentHex: 0xfacc15, bg: 'bg-teal-200', cardClass: 'bg-teal-50 border-teal-300', turnBorder: 'border-teal-500' },
  { id: 'gugu_royal', isGugu: true, outfit: 'royal', defaultName: 'GuGu Raja', label: 'GuGu Pinguin Royal', evoLabel: 'Kaisar GuGu Agung', emoji: '👑', color: '#2563eb', hex: 0x2563eb, bellyHex: 0xeff6ff, accentHex: 0xfacc15, bg: 'bg-blue-200', cardClass: 'bg-blue-50 border-blue-300', turnBorder: 'border-blue-500' },
  { id: 'gugu_ungu', isGugu: true, outfit: 'purple', defaultName: 'GuGu Bintang', label: 'GuGu Pinguin Ungu', evoLabel: 'GuGu Bintang Galaksi', emoji: '⭐', color: '#9333ea', hex: 0x7e22ce, bellyHex: 0xfaf5ff, accentHex: 0xfde047, bg: 'bg-purple-200', cardClass: 'bg-purple-50 border-purple-300', turnBorder: 'border-purple-500' },
  // 20-24: Pokémon 3D
  { id: 'pikachu', isPokemon: true, element: 'electric', defaultName: 'Pika', label: 'Pikachu Petir', evoLabel: 'Raichu Super Petir ⚡', emoji: '⚡', color: '#facc15', hex: 0xfacc15, bg: 'bg-yellow-200', cardClass: 'bg-yellow-50 border-yellow-400', turnBorder: 'border-yellow-500' },
  { id: 'charmander', isPokemon: true, element: 'fire', defaultName: 'Charmi', label: 'Charmander Api', evoLabel: 'Charizard Naga Api 🔥', emoji: '🔥', color: '#f97316', hex: 0xf97316, bg: 'bg-orange-200', cardClass: 'bg-orange-50 border-orange-400', turnBorder: 'border-orange-500' },
  { id: 'squirtle', isPokemon: true, element: 'water', defaultName: 'Squirty', label: 'Squirtle Air', evoLabel: 'Blastoise Meriam Air 💧', emoji: '💧', color: '#38bdf8', hex: 0x38bdf8, bg: 'bg-sky-200', cardClass: 'bg-sky-50 border-sky-400', turnBorder: 'border-sky-500' },
  { id: 'bulbasaur', isPokemon: true, element: 'grass', defaultName: 'Bulbi', label: 'Bulbasaur Daun', evoLabel: 'Venusaur Bunga Mekar 🌿', emoji: '🌿', color: '#22c55e', hex: 0x22c55e, bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-400', turnBorder: 'border-emerald-500' },
  { id: 'eevee', isPokemon: true, element: 'star', defaultName: 'Eevy', label: 'Eevee Lucu', evoLabel: 'Eevee Cahaya Emas ✨', emoji: '🦊', color: '#c27803', hex: 0xd97706, bg: 'bg-amber-200', cardClass: 'bg-amber-50 border-amber-400', turnBorder: 'border-amber-500' },
  // 25-29: Avengers 3D
  { id: 'ironman', isAvenger: true, heroStyle: 'fly_repulsor', defaultName: 'Iron Man', label: 'Iron Man Mark 50', evoLabel: 'Iron Man Mark 85 Nano-Wings 🚀', emoji: '🦾', color: '#b91c1c', hex: 0xb91c1c, bg: 'bg-red-200', cardClass: 'bg-red-50 border-red-400', turnBorder: 'border-red-600' },
  { id: 'cap', isAvenger: true, heroStyle: 'hero_leap', defaultName: 'Captain', label: 'Captain America', evoLabel: 'Worthy Cap + Palu Mjolnir ⚡', emoji: '🛡️', color: '#1d4ed8', hex: 0x1d4ed8, bg: 'bg-blue-200', cardClass: 'bg-blue-50 border-blue-400', turnBorder: 'border-blue-600' },
  { id: 'thor', isAvenger: true, heroStyle: 'fly_thunder', defaultName: 'Thor', label: 'Thor Dewa Petir', evoLabel: 'Thor Stormbreaker Petir ⚡', emoji: '🔨', color: '#334155', hex: 0x334155, bg: 'bg-slate-200', cardClass: 'bg-slate-100 border-slate-400', turnBorder: 'border-sky-500' },
  { id: 'spiderman', isAvenger: true, heroStyle: 'web_flip', defaultName: 'Spidey', label: 'Spider-Man', evoLabel: 'Iron Spider 4 Kaki Emas 🕷️', emoji: '🕷️', color: '#dc2626', hex: 0xdc2626, bg: 'bg-rose-200', cardClass: 'bg-rose-50 border-rose-400', turnBorder: 'border-rose-600' },
  { id: 'hulk', isAvenger: true, heroStyle: 'hulk_smash', defaultName: 'Hulk', label: 'The Incredible Hulk', evoLabel: 'Gladiator Hulk Sakaar 💚', emoji: '💚', color: '#15803d', hex: 0x15803d, bg: 'bg-emerald-200', cardClass: 'bg-emerald-50 border-emerald-500', turnBorder: 'border-emerald-600' }
];

const DEFAULT_NAMES_SET = new Set(CHARACTERS.map(c => c.defaultName));

// =========================================================================
// 10 ARENA 3D SPEKTAKULER (6 UPGRADED + 4 BARU!)
// =========================================================================
const THEMES = {
  balap: {
    id: 'balap', name: 'Arena Balap', icon: '🏎️', isNew: false,
    desc: 'Sirkuit aspal real, tribun penonton, garasi pit-stop & bukit gurun',
    tags: ['🏁 Tribun Penonton', '🚦 Gerbang Finish', '🏜️ Bukit Gurun'],
    cardBg: 'from-red-500 via-orange-500 to-amber-400 text-white',
    skyHex: 0x38bdf8, fogHex: 0x7dd3fc, islandHex: 0xd97706, dirtHex: 0x9a3412, frameHex: 0xef4444,
    tilePalette: ['#334155', '#475569'], tileText: '#ffffff', ladderRail: 0xef4444, ladderRung: 0xfacc15,
    snakePalettes: [['#ef4444','#ffffff'],['#facc15','#0f172a'],['#38bdf8','#ffffff'],['#f97316','#0f172a'],['#22c55e','#ffffff'],['#ec4899','#facc15'],['#a855f7','#ffffff']],
    ambientColor: 0xfffbeb, ambientGround: 0xd97706, dirColor: 0xfff7ed, dirIntensity: 0.82
  },
  kota: {
    id: 'kota', name: 'Kota Pahlawan', icon: '🏙️', isNew: true,
    desc: 'Metropolis gedung pencakar langit kaca, Menara Avengers & drone patroli',
    tags: ['🏢 Menara Hero', '🚁 Drone Terbang', '🛣️ Jalan Kota'],
    cardBg: 'from-slate-800 via-blue-700 to-cyan-500 text-white',
    skyHex: 0x0f172a, fogHex: 0x1e3a8a, islandHex: 0x334155, dirtHex: 0x0f172a, frameHex: 0x38bdf8,
    tilePalette: ['#1e293b', '#334155'], tileText: '#e0f2fe', ladderRail: 0x38bdf8, ladderRung: 0xfacc15,
    snakePalettes: [['#38bdf8','#0f172a'],['#ef4444','#facc15'],['#22c55e','#0f172a'],['#a855f7','#e0f2fe'],['#f97316','#ffffff'],['#ec4899','#0f172a'],['#eab308','#1e293b']],
    ambientColor: 0xe0f2fe, ambientGround: 0x1e40af, dirColor: 0xf0f9ff, dirIntensity: 0.88
  },
  laut: {
    id: 'laut', name: 'Bawah Laut', icon: '🐠', isNew: true,
    desc: 'Kerajaan Atlantis berpasir emas, karang, kerang mutiara & ikan berenang',
    tags: ['🐟 Ikan Berenang', '🫧 Gelembung Air', '🐚 Kerang Mutiara'],
    cardBg: 'from-cyan-500 via-teal-500 to-blue-600 text-white',
    skyHex: 0x0369a1, fogHex: 0x0284c7, islandHex: 0xfde68a, dirtHex: 0x0c4a6e, frameHex: 0x14b8a6,
    tilePalette: ['#0284c7', '#0ea5e9', '#0d9488', '#38bdf8'], tileText: '#fef9c3', ladderRail: 0xf59e0b, ladderRung: 0x99f6e4,
    snakePalettes: [['#fb7185','#fef08a'],['#34d399','#ffffff'],['#facc15','#0284c7'],['#c084fc','#ffffff'],['#fb923c','#fef08a'],['#22d3ee','#0f172a'],['#f472b6','#ffffff']],
    ambientColor: 0xccfbf1, ambientGround: 0x0284c7, dirColor: 0xe0f2fe, dirIntensity: 0.86
  },
  pantai: {
    id: 'pantai', name: 'Pulau Bajak Laut', icon: '🏴‍☠️', isNew: true,
    desc: 'Pantai tropis peta harta karun, pohon kelapa, peti emas & kapal layar',
    tags: ['⛵ Kapal Layar', '💰 Peti Harta', '🌴 Pohon Kelapa'],
    cardBg: 'from-amber-400 via-orange-400 to-sky-500 text-white',
    skyHex: 0x38bdf8, fogHex: 0x7dd3fc, islandHex: 0xfcd34d, dirtHex: 0x0284c7, frameHex: 0x92400e,
    tilePalette: ['#fef3c7', '#fde68a', '#fed7aa', '#fef9c3'], tileText: '#78350f', ladderRail: 0x78350f, ladderRung: 0xfef3c7,
    snakePalettes: [['#ef4444','#fef3c7'],['#0d9488','#fef08a'],['#7c3aed','#ffffff'],['#ea580c','#1c1917'],['#16a34a','#fef08a'],['#db2777','#ffffff'],['#2563eb','#fef08a']],
    ambientColor: 0xfffbeb, ambientGround: 0x38bdf8, dirColor: 0xfff7ed, dirIntensity: 0.82
  },
  purba: {
    id: 'purba', name: 'Hutan Purba', icon: '🌋', isNew: true,
    desc: 'Rimba dinosaurus, gunung berapi berasap, fosil raksasa & obor kunang',
    tags: ['🌋 Gunung Berapi', '🦴 Fosil Dino', '✨ Kunang-Kunang'],
    cardBg: 'from-emerald-700 via-green-600 to-amber-600 text-white',
    skyHex: 0x14532d, fogHex: 0x166534, islandHex: 0x3f6212, dirtHex: 0x451a03, frameHex: 0x78350f,
    tilePalette: ['#57534e', '#44403c', '#3f6212', '#65a30d'], tileText: '#fef08a', ladderRail: 0x92400e, ladderRung: 0xd9f99d,
    snakePalettes: [['#84cc16','#14532d'],['#f97316','#1c1917'],['#ef4444','#facc15'],['#eab308','#451a03'],['#22c55e','#fef08a'],['#a855f7','#d9f99d'],['#fb7185','#1c1917']],
    ambientColor: 0xecfccb, ambientGround: 0x365314, dirColor: 0xfef3c7, dirIntensity: 0.86
  },
  naga: {
    id: 'naga', name: 'Kerajaan Naga', icon: '🐉', isNew: false,
    desc: 'Benteng obsidian, sungai lava retak menyala, bara api & 4 naga penjaga',
    tags: ['🔥 4 Naga Api', '🌋 Lava Retak', '✨ Bara Terbang'],
    cardBg: 'from-red-600 via-orange-600 to-amber-500 text-white',
    skyHex: 0x2b0a0a, fogHex: 0x450a0a, islandHex: 0x292524, dirtHex: 0x1c1917, frameHex: 0xea580c,
    tilePalette: ['#44403c', '#57534e', '#7c2d12', '#292524'], tileText: '#fef08a', ladderRail: 0xf59e0b, ladderRung: 0xfef08a,
    snakePalettes: [['#ef4444','#facc15'],['#f97316','#1c1917'],['#dc2626','#fb923c'],['#a855f7','#facc15'],['#22c55e','#14532d'],['#eab308','#991b1b'],['#fb7185','#fef08a']],
    ambientColor: 0xffedd5, ambientGround: 0xea580c, dirColor: 0xffedd5, dirIntensity: 0.88
  },
  taman: {
    id: 'taman', name: 'Taman Ceria', icon: '🌳', isNew: false,
    desc: 'Taman rumput segar, kolam teratai, pohon buah, bunga & pagar kayu',
    tags: ['🪷 Kolam Teratai', '🍎 Pohon Buah', '🌸 Taman Bunga'],
    cardBg: 'from-emerald-400 via-green-400 to-sky-400 text-white',
    skyHex: 0x5cc8ff, fogHex: 0x7dd3fc, islandHex: 0x4ade80, dirtHex: 0xb45309, frameHex: 0xd97706,
    tilePalette: ['#fde047', '#86efac', '#fef08a', '#bbf7d0', '#fed7aa', '#a7f3d0'], tileText: '#1e293b', ladderRail: 0xc2410c, ladderRung: 0xfef08a,
    snakePalettes: [['#a3e635','#16a34a'],['#fb7185','#e11d48'],['#38bdf8','#2563eb'],['#facc15','#ea580c'],['#c084fc','#7c3aed'],['#2dd4bf','#0d9488'],['#f472b6','#db2777']],
    ambientColor: 0xffffff, ambientGround: 0x86efac, dirColor: 0xfffbeb, dirIntensity: 0.78
  },
  permen: {
    id: 'permen', name: 'Dunia Permen', icon: '🍭', isNew: false,
    desc: 'Pulau manis donat raksasa, es krim ceri, tongkat permen & bingkai wafel',
    tags: ['🍩 Donat Raksasa', '🍦 Es Krim', '🍬 Taburan Manis'],
    cardBg: 'from-pink-400 via-rose-400 to-purple-400 text-white',
    skyHex: 0xffc6e5, fogHex: 0xffd6ec, islandHex: 0xf472b6, dirtHex: 0xc084fc, frameHex: 0xf59e0b,
    tilePalette: ['#fbcfe8', '#99f6e4', '#fef08a', '#e9d5ff', '#fecdd3', '#bae6fd'], tileText: '#581c87', ladderRail: 0xf43f5e, ladderRung: 0xffffff,
    snakePalettes: [['#f472b6','#ffffff'],['#34d399','#fef08a'],['#c084fc','#fbcfe8'],['#fb923c','#ffffff'],['#38bdf8','#fde047'],['#fb7185','#fef3c7'],['#a78bfa','#ffffff']],
    ambientColor: 0xfff5f7, ambientGround: 0xf9a8d4, dirColor: 0xffffff, dirIntensity: 0.74
  },
  salju: {
    id: 'salju', name: 'Kerajaan Salju', icon: '⛄', isNew: false,
    desc: 'Danau es beku, istana kristal berkilau, rumah igloo & hujan salju lembut',
    tags: ['🏰 Istana Es', '❄️ Hujan Salju', '🏠 Igloo Hangat'],
    cardBg: 'from-cyan-400 via-sky-400 to-blue-400 text-white',
    skyHex: 0xbae6fd, fogHex: 0xe0f2fe, islandHex: 0xffffff, dirtHex: 0x93c5fd, frameHex: 0x38bdf8,
    tilePalette: ['#e0f2fe', '#ffffff', '#ddd6fe', '#bae6fd', '#cffafe', '#dbeafe'], tileText: '#1e3a8a', ladderRail: 0x0284c7, ladderRung: 0xe0f2fe,
    snakePalettes: [['#38bdf8','#0284c7'],['#818cf8','#4f46e5'],['#2dd4bf','#0d9488'],['#f472b6','#db2777'],['#60a5fa','#1d4ed8'],['#a78bfa','#6d28d9'],['#22d3ee','#0891b2']],
    ambientColor: 0xf0f9ff, ambientGround: 0xbae6fd, dirColor: 0xffffff, dirIntensity: 0.72
  },
  angkasa: {
    id: 'angkasa', name: 'Luar Angkasa', icon: '🚀', isNew: false,
    desc: 'Stasiun neon galaksi, planet bercincin, roket & piring terbang UFO mengorbit',
    tags: ['🛸 UFO Mengorbit', '🪐 Planet Cincin', '🚀 Roket Angkasa'],
    cardBg: 'from-indigo-500 via-purple-600 to-fuchsia-600 text-white',
    skyHex: 0x0f0c29, fogHex: 0x1e1b4b, islandHex: 0x312e81, dirtHex: 0x1e1b4b, frameHex: 0x22d3ee,
    tilePalette: ['#4338ca', '#2563eb', '#6d28d9', '#312e81', '#4f46e5', '#7e22ce'], tileText: '#fef08a', ladderRail: 0x22d3ee, ladderRung: 0xfde047,
    snakePalettes: [['#22d3ee','#0284c7'],['#f472b6','#a21caf'],['#a3e635','#16a34a'],['#fbbf24','#ea580c'],['#c084fc','#7c3aed'],['#34d399','#059669'],['#fb7185','#e11d48']],
    ambientColor: 0xe0e7ff, ambientGround: 0x6366f1, dirColor: 0xf5f3ff, dirIntensity: 0.88
  }
};

const THEME_ORDER = ['balap', 'kota', 'laut', 'pantai', 'purba', 'naga', 'taman', 'permen', 'salju', 'angkasa'];

const LEVELS = {
  mudah: {
    id: 'mudah', num: 1, name: 'Mudah', icon: '🌱', desc: '9 Tangga • 4 Ular',
    btnClass: 'from-emerald-400 to-green-500 text-white', badgeClass: 'bg-emerald-100 text-emerald-800', mysteryCount: 8,
    ladders: [
      { start: 3, end: 22 }, { start: 8, end: 26 }, { start: 14, end: 35 },
      { start: 21, end: 42 }, { start: 29, end: 51 }, { start: 45, end: 66 },
      { start: 56, end: 77 }, { start: 68, end: 88 }, { start: 76, end: 94 }
    ],
    snakes: [
      { start: 38, end: 20 }, { start: 59, end: 41 }, { start: 82, end: 63 }, { start: 95, end: 75 }
    ]
  },
  sedang: {
    id: 'sedang', num: 2, name: 'Sedang', icon: '⚖️', desc: '7 Tangga • 7 Ular',
    btnClass: 'from-sky-400 to-blue-500 text-white', badgeClass: 'bg-sky-100 text-sky-800', mysteryCount: 7,
    ladders: [
      { start: 4, end: 25 }, { start: 13, end: 46 }, { start: 33, end: 49 },
      { start: 42, end: 63 }, { start: 50, end: 69 }, { start: 62, end: 81 }, { start: 74, end: 92 }
    ],
    snakes: [
      { start: 27, end: 5 }, { start: 40, end: 3 }, { start: 43, end: 18 },
      { start: 54, end: 31 }, { start: 66, end: 45 }, { start: 89, end: 53 }, { start: 97, end: 78 }
    ]
  },
  susah: {
    id: 'susah', num: 3, name: 'Susah', icon: '🔥', desc: '5 Tangga • 10 Ular',
    btnClass: 'from-amber-400 to-orange-500 text-white', badgeClass: 'bg-orange-100 text-orange-800', mysteryCount: 6,
    ladders: [
      { start: 6, end: 24 }, { start: 19, end: 41 }, { start: 37, end: 58 },
      { start: 52, end: 72 }, { start: 71, end: 89 }
    ],
    snakes: [
      { start: 28, end: 9 }, { start: 35, end: 14 }, { start: 47, end: 26 },
      { start: 56, end: 32 }, { start: 65, end: 44 }, { start: 77, end: 55 },
      { start: 84, end: 61 }, { start: 91, end: 68 }, { start: 96, end: 74 }, { start: 98, end: 79 }
    ]
  },
  ekstrem: {
    id: 'ekstrem', num: 4, name: 'Ekstrem', icon: '💀', desc: '4 Tangga • 13 Ular!',
    btnClass: 'from-rose-500 to-red-700 text-white', badgeClass: 'bg-rose-100 text-rose-800', mysteryCount: 5,
    ladders: [
      { start: 5, end: 23 }, { start: 22, end: 43 }, { start: 48, end: 67 }, { start: 70, end: 88 }
    ],
    snakes: [
      { start: 25, end: 4 }, { start: 34, end: 12 }, { start: 41, end: 17 },
      { start: 51, end: 29 }, { start: 59, end: 36 }, { start: 64, end: 38 },
      { start: 73, end: 46 }, { start: 80, end: 53 }, { start: 85, end: 57 },
      { start: 92, end: 62 }, { start: 95, end: 66 }, { start: 97, end: 71 }, { start: 99, end: 55 }
    ]
  }
};

const LEVEL_ORDER = ['mudah', 'sedang', 'susah', 'ekstrem'];

let currentLevelId = 'mudah';
let LADDERS = [], SNAKES = [], LADDER_MAP = {}, SNAKE_MAP = {};

function setActiveLevel(levelId) {
  const lv = LEVELS[levelId] || LEVELS.mudah;
  currentLevelId = lv.id;
  LADDERS = lv.ladders;
  SNAKES = lv.snakes;
  LADDER_MAP = Object.fromEntries(LADDERS.map(l => [l.start, l]));
  SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));
}
setActiveLevel(currentLevelId);

// =========================================================================
// AUDIO PROSEDURAL LENGKAP
// =========================================================================
class SoundFX {
  constructor() { this.ctx = null; this.muted = false; }
  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (e) {}
  }
  playTone(freq, duration, type = 'sine', volume = 0.14, slideTo = null, delay = 0) {
    if (this.muted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + duration + 0.02);
    } catch (e) {}
  }
  playClick() { this.playTone(540, 0.07, 'triangle', 0.12, 780); }
  playCupSnap() { this.playTone(280, 0.08, 'triangle', 0.14, 520); }
  playDiceRattle() {
    this.playTone(240 + Math.random() * 210, 0.045, 'triangle', 0.09, 150);
    this.playTone(520 + Math.random() * 180, 0.035, 'sine', 0.05, 340, 0.02);
  }
  playDiceBounce(strength = 1) {
    this.playTone(190 + strength * 120, 0.075, 'sine', 0.16 * strength, 110);
    this.playTone(460 + strength * 140, 0.04, 'triangle', 0.08 * strength, 280);
  }
  playHop() { this.playTone(340, 0.13, 'sine', 0.14, 640); }
  playCarNos() { this.playTone(130, 0.22, 'sawtooth', 0.08, 340); this.playTone(620, 0.16, 'triangle', 0.06, 980, 0.03); }
  playDragonFly() { this.playTone(180, 0.20, 'sine', 0.13, 390); this.playTone(280, 0.15, 'triangle', 0.08, 150, 0.08); }
  playSnowSlide() { this.playTone(760, 0.20, 'sine', 0.07, 460); this.playTone(980, 0.14, 'triangle', 0.05, 620, 0.04); }
  playPokemonStep() { this.playTone(480, 0.12, 'triangle', 0.13, 860); this.playTone(680, 0.10, 'sine', 0.09, 1020, 0.05); }
  playRepulsor() { this.playTone(320, 0.24, 'sawtooth', 0.08, 1280); this.playTone(640, 0.18, 'sine', 0.09, 1520, 0.04); }
  playThunder() { this.playTone(160, 0.26, 'sawtooth', 0.10, 75); this.playTone(880, 0.12, 'triangle', 0.09, 320, 0.03); }
  playWebZip() { this.playTone(950, 0.16, 'sine', 0.11, 380); this.playTone(540, 0.12, 'triangle', 0.09, 980, 0.08); }
  playHulkSmash() { this.playTone(150, 0.24, 'triangle', 0.19, 55); this.playTone(95, 0.18, 'sawtooth', 0.10, 42, 0.02); }
  playChargeUp() { this.playTone(220, 0.34, 'triangle', 0.14, 580); this.playTone(330, 0.30, 'sine', 0.10, 880, 0.06); }
  playSpeedRing(step = 0) { const base = 523.25 * Math.pow(1.12, step); this.playTone(base, 0.16, 'triangle', 0.16, base * 1.18); }
  playShockwave() { this.playTone(220, 0.28, 'sine', 0.18, 95); this.playTone(784, 0.25, 'triangle', 0.15, 1046.5, 0.04); }
  playStartled() { this.playTone(280, 0.14, 'sine', 0.18, 860); this.playTone(860, 0.10, 'triangle', 0.13, 620, 0.14); }
  playSlideWhistle() { this.playTone(1080, 1.45, 'sine', 0.15, 190); this.playTone(760, 0.90, 'triangle', 0.07, 220, 0.35); }
  playGubrak() { this.playTone(145, 0.22, 'sawtooth', 0.15, 52); this.playTone(210, 0.20, 'sine', 0.18, 490, 0.12); }
  playEvolution() {
    [392, 440, 493.88, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.17, n * 1.03, i * 0.11));
    this.playTone(1046.5, 0.55, 'sine', 0.18, 1318.5, 0.85);
  }
  playBonusSix() {
    this.playTone(523.25, 0.11, 'triangle', 0.16, null, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.16, null, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.18, null, 0.18);
  }
  playWin() {
    [[523.25,0],[659.25,0.13],[783.99,0.26],[1046.5,0.40],[783.99,0.58],[1046.5,0.74]]
      .forEach(([f, d]) => this.playTone(f, 0.28, 'triangle', 0.18, null, d));
  }
}

const sfx = new SoundFX();

// Variabel Global 3D & State Game
let scene, camera, renderer, controls, ambientLight, hemiLight, dirLight;
let clock = new THREE.Clock();
const TILE_SIZE = 1.6;
const BOARD_SIZE = TILE_SIZE * 10;

let worldGroup = new THREE.Group();
let boardGroup = new THREE.Group();
let laddersGroup = new THREE.Group();
let snakesGroup = new THREE.Group();
let mysteryBoxGroup = new THREE.Group();

let diceMeshes = [], diceLandingRings = [], shakerGroup, shakerLid, isShakingDice = false, trophyGroup;
let floatingObjects = [], orbitObjects = [], ambientParticles = [], dragonsList = [], fireParticles = [];
let mysteryBoxes = [], effectRings = [], screenShake = 0;
let snakeCurves = {}, ladderPaths = {}, particles = [], confettiPieces = [];

let currentThemeId = 'kota'; // Langsung tampilkan salah satu arena baru saat pertama dibuka!
let setupPlayerCount = 5;
let setupPlayersConfig = CHARACTERS.slice(25, 30).map((c, idx) => ({
  name: c.defaultName,
  charIndex: 25 + idx
}));

let players = [], currentPlayerIdx = 0, isAnimating = false, isGameOver = false;
let autoCamera = true, isCameraLerping = false, isChaseCam = false, targetFov = 45;
let cameraTargetPos = new THREE.Vector3(0, 15, 16);
let controlsTargetPos = new THREE.Vector3(0, 0, 0);
