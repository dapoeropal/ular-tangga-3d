// =========================================================================
// MONOPOLI-DATA.JS — 40 PETAK KELILING INDONESIA + 32 KARTU DANA UMUM & KESEMPATAN
// =========================================================================
window.MONO_GROUPS = {
  cokelat:  { name: 'Sumatera Barat-Utara', color: '#78350f', hex: 0x78350f, houseCost: 50000,  tiles: [1, 3] },
  birumuda: { name: 'Sumatera Selatan',     color: '#38bdf8', hex: 0x38bdf8, houseCost: 50000,  tiles: [6, 8, 9] },
  pink:     { name: 'Jawa Barat & Tengah',  color: '#ec4899', hex: 0xec4899, houseCost: 100000, tiles: [11, 13, 14] },
  oranye:   { name: 'Jawa Budaya',          color: '#f97316', hex: 0xf97316, houseCost: 100000, tiles: [16, 18, 19] },
  merah:    { name: 'Jawa Timur & Borneo',  color: '#ef4444', hex: 0xef4444, houseCost: 150000, tiles: [21, 23, 24] },
  kuning:   { name: 'Sulawesi & Nusa',      color: '#eab308', hex: 0xeab308, houseCost: 150000, tiles: [26, 27, 29] },
  hijau:    { name: 'Indonesia Timur',      color: '#16a34a', hex: 0x16a34a, houseCost: 200000, tiles: [31, 32, 34] },
  birutua:  { name: 'Kawasan Sultan',       color: '#1d4ed8', hex: 0x1d4ed8, houseCost: 200000, tiles: [37, 39] }
};

