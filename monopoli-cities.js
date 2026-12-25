// =========================================================================
// MONOPOLI-CITIES.JS V1.0 — SISTEM MULTI-KOTA (KUDUS, SEMARANG, YOGYAKARTA)
// Plug-in aman: otomatis menyalin Kota Kudus dari monopoli-data.js tanpa
// mengubah file aslinya, lalu menukar TILES, GROUPS, KARTU & EVENT in-place!
// =========================================================================
window.MonoCities = (function () {
  const Data = window.MonoData;
  if (!Data || !Array.isArray(Data.TILES) || !Data.GROUPS) {
    console.error('MonoCities: monopoli-data.js harus dimuat lebih dulu!');
    return null;
  }

  // Ambil nama key 8 komplek warna persis dari monopoli-data.js agar 100% sinkron
  const GKEYS = [
    Data.TILES[1]?.group  || 'cokelat',
    Data.TILES[6]?.group  || 'birumuda',
    Data.TILES[11]?.group || 'pink',
    Data.TILES[16]?.group || 'oranye',
    Data.TILES[21]?.group || 'merah',
    Data.TILES[26]?.group || 'kuning',
    Data.TILES[31]?.group || 'hijau',
    Data.TILES[37]?.group || 'birutua'
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Snapshot data asli Kota Kudus dari monopoli-data.js
  const KUDUS_ORIG = {
    tiles: deepClone(Data.TILES),
    groups: deepClone(Data.GROUPS),
    danaCards: deepClone(Data.DANA_CARDS || []),
    kesCards: deepClone(Data.KES_CARDS || [])
  };

  function makeGroups(namesArr) {
    const out = deepClone(KUDUS_ORIG.groups);
    GKEYS.forEach((gk, idx) => {
      if (out[gk] && namesArr[idx]) out[gk].name = namesArr[idx];
    });
    return out;
  }

  // =======================================================================
  // 1. KOTA SEMARANG (40 PETAK IKONIK + KARTU + EVENT)
  // =======================================================================
  const SEMARANG_TILES = [
    { id: 0,  name: 'Tugu Muda (START)', short: 'START', type: 'start', icon: '🏛️', sub: '+Rp 200rb', landmark: 'Tugu Muda Semarang', lm: 'tugu_muda_gate' },
    { id: 1,  name: 'Kampung Pelangi', short: 'Kpg Pelangi', type: 'city', group: GKEYS[0], price: 60000, rent: [2000, 10000, 30000, 90000, 160000, 250000], landmark: 'Kampung Warna-Warni', lm: 'kpg_pelangi', icon: '🌈' },
    { id: 2,  name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Kota Semarang', lm: 'chest', icon: '🏛️' },
    { id: 3,  name: 'Pantai Marina', short: 'P. Marina', type: 'city', group: GKEYS[0], price: 60000, rent: [4000, 20000, 60000, 180000, 320000, 450000], landmark: 'Dermaga Pesisir Marina', lm: 'pantai_marina', icon: '🌊' },
    { id: 4,  name: 'Pajak Kota Atlas', short: 'Pajak Kota', type: 'tax', amount: 200000, landmark: 'Retribusi Daerah', lm: 'coins_tax', icon: '💸' },
    { id: 5,  name: 'Terminal Terboyo', short: 'Term Terboyo', type: 'transport', price: 200000, landmark: 'Terminal Bus Pantura', lm: 'bus_jati', icon: '🚌' },
    { id: 6,  name: 'Puri Maerokoco', short: 'Maerokoco', type: 'city', group: GKEYS[1], price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Miniatur Jateng & Mangrove', lm: 'maerokoco', icon: '🌿' },
    { id: 7,  name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Semarang', lm: 'qmark', icon: '❓' },
    { id: 8,  name: 'Pantai Maron', short: 'P. Maron', type: 'city', group: GKEYS[1], price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Pesisir Tambak Maron', lm: 'pantai_marina', icon: '🏖️' },
    { id: 9,  name: 'Masjid Kauman', short: 'M. Kauman', type: 'city', group: GKEYS[1], price: 120000, rent: [8000, 40000, 100000, 300000, 450000, 600000], landmark: 'Masjid Agung Kauman', lm: 'masjid_kauman', icon: '🕌' },
    { id: 10, name: 'Polrestabes SMG', short: 'PENJARA', type: 'jail', icon: '🚔', sub: 'Kunjungan', landmark: 'Polrestabes Semarang', lm: 'jail_cell' },
    { id: 11, name: 'Stadion Jatidiri', short: 'Jatidiri', type: 'city', group: GKEYS[2], price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Markas PSIS Semarang', lm: 'gor_wergu', icon: '🏟️' },
    { id: 12, name: 'PLN Jateng DIY', short: 'PLN SMG', type: 'utility', price: 150000, landmark: 'Gardu Induk Listrik', lm: 'pln', icon: '⚡' },
    { id: 13, name: 'Kampus UNDIP', short: 'UNDIP', type: 'city', group: GKEYS[2], price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Tembalang Diponegoro', lm: 'kampus_umk', icon: '🎓' },
    { id: 14, name: 'Taman Indonesia Kaya', short: 'Tmn Ind Kaya', type: 'city', group: GKEYS[2], price: 160000, rent: [12000, 60000, 180000, 500000, 700000, 900000], landmark: 'Panggung Seni Menteri Supeno', lm: 'taman_krida', icon: '🎭' },
    { id: 15, name: 'Stasiun Tawang', short: 'Sta. Tawang', type: 'transport', price: 200000, landmark: 'Stasiun Kolonial Tawang', lm: 'stasiun_tawang', icon: '🚆' },
    { id: 16, name: 'Pasar Johar', short: 'Psr Johar', type: 'city', group: GKEYS[3], price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Cagar Budaya Pasar Johar', lm: 'pasar_kliwon', icon: '🛍️' },
    { id: 17, name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Kota Semarang', lm: 'chest', icon: '🏛️' },
    { id: 18, name: 'Pecinan Semawis', short: 'Semawis', type: 'city', group: GKEYS[3], price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Pasar Malam Semawis', lm: 'semawis', icon: '🏮' },
    { id: 19, name: 'Jl. Pandanaran', short: 'Pandanaran', type: 'city', group: GKEYS[3], price: 200000, rent: [16000, 80000, 220000, 600000, 800000, 1000000], landmark: 'Pusat Bandeng & Lumpia', lm: 'sentra_jenang', icon: '🐟' },
    { id: 20, name: 'Simpang Lima Bebas', short: 'PARKIR', type: 'parking', icon: '🅿️', sub: 'Jackpot!', landmark: 'Lapangan Pancasila', lm: 'parking_spot' },
    { id: 21, name: 'Gua Kreo', short: 'Gua Kreo', type: 'city', group: GKEYS[4], price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Jembatan Merah & Kera', lm: 'gua_kreo', icon: '🐒' },
    { id: 22, name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Semarang', lm: 'qmark', icon: '❓' },
    { id: 23, name: 'Waduk Jatibarang', short: 'Jatibarang', type: 'city', group: GKEYS[4], price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Bendungan Gunungpati', lm: 'waduk_logung', icon: '🌊' },
    { id: 24, name: 'Brown Canyon', short: 'Brown Canyon', type: 'city', group: GKEYS[4], price: 240000, rent: [20000, 100000, 300000, 750000, 925000, 1100000], landmark: 'Tebing Eksotis Tembalang', lm: 'brown_canyon', icon: '🏜️' },
    { id: 25, name: 'Bandara A. Yani', short: 'Bandara SRG', type: 'transport', price: 200000, landmark: 'Bandara Terapung A. Yani', lm: 'bandara_smg', icon: '✈️' },
    { id: 26, name: 'Dusun Semilir', short: 'Dsn Semilir', type: 'city', group: GKEYS[5], price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Stupa Kaca & Perosotan', lm: 'dusun_semilir', icon: '🌈' },
    { id: 27, name: 'Gedong Songo', short: 'Gedong Songo', type: 'city', group: GKEYS[5], price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Candi Lereng Ungaran', lm: 'gedong_songo', icon: '🛕' },
    { id: 28, name: 'PDAM Tirta Moedal', short: 'PDAM SMG', type: 'utility', price: 150000, landmark: 'Air Bersih Semarang', lm: 'pdam', icon: '💧' },
    { id: 29, name: 'Umbul Sidomukti', short: 'Sidomukti', type: 'city', group: GKEYS[5], price: 280000, rent: [24000, 120000, 360000, 850000, 1025000, 1200000], landmark: 'Kolam Langit Bandungan', lm: 'rahtawu', icon: '⛰️' },
    { id: 30, name: 'Razia Simpang 5', short: 'PENJARA!', type: 'gotojail', icon: '🚨', sub: 'Masuk Sel!', landmark: 'Patroli Kota Atlas', lm: 'police_car' },
    { id: 31, name: 'Sam Poo Kong', short: 'Sam Poo Kong', type: 'city', group: GKEYS[6], price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Kelenteng Laksamana Cheng Ho', lm: 'sampookong', icon: '🏯' },
    { id: 32, name: 'Kota Lama Blenduk', short: 'Kota Lama', type: 'city', group: GKEYS[6], price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Gereja Blenduk & Little Netherland', lm: 'gereja_blenduk', icon: '⛪' },
    { id: 33, name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Kota Semarang', lm: 'chest', icon: '🏛️' },
    { id: 34, name: 'Paragon & DP Mall', short: 'Paragon Mall', type: 'city', group: GKEYS[6], price: 320000, rent: [28000, 150000, 450000, 1000000, 1200000, 1400000], landmark: 'Pusat Belanja Jl. Pemuda', lm: 'mall_kudus', icon: '🏬' },
    { id: 35, name: 'Pelabuhan Tj. Emas', short: 'Tj. Emas', type: 'transport', price: 200000, landmark: 'Pelabuhan Laut Semarang', lm: 'pelabuhan_smg', icon: '🚢' },
    { id: 36, name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Semarang', lm: 'qmark', icon: '❓' },
    { id: 37, name: 'Masjid Agung (MAJT)', short: 'MAJT SMG', type: 'city', group: GKEYS[7], price: 350000, rent: [35000, 175000, 500000, 1100000, 1300000, 1500000], landmark: 'Payung Hidrolik & Menara Asmaul Husna', lm: 'majt_smg', icon: '🕌' },
    { id: 38, name: 'Pajak Kemewahan', short: 'Pajak Mewah', type: 'tax', amount: 100000, landmark: 'Pajak Properti Elit', lm: 'diamond_tax', icon: '💎' },
    { id: 39, name: 'Lawang Sewu', short: 'Lawang Sewu', type: 'city', group: GKEYS[7], price: 400000, rent: [50000, 200000, 600000, 1400000, 1700000, 2000000], landmark: 'Ikon Sejarah Pintu Seribu', lm: 'lawang_sewu', icon: '🏛️' }
  ];

  const SEMARANG_DANA = [
    { title: '🥟 Laris Manis Lumpia!', desc: 'Oleh-oleh Lumpia Gang Lombok laris diborong turis! Terima Rp 150.000.', action: 'gain', amount: 150000 },
    { title: '🐟 Bonus Bandeng Presto', desc: 'Penjualan di Jl. Pandanaran tembus target! Terima Rp 100.000.', action: 'gain', amount: 100000 },
    { title: '🏮 Festival Dugderan', desc: 'Kamu jadi sponsor Warak Ngendog! Bayar Rp 50.000.', action: 'pay', amount: 50000 },
    { title: '🎟️ Kartu Bebas Razia', desc: 'Simpan kartu ini untuk keluar dari Polrestabes gratis!', action: 'jail_free' },
    { title: '🎉 Traktir Tahu Gimbal', desc: 'Semua pemain patungan mentraktirmu Rp 30.000/orang!', action: 'collect_all', amount: 30000 },
    { title: '🛠️ Renovasi Kota Lama', desc: 'Biaya perawatan: Rp 25.000/Rumah & Rp 100.000/Hotel.', action: 'repairs', house: 25000, hotel: 100000 },
    { title: '🚆 Kembali ke Tugu Muda', desc: 'Langsung maju ke petak START dan ambil gaji Rp 200.000!', action: 'move_to', tile: 0, collectStart: true },
    { title: '🚔 Kena Tilang Ganjil-Genap', desc: 'Langsung menuju Polrestabes tanpa lewat START!', action: 'go_jail' }
  ];

  const SEMARANG_KES = [
    { title: '🏛️ Wisata Lawang Sewu', desc: 'Jalan-jalan langsung ke Lawang Sewu (Petak 39)!', action: 'move_to', tile: 39, collectStart: true },
    { title: '🏯 Ziarah Sam Poo Kong', desc: 'Maju langsung ke Kelenteng Sam Poo Kong!', action: 'move_to', tile: 31, collectStart: true },
    { title: '🚆 Naik KA dari Tawang', desc: 'Menuju Stasiun Tawang! Lewat START dapat Rp 200.000.', action: 'move_to', tile: 15, collectStart: true },
    { title: '🌊 Macet Pantura!', desc: 'Mundur 3 langkah mencari jalur alternatif.', action: 'move_rel', delta: -3 },
    { title: '💰 Dividen Pelabuhan', desc: 'Ekspor Tanjung Emas meroket! Terima Rp 150.000.', action: 'gain', amount: 150000 },
    { title: '🍜 Traktir Wingko Babat', desc: 'Bagikan oleh-oleh Rp 25.000 ke tiap pemain lain!', action: 'pay_all', amount: 25000 },
    { title: '🎟️ Surat Izin VIP', desc: 'Simpan kartu ini untuk bebas dari Penjara!', action: 'jail_free' },
    { title: '🚔 Razia Simpang Lima', desc: 'Langsung masuk sel Polrestabes!', action: 'go_jail' }
  ];

  const SEMARANG_EVENTS = [
    { id: 'dandangan', name: '🏮 Festival Dugderan!', desc: 'Sewa zona Pasar, Kuliner & Ikon Semarang naik 1,5×!' },
    { id: 'cfd',       name: '🚲 CFD Simpang Lima', desc: 'Pajak Kota GRATIS & gaji START +Rp 50rb!' },
    { id: 'muria',     name: '🌧️ Hujan Lereng Ungaran', desc: 'Sewa wisata Bandungan diskon 40%, Transport & Utilitas 1,5×!' },
    { id: 'cerah',     name: '☀️ Hari Cerah Kota Atlas', desc: 'Semua tarif sewa & pajak kembali normal.' }
  ];

  // =======================================================================
  // 2. YOGYAKARTA (40 PETAK IKONIK + KARTU + EVENT)
  // =======================================================================
  const JOGJA_TILES = [
    { id: 0,  name: 'Tugu Jogja (START)', short: 'START', type: 'start', icon: '🗼', sub: '+Rp 200rb', landmark: 'Tugu Pal Putih Yogyakarta', lm: 'tugu_jogja_gate' },
    { id: 1,  name: 'Prawirotaman', short: 'Prawirotaman', type: 'city', group: GKEYS[0], price: 60000, rent: [2000, 10000, 30000, 90000, 160000, 250000], landmark: 'Kampung Wisata & Gelato', lm: 'kuliner_lentog', icon: '🍨' },
    { id: 2,  name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Istimewa Jogja', lm: 'chest', icon: '🏛️' },
    { id: 3,  name: 'Kotagede Perak', short: 'Kotagede', type: 'city', group: GKEYS[0], price: 60000, rent: [4000, 20000, 60000, 180000, 320000, 450000], landmark: 'Sentra Kerajinan Perak', lm: 'desa_kaliwungu', icon: '💍' },
    { id: 4,  name: 'Pajak Daerah DIY', short: 'Pajak DIY', type: 'tax', amount: 200000, landmark: 'Retribusi Wisata', lm: 'coins_tax', icon: '💸' },
    { id: 5,  name: 'Terminal Giwangan', short: 'Giwangan', type: 'transport', price: 200000, landmark: 'Terminal Induk Jogja', lm: 'bus_jati', icon: '🚌' },
    { id: 6,  name: 'Gembira Loka Zoo', short: 'Gembira Loka', type: 'city', group: GKEYS[1], price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Kebun Binatang Jogja', lm: 'taman_krida', icon: '🐘' },
    { id: 7,  name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Jogja', lm: 'qmark', icon: '❓' },
    { id: 8,  name: 'Taman Pintar', short: 'Tmn Pintar', type: 'city', group: GKEYS[1], price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Taman Sains Yogyakarta', lm: 'kaw_jati', icon: '🔬' },
    { id: 9,  name: 'Benteng Vredeburg', short: 'Vredeburg', type: 'city', group: GKEYS[1], price: 120000, rent: [8000, 40000, 100000, 300000, 450000, 600000], landmark: 'Museum Benteng Sejarah', lm: 'vredeburg', icon: '🏰' },
    { id: 10, name: 'Polresta Jogja', short: 'PENJARA', type: 'jail', icon: '🚔', sub: 'Kunjungan', landmark: 'Polresta Yogyakarta', lm: 'jail_cell' },
    { id: 11, name: 'Stadion Maguwoharjo', short: 'Maguwoharjo', type: 'city', group: GKEYS[2], price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Stadion Internasional Sleman', lm: 'gor_wergu', icon: '🏟️' },
    { id: 12, name: 'PLN Yogyakarta', short: 'PLN Jogja', type: 'utility', price: 150000, landmark: 'Gardu Listrik DIY', lm: 'pln', icon: '⚡' },
    { id: 13, name: 'Kampus UGM', short: 'Kampus UGM', type: 'city', group: GKEYS[2], price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Balairung Gadjah Mada', lm: 'kampus_umk', icon: '🎓' },
    { id: 14, name: 'Titik Nol Kilometer', short: 'Titik Nol KM', type: 'city', group: GKEYS[2], price: 160000, rent: [12000, 60000, 180000, 500000, 700000, 900000], landmark: 'Jantung Kota Jogja', lm: 'titik_nol', icon: '📍' },
    { id: 15, name: 'Stasiun Tugu', short: 'Sta. Tugu', type: 'transport', price: 200000, landmark: 'Stasiun Utama Yogyakarta', lm: 'stasiun_tugu', icon: '🚆' },
    { id: 16, name: 'Pasar Beringharjo', short: 'Beringharjo', type: 'city', group: GKEYS[3], price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Pasar Batik Tertua Jogja', lm: 'pasar_kliwon', icon: '👘' },
    { id: 17, name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Istimewa Jogja', lm: 'chest', icon: '🏛️' },
    { id: 18, name: 'Gudeg Wijilan', short: 'Gudeg Wijilan', type: 'city', group: GKEYS[3], price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Sentra Kuliner Gudeg', lm: 'sentra_jenang', icon: '🍛' },
    { id: 19, name: 'Bakpia Pathok', short: 'Bakpia Pathok', type: 'city', group: GKEYS[3], price: 200000, rent: [16000, 80000, 220000, 600000, 800000, 1000000], landmark: 'Sentra Oleh-Oleh Bakpia', lm: 'pasar_bitingan', icon: '🥮' },
    { id: 20, name: 'Alun-Alun Kidul', short: 'PARKIR', type: 'parking', icon: '🅿️', sub: 'Jackpot!', landmark: 'Beringin Kembar Alkid', lm: 'parking_spot' },
    { id: 21, name: 'Pantai Parangtritis', short: 'Parangtritis', type: 'city', group: GKEYS[4], price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Gumuk Pasir & Pantai Selatan', lm: 'parangtritis', icon: '🌊' },
    { id: 22, name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Jogja', lm: 'qmark', icon: '❓' },
    { id: 23, name: 'Pantai Indrayanti', short: 'Indrayanti', type: 'city', group: GKEYS[4], price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Pasir Putih Gunungkidul', lm: 'indrayanti', icon: '🏖️' },
    { id: 24, name: 'Hutan Pinus Mangunan', short: 'Mangunan', type: 'city', group: GKEYS[4], price: 240000, rent: [20000, 100000, 300000, 750000, 925000, 1100000], landmark: 'Negeri di Atas Awan Imogiri', lm: 'pijar_park', icon: '🌲' },
    { id: 25, name: 'Bandara YIA', short: 'Bandara YIA', type: 'transport', price: 200000, landmark: 'Yogyakarta International Airport', lm: 'bandara_smg', icon: '✈️' },
    { id: 26, name: 'Kaliurang Merapi', short: 'Kaliurang', type: 'city', group: GKEYS[5], price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Wisata Sejuk Lereng Merapi', lm: 'kaliurang', icon: '⛰️' },
    { id: 27, name: 'Lava Tour Merapi', short: 'Lava Tour', type: 'city', group: GKEYS[5], price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Jeep Wisata Gunung Merapi', lm: 'merapi_lava', icon: '🌋' },
    { id: 28, name: 'PDAM Tirtamarta', short: 'PDAM Jogja', type: 'utility', price: 150000, landmark: 'Air Bersih Yogyakarta', lm: 'pdam', icon: '💧' },
    { id: 29, name: 'HeHa Sky View', short: 'HeHa Sky', type: 'city', group: GKEYS[5], price: 280000, rent: [24000, 120000, 360000, 850000, 1025000, 1200000], landmark: 'Balon Udara & Balkon Kaca', lm: 'hills_vaganza', icon: '🎈' },
    { id: 30, name: 'Razia Malioboro', short: 'PENJARA!', type: 'gotojail', icon: '🚨', sub: 'Masuk Sel!', landmark: 'Patroli Jogja', lm: 'police_car' },
    { id: 31, name: 'Taman Sari Jogja', short: 'Taman Sari', type: 'city', group: GKEYS[6], price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Istana Air Kesultanan', lm: 'taman_sari', icon: '⛲' },
    { id: 32, name: 'Candi Ratu Boko', short: 'Ratu Boko', type: 'city', group: GKEYS[6], price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Gerbang Sunset Ratu Boko', lm: 'ratu_boko', icon: '⛩️' },
    { id: 33, name: 'Dana Umum', short: 'Dana Umum', type: 'dana', landmark: 'Kas Istimewa Jogja', lm: 'chest', icon: '🏛️' },
    { id: 34, name: 'Jl. Malioboro', short: 'Malioboro', type: 'city', group: GKEYS[6], price: 320000, rent: [28000, 150000, 450000, 1000000, 1200000, 1400000], landmark: 'Pusat Wisata & Angkringan', lm: 'malioboro', icon: '🏮' },
    { id: 35, name: 'Andong & TransJogja', short: 'Andong DIY', type: 'transport', price: 200000, landmark: 'Transportasi Khas Jogja', lm: 'andong_jogja', icon: '🐎' },
    { id: 36, name: 'Kesempatan', short: 'Kesempatan', type: 'kesempatan', landmark: 'Kejutan Jogja', lm: 'qmark', icon: '❓' },
    { id: 37, name: 'Keraton Yogyakarta', short: 'Keraton DIY', type: 'city', group: GKEYS[7], price: 350000, rent: [35000, 175000, 500000, 1100000, 1300000, 1500000], landmark: 'Istana Kasultanan Ngayogyakarta', lm: 'keraton_jogja', icon: '👑' },
    { id: 38, name: 'Pajak Istimewa', short: 'Pajak Elit', type: 'tax', amount: 100000, landmark: 'Pajak Properti Elit', lm: 'diamond_tax', icon: '💎' },
    { id: 39, name: 'Candi Prambanan', short: 'Prambanan', type: 'city', group: GKEYS[7], price: 400000, rent: [50000, 200000, 600000, 1400000, 1700000, 2000000], landmark: 'Candi Hindu Terindah Dunia', lm: 'prambanan', icon: '🛕' }
  ];

  const JOGJA_DANA = [
    { title: '🥮 Borongan Bakpia Pathok!', desc: 'Toko bakpiamu ramai dibeli wisatawan! Terima Rp 150.000.', action: 'gain', amount: 150000 },
    { title: '👘 Panen Batik Beringharjo', desc: 'Pesanan batik khas Jogja melonjak! Terima Rp 100.000.', action: 'gain', amount: 100000 },
    { title: '🎭 Nonton Sendratari Ramayana', desc: 'Beli tiket VIP di Prambanan! Bayar Rp 50.000.', action: 'pay', amount: 50000 },
    { title: '🎟️ Kartu Bebas Razia', desc: 'Simpan kartu ini untuk keluar dari Polresta Jogja gratis!', action: 'jail_free' },
    { title: '☕ Traktir Kopi Joss!', desc: 'Semua pemain patungan mentraktirmu Rp 30.000/orang!', action: 'collect_all', amount: 30000 },
    { title: '🛠️ Perawatan Pendopo', desc: 'Biaya renovasi: Rp 25.000/Rumah & Rp 100.000/Hotel.', action: 'repairs', house: 25000, hotel: 100000 },
    { title: '🗼 Kembali ke Tugu Jogja', desc: 'Maju ke petak START dan ambil gaji Rp 200.000!', action: 'move_to', tile: 0, collectStart: true },
    { title: '🚔 Salah Masuk Jalur Malioboro', desc: 'Langsung menuju Polresta tanpa lewat START!', action: 'go_jail' }
  ];

  const JOGJA_KES = [
    { title: '🛕 Tur Candi Prambanan', desc: 'Maju langsung ke Candi Prambanan (Petak 39)!', action: 'move_to', tile: 39, collectStart: true },
    { title: '🏮 Malam di Malioboro', desc: 'Langsung jalan-jalan ke Jl. Malioboro!', action: 'move_to', tile: 34, collectStart: true },
    { title: '🚆 Turun di Stasiun Tugu', desc: 'Menuju Stasiun Tugu! Lewat START dapat Rp 200.000.', action: 'move_to', tile: 15, collectStart: true },
    { title: '🐎 Macet Andong Alkid', desc: 'Mundur 3 langkah menikmati suasana sore.', action: 'move_rel', delta: -3 },
    { title: '💰 Bonus Homestay Jogja', desc: 'Libur panjang penuh terus! Terima Rp 150.000.', action: 'gain', amount: 150000 },
    { title: '🍛 Traktir Gudeg Wijilan', desc: 'Traktir semua pemain lain Rp 25.000/orang!', action: 'pay_all', amount: 25000 },
    { title: '🎟️ Kartu Bebas Penjara', desc: 'Simpan kartu ini untuk bebas dari Penjara!', action: 'jail_free' },
    { title: '🚔 Razia Malioboro', desc: 'Langsung masuk sel Polresta Jogja!', action: 'go_jail' }
  ];

  const JOGJA_EVENTS = [
    { id: 'dandangan', name: '🏮 Sekaten & Grebeg!', desc: 'Sewa zona Pasar, Kuliner & Ikon Jogja naik 1,5×!' },
    { id: 'cfd',       name: '🚲 Malam Minggu Malioboro', desc: 'Pajak Kota GRATIS & gaji START +Rp 50rb!' },
    { id: 'muria',     name: '🌋 Kabut Lereng Merapi', desc: 'Sewa wisata Merapi diskon 40%, Transport & Utilitas 1,5×!' },
    { id: 'cerah',     name: '☀️ Hari Cerah Istimewa', desc: 'Semua tarif sewa & pajak kembali normal.' }
  ];

  const CITIES = {
    kudus: {
      id: 'kudus',
      name: 'Kota Kudus',
      shortName: 'Kudus',
      icon: '🕌',
      badge: '40 Landmark Kudus • Diorama Muria',
      centerSub: 'EXPLORE KOTA KUDUS 3D',
      winnerTitle: 'SULTAN KOTA KUDUS! 🏆',
      grad: 'from-emerald-800 via-teal-700 to-amber-600',
      tiles: KUDUS_ORIG.tiles,
      groups: KUDUS_ORIG.groups,
      danaCards: KUDUS_ORIG.danaCards,
      kesCards: KUDUS_ORIG.kesCards,
      events: [
        { id: 'dandangan', name: '🏮 Festival Dandangan!', desc: 'Sewa zona Pasar, Kuliner & Ikon Kudus naik 1,5×!' },
        { id: 'cfd',       name: '🚲 Car Free Day Simpang 7', desc: 'Pajak Kota GRATIS & gaji START +Rp 50rb!' },
        { id: 'muria',     name: '🌧️ Hujan Lereng Muria', desc: 'Sewa wisata Muria diskon 40%, Transport & Utilitas 1,5×!' },
        { id: 'cerah',     name: '☀️ Hari Cerah Kota Kudus', desc: 'Semua tarif sewa & pajak kembali normal.' }
      ]
    },
    semarang: {
      id: 'semarang',
      name: 'Kota Semarang',
      shortName: 'Semarang',
      icon: '🏛️',
      badge: '40 Landmark Semarang • Simpang 5 & Lawang Sewu',
      centerSub: 'EXPLORE SEMARANG 3D',
      winnerTitle: 'SULTAN KOTA SEMARANG! 🏆',
      grad: 'from-rose-700 via-red-700 to-amber-600',
      tiles: SEMARANG_TILES,
      groups: makeGroups([
        'Pesisir & Pelangi', 'Wisata Barat SMG', 'Kampus & Seni', 'Kuliner & Pecinan',
        'Alam Gunungpati', 'Wisata Bandungan', 'Heritage & Kota Lama', 'Ikon Megah Semarang'
      ]),
      danaCards: SEMARANG_DANA,
      kesCards: SEMARANG_KES,
      events: SEMARANG_EVENTS
    },
    jogja: {
      id: 'jogja',
      name: 'Yogyakarta',
      shortName: 'Jogja',
      icon: '🏯',
      badge: '40 Landmark Jogja • Malioboro, Keraton & Prambanan',
      centerSub: 'EXPLORE YOGYAKARTA 3D',
      winnerTitle: 'SULTAN YOGYAKARTA! 🏆',
      grad: 'from-amber-800 via-orange-700 to-yellow-600',
      tiles: JOGJA_TILES,
      groups: makeGroups([
        'Kampung Wisata', 'Edukasi & Benteng', 'Kampus & Nol KM', 'Batik & Kuliner Jogja',
        'Pantai & Hutan Pinus', 'Lereng Merapi', 'Pusat Wisata Jogja', 'Mahakarya Istimewa'
      ]),
      danaCards: JOGJA_DANA,
      kesCards: JOGJA_KES,
      events: JOGJA_EVENTS
    }
  };

  let activeCityId = 'kudus';

  function setActive(cityId) {
    const city = CITIES[cityId] || CITIES.kudus;
    activeCityId = city.id;

    // Mutasi IN-PLACE supaya seluruh referensi TILES, GROUPS, DANA_CARDS, KES_CARDS langsung ter-update!
    Data.TILES.splice(0, Data.TILES.length, ...deepClone(city.tiles));
    Object.keys(Data.GROUPS).forEach(k => delete Data.GROUPS[k]);
    Object.assign(Data.GROUPS, deepClone(city.groups));
    if (Array.isArray(Data.DANA_CARDS)) Data.DANA_CARDS.splice(0, Data.DANA_CARDS.length, ...deepClone(city.danaCards));
    if (Array.isArray(Data.KES_CARDS)) Data.KES_CARDS.splice(0, Data.KES_CARDS.length, ...deepClone(city.kesCards));

    return city;
  }

  return {
    getAll: () => Object.values(CITIES),
    getById: (id) => CITIES[id] || CITIES.kudus,
    getActiveId: () => activeCityId,
    getActive: () => CITIES[activeCityId] || CITIES.kudus,
    setActive
  };
})();