window.MONO_TILES = [
  { id: 0,  type: 'start',      name: 'START',            short: 'START',       icon: '🏁', sub: 'Gaji +200rb' },
  { id: 1,  type: 'city',       name: 'Banda Aceh',       short: 'B. ACEH',     group: 'cokelat',  price: 60000,  rent: [2000, 10000, 30000, 90000, 160000, 250000] },
  { id: 2,  type: 'dana',       name: 'Dana Umum',        short: 'DANA UMUM',   icon: '🏛️' },
  { id: 3,  type: 'city',       name: 'Padang',           short: 'PADANG',      group: 'cokelat',  price: 60000,  rent: [4000, 20000, 60000, 180000, 320000, 450000] },
  { id: 4,  type: 'tax',        name: 'Pajak Penghasilan',short: 'PAJAK',       icon: '💸', amount: 200000 },
  { id: 5,  type: 'transport',  name: 'Stasiun Gambir',   short: 'ST. GAMBIR',  icon: '🚆', price: 200000 },
  { id: 6,  type: 'city',       name: 'Medan',            short: 'MEDAN',       group: 'birumuda', price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000] },
  { id: 7,  type: 'kesempatan', name: 'Kesempatan',       short: 'KESEMPATAN',  icon: '❓' },
  { id: 8,  type: 'city',       name: 'Palembang',        short: 'PALEMBANG',   group: 'birumuda', price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000] },
  { id: 9,  type: 'city',       name: 'Lampung',          short: 'LAMPUNG',     group: 'birumuda', price: 120000, rent: [8000, 40000, 100000, 300000, 450000, 600000] },

  { id: 10, type: 'jail',       name: 'PENJARA',          short: 'PENJARA',     icon: '🚔', sub: 'Hanya Lewat' },
  { id: 11, type: 'city',       name: 'Bandung',          short: 'BANDUNG',     group: 'pink',     price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000] },
  { id: 12, type: 'utility',    name: 'Listrik (PLN)',    short: 'PLN',         icon: '⚡', price: 150000 },
  { id: 13, type: 'city',       name: 'Cirebon',          short: 'CIREBON',     group: 'pink',     price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000] },
  { id: 14, type: 'city',       name: 'Semarang',         short: 'SEMARANG',    group: 'pink',     price: 160000, rent: [12000, 60000, 180000, 500000, 700000, 900000] },
  { id: 15, type: 'transport',  name: 'Bandara Soetta',   short: 'SOETTA',      icon: '✈️', price: 200000 },
  { id: 16, type: 'city',       name: 'Solo',             short: 'SOLO',        group: 'oranye',   price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000] },
  { id: 17, type: 'dana',       name: 'Dana Umum',        short: 'DANA UMUM',   icon: '🏛️' },
  { id: 18, type: 'city',       name: 'Yogyakarta',       short: 'JOGJA',       group: 'oranye',   price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000] },
  { id: 19, type: 'city',       name: 'Malang',           short: 'MALANG',      group: 'oranye',   price: 200000, rent: [16000, 80000, 220000, 600000, 800000, 1000000] },

  { id: 20, type: 'parking',    name: 'PARKIR BEBAS',     short: 'PARKIR',      icon: '🅿️', sub: 'Ambil Dana!' },
  { id: 21, type: 'city',       name: 'Surabaya',         short: 'SURABAYA',    group: 'merah',    price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000] },
  { id: 22, type: 'kesempatan', name: 'Kesempatan',       short: 'KESEMPATAN',  icon: '❓' },
  { id: 23, type: 'city',       name: 'Pontianak',        short: 'PONTIANAK',   group: 'merah',    price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000] },
  { id: 24, type: 'city',       name: 'Balikpapan',       short: 'BALIKPAPAN',  group: 'merah',    price: 240000, rent: [20000, 100000, 300000, 750000, 925000, 1100000] },
  { id: 25, type: 'transport',  name: 'Pel. Tj. Perak',   short: 'TJ. PERAK',   icon: '🚢', price: 200000 },
  { id: 26, type: 'city',       name: 'Makassar',         short: 'MAKASSAR',    group: 'kuning',   price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000] },
  { id: 27, type: 'city',       name: 'Manado',           short: 'MANADO',      group: 'kuning',   price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000] },
  { id: 28, type: 'utility',    name: 'Air Bersih (PDAM)',short: 'PDAM',        icon: '💧', price: 150000 },
  { id: 29, type: 'city',       name: 'Lombok',           short: 'LOMBOK',      group: 'kuning',   price: 280000, rent: [24000, 120000, 360000, 850000, 1025000, 1200000] },

  { id: 30, type: 'gotojail',   name: 'MASUK PENJARA',    short: 'KE PENJARA',  icon: '🚨', sub: 'Langsung!' },
  { id: 31, type: 'city',       name: 'Labuan Bajo',      short: 'LABUAN BAJO', group: 'hijau',    price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000] },
  { id: 32, type: 'city',       name: 'Raja Ampat',       short: 'RAJA AMPAT',  group: 'hijau',    price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000] },
  { id: 33, type: 'dana',       name: 'Dana Umum',        short: 'DANA UMUM',   icon: '🏛️' },
  { id: 34, type: 'city',       name: 'Jayapura',         short: 'JAYAPURA',    group: 'hijau',    price: 320000, rent: [28000, 150000, 450000, 1000000, 1200000, 1400000] },
  { id: 35, type: 'transport',  name: 'Bandara Ngurah Rai',short: 'NGURAH RAI', icon: '🛫', price: 200000 },
  { id: 36, type: 'kesempatan', name: 'Kesempatan',       short: 'KESEMPATAN',  icon: '❓' },
  { id: 37, type: 'city',       name: 'Bali (Denpasar)',  short: 'BALI',        group: 'birutua',  price: 350000, rent: [35000, 175000, 500000, 1100000, 1300000, 1500000] },
  { id: 38, type: 'tax',        name: 'Pajak Mewah',      short: 'PAJAK MEWAH', icon: '💎', amount: 100000 },
  { id: 39, type: 'city',       name: 'Jakarta (SCBD)',   short: 'JAKARTA',     group: 'birutua',  price: 400000, rent: [50000, 200000, 600000, 1400000, 1700000, 2000000] }
];

// 16 KARTU DANA UMUM (KHAS INDONESIA)
window.DANA_UMUM_CARDS = [
  { title: 'Maju ke START!', desc: 'Langsung maju ke petak START dan terima gaji Rp 200.000.', action: 'move_to', tile: 0, collectStart: true },
  { title: 'Salah Hitung Bank', desc: 'Bank kelebihan potong! Terima pengembalian Rp 200.000.', action: 'gain', amount: 200000 },
  { title: 'Bonus THR Cair!', desc: 'Selamat! Kamu mendapat bonus THR sebesar Rp 100.000.', action: 'gain', amount: 100000 },
  { title: 'Juara Lomba 17-an', desc: 'Menang lomba panjat pinang! Terima hadiah Rp 50.000.', action: 'gain', amount: 50000 },
  { title: 'Pengembalian Pajak', desc: 'Restitusi pajak disetujui. Terima Rp 25.000.', action: 'gain', amount: 25000 },
  { title: 'Hasil Jualan Online', desc: 'Daganganmu laris manis! Terima laba Rp 75.000.', action: 'gain', amount: 75000 },
  { title: 'Warisan Keluarga', desc: 'Kamu menerima warisan tunai sebesar Rp 100.000.', action: 'gain', amount: 100000 },
  { title: 'Hari Ulang Tahun!', desc: 'Selamat ulang tahun! Terima kado Rp 25.000 dari setiap pemain lain.', action: 'collect_all', amount: 25000 },
  { title: 'Kartu Bebas Penjara', desc: 'Simpan kartu ini! Bisa dipakai untuk keluar dari Penjara gratis.', action: 'jail_free' },
  { title: 'Biaya Rumah Sakit', desc: 'Bayar biaya berobat ke kas sebesar Rp 100.000.', action: 'pay', amount: 100000 },
  { title: 'Bayar Uang Sekolah', desc: 'Bayar biaya pendidikan sebesar Rp 50.000.', action: 'pay', amount: 50000 },
  { title: 'Iuran Keamanan RT', desc: 'Bayar iuran ronda & kebersihan Rp 30.000.', action: 'pay', amount: 30000 },
  { title: 'Perbaikan Jalan Lingkungan', desc: 'Bayar Rp 40.000 per Rumah dan Rp 115.000 per Hotel yang kamu miliki.', action: 'repairs', house: 40000, hotel: 115000 },
  { title: 'Kena Razia!', desc: 'Masuk Penjara langsung! Tidak melewati START dan tidak dapat gaji.', action: 'go_jail' },
  { title: 'Cashback Belanja', desc: 'Hoki! Dapat cashback transfer Rp 45.000.', action: 'gain', amount: 45000 },
  { title: 'Traktir Kopi Bareng', desc: 'Bayar Rp 20.000 untuk beli kopi dan gorengan.', action: 'pay', amount: 20000 }
];

// 16 KARTU KESEMPATAN (KHAS INDONESIA)
window.KESEMPATAN_CARDS = [
  { title: 'Maju ke START!', desc: 'Terbang langsung ke START dan terima gaji Rp 200.000.', action: 'move_to', tile: 0, collectStart: true },
  { title: 'Bisnis di Jakarta SCBD', desc: 'Maju langsung ke Jakarta (SCBD)!', action: 'move_to', tile: 39, collectStart: true },
  { title: 'Liburan ke Yogyakarta', desc: 'Maju ke kota Yogyakarta. Jika melewati START, terima Rp 200.000.', action: 'move_to', tile: 18, collectStart: true },
  { title: 'Jalan-Jalan ke Surabaya', desc: 'Maju ke Surabaya. Jika melewati START, terima Rp 200.000.', action: 'move_to', tile: 21, collectStart: true },
  { title: 'Terbang dari Bandara Soetta', desc: 'Maju ke Bandara Soetta. Jika lewat START, terima Rp 200.000.', action: 'move_to', tile: 15, collectStart: true },
  { title: 'Mundur 3 Langkah!', desc: 'Ada jalan ditutup perbaikan! Mundur 3 petak ke belakang.', action: 'move_rel', delta: -3 },
  { title: 'Dividen Saham Bank', desc: 'Bank membagikan dividen keuntungan. Terima Rp 50.000.', action: 'gain', amount: 50000 },
  { title: 'Deposito Jatuh Tempo', desc: 'Tabungan deposito cair! Terima Rp 150.000.', action: 'gain', amount: 150000 },
  { title: 'Kartu Bebas Penjara', desc: 'Simpan kartu ini! Bisa dipakai keluar dari Penjara tanpa bayar denda.', action: 'jail_free' },
  { title: 'Renovasi Semua Properti', desc: 'Bayar Rp 25.000 untuk tiap Rumah dan Rp 100.000 untuk tiap Hotel.', action: 'repairs', house: 25000, hotel: 100000 },
  { title: 'Denda Tilang Elektronik', desc: 'Kena kamera ETLE! Bayar denda Rp 35.000.', action: 'pay', amount: 35000 },
  { title: 'Terpilih Jadi Ketua RT!', desc: 'Syukuran! Bayar Rp 25.000 kepada setiap pemain lain.', action: 'pay_all', amount: 25000 },
  { title: 'Masuk Penjara!', desc: 'Langsung menuju Penjara tanpa melewati START.', action: 'go_jail' },
  { title: 'Pariwisata Bali Ramai!', desc: 'Maju ke Bali (Denpasar). Jika lewat START, terima Rp 200.000.', action: 'move_to', tile: 37, collectStart: true },
  { title: 'Menang Undian Berhadiah', desc: 'Selamat! Kamu dapat hadiah hiburan Rp 100.000.', action: 'gain', amount: 100000 },
  { title: 'Servis Kendaraan', desc: 'Ganti oli dan ban! Bayar Rp 40.000.', action: 'pay', amount: 40000 }
];

window.MONO_ARENAS = {
  nusantara: {
    id: 'nusantara', name: 'Nusantara Cerah', icon: '🏝️',
    sky: 0x7dd3fc, fog: 0xbae6fd, ground: 0x22c55e, boardBg: 0xecfdf5, rim: 0x065f46,
    cardBg: 'from-emerald-500 to-teal-600'
  },
  kota: {
    id: 'kota', name: 'Kota Neon Malam', icon: '🌃',
    sky: 0x0f172a, fog: 0x1e293b, ground: 0x1e293b, boardBg: 0xe2e8f0, rim: 0x0f172a,
    cardBg: 'from-slate-800 to-indigo-700'
  },
  pantai: {
    id: 'pantai', name: 'Pantai Tropis Bali', icon: '🏖️',
    sky: 0x38bdf8, fog: 0x7dd3fc, ground: 0x0284c7, boardBg: 0xfefce8, rim: 0xd97706,
    cardBg: 'from-sky-500 to-amber-500'
  },
  salju: {
    id: 'salju', name: 'Puncak Jaya Salju', icon: '🏔️',
    sky: 0xcbd5e1, fog: 0xe2e8f0, ground: 0xf1f5f9, boardBg: 0xf8fafc, rim: 0x334155,
    cardBg: 'from-slate-500 to-sky-600'
  }
};

window.PLAYER_COLORS = ['#ef4444', '#2563eb', '#16a34a', '#f59e0b'];
window.PLAYER_COLOR_HEX = [0xef4444, 0x2563eb, 0x16a34a, 0xf59e0b];

window.formatRp = function (n) {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n || 0));
  return (neg ? '-Rp ' : 'Rp ') + abs.toLocaleString('id-ID');
};

window.formatRpShort = function (n) {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n || 0));
  let s;
  if (abs >= 1000000) s = (abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 2).replace('.', ',') + ' Jt';
  else if (abs >= 1000) s = Math.round(abs / 1000) + 'rb';
  else s = String(abs);
  return (neg ? '-Rp ' : 'Rp ') + s;
};
