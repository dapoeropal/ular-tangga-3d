// =========================================================================
// MONOPOLI-DATA.JS — EXPLORE KOTA KUDUS 3D (40 LOKASI + 32 KARTU KHAS KUDUS)
// =========================================================================
window.MonoData = (function() {
  const GROUPS = {
    cokelat: { name: 'Kudus Barat & Selatan', color: '#78350f', grad: ['#92400e', '#451a03'], hex: 0x78350f, houseCost: 50000, tiles: [1, 3] },
    birumuda: { name: 'Kawasan Jati & Kretek', color: '#0284c7', grad: ['#38bdf8', '#0369a1'], hex: 0x38bdf8, houseCost: 50000, tiles: [6, 8, 9] },
    pink: { name: 'Zona Olahraga & Taman', color: '#db2777', grad: ['#f472b6', '#be185d'], hex: 0xec4899, houseCost: 100000, tiles: [11, 13, 14] },
    oranye: { name: 'Pasar & Kuliner Kota', color: '#ea580c', grad: ['#fb923c', '#c2410c'], hex: 0xf97316, houseCost: 100000, tiles: [16, 18, 19] },
    merah: { name: 'Wisata Kudus Timur', color: '#dc2626', grad: ['#f87171', '#b91c1c'], hex: 0xef4444, houseCost: 150000, tiles: [21, 23, 24] },
    kuning: { name: 'Pesona Lereng Muria', color: '#ca8a04', grad: ['#facc15', '#a16207'], hex: 0xeab308, houseCost: 150000, tiles: [26, 27, 29] },
    hijau: { name: 'Muria & Kota Modern', color: '#15803d', grad: ['#4ade80', '#166534'], hex: 0x16a34a, houseCost: 200000, tiles: [31, 32, 34] },
    birutua: { name: 'Ikon Sultan Kudus', color: '#1d4ed8', grad: ['#60a5fa', '#1e3a8a'], hex: 0x1d4ed8, houseCost: 200000, tiles: [37, 39] }
  };
  
  const TILES = [
    { id: 0, type: 'start', name: 'Gerbang GKKK (START)', short: 'START GKKK', icon: '🏁', sub: 'Gaji +200rb', landmark: 'Gerbang Kudus Kota Kretek', lm: 'gkkk_gate' },
    { id: 1, type: 'city', name: 'Tanjung Karang', short: 'TJ. KARANG', group: 'cokelat', price: 60000, rent: [2000, 10000, 30000, 90000, 160000, 250000], landmark: 'Sentra Lentog Tanjung', lm: 'kuliner_lentog', img: './img/kudus/tanjung_karang.jpg' },
    { id: 2, type: 'dana', name: 'Dana Umum', short: 'DANA UMUM', icon: '🏛️', landmark: 'Kas Warga Kudus', lm: 'chest' },
    { id: 3, type: 'city', name: 'Kaliwungu', short: 'KALIWUNGU', group: 'cokelat', price: 60000, rent: [4000, 20000, 60000, 180000, 320000, 450000], landmark: 'Desa Wisata Kaliwungu', lm: 'desa_kaliwungu', img: './img/kudus/kaliwungu.jpg' },
    { id: 4, type: 'tax', name: 'Retribusi Parkir', short: 'PARKIR KOTA', icon: '💸', amount: 150000, landmark: 'Kas Retribusi Kota', lm: 'coins_tax' },
    { id: 5, type: 'transport', name: 'Terminal Jati', short: 'TERM. JATI', icon: '🚌', price: 200000, landmark: 'Terminal Induk Jati Kudus', lm: 'bus_jati', img: './img/kudus/terminal_jati.jpg' },
    { id: 6, type: 'city', name: 'Kawasan Jati', short: 'JATI KUDUS', group: 'birumuda', price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Kawasan Industri & Bisnis Jati', lm: 'kaw_jati', img: './img/kudus/kawasan_jati.jpg' },
    { id: 7, type: 'kesempatan', name: 'Kesempatan', short: 'KESEMPATAN', icon: '❓', landmark: 'Kartu Hoki Kudus', lm: 'qmark' },
    { id: 8, type: 'city', name: 'Museum Kretek', short: 'MUS. KRETEK', group: 'birumuda', price: 100000, rent: [6000, 30000, 90000, 270000, 400000, 550000], landmark: 'Rumah Adat Joglo Pencu', lm: 'museum_kretek', img: './img/kudus/museum_kretek.jpg' },
    { id: 9, type: 'city', name: 'Taman Krida', short: 'TMN. KRIDA', group: 'birumuda', price: 120000, rent: [8000, 40000, 100000, 300000, 450000, 600000], landmark: 'Taman Krida Wisata Wergu', lm: 'taman_krida', img: './img/kudus/taman_krida.jpg' },

    { id: 10, type: 'jail', name: 'POLRES KUDUS', short: 'POLRES', icon: '🚔', sub: 'Hanya Lewat', landmark: 'Pos Tilang Polres Kudus', lm: 'jail_cell' },
    { id: 11, type: 'city', name: 'GOR & Stadion Wergu', short: 'GOR WERGU', group: 'pink', price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Stadion Wergu & GOR Bung Karno', lm: 'gor_wergu', img: './img/kudus/gor_wergu.jpg' },
    { id: 12, type: 'utility', name: 'PLN UP3 Kudus', short: 'PLN KUDUS', icon: '⚡', price: 150000, landmark: 'Gardu Listrik Kudus', lm: 'pln', img: './img/kudus/pln_kudus.jpg' },
    { id: 13, type: 'city', name: 'Bae & Kampus UMK', short: 'BAE • UMK', group: 'pink', price: 140000, rent: [10000, 50000, 150000, 450000, 625000, 750000], landmark: 'Universitas Muria Kudus', lm: 'kampus_umk', img: './img/kudus/kampus_umk.jpg' },
    { id: 14, type: 'city', name: 'Taman Oasis', short: 'TMN. OASIS', group: 'pink', price: 160000, rent: [12000, 60000, 180000, 500000, 700000, 900000], landmark: 'Taman Oasis Djarum', lm: 'taman_oasis', img: './img/kudus/taman_oasis.jpg' },
    { id: 15, type: 'transport', name: 'Stasiun Kudus', short: 'ST. KUDUS', icon: '🚆', price: 200000, landmark: 'Stasiun Kereta Tua Kudus', lm: 'train', img: './img/kudus/stasiun_kudus.jpg' },
    { id: 16, type: 'city', name: 'Pasar Kliwon', short: 'PSR. KLIWON', group: 'oranye', price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Pusat Grosir Pasar Kliwon', lm: 'pasar_kliwon', img: './img/kudus/pasar_kliwon.jpg' },
    { id: 17, type: 'dana', name: 'Dana Umum', short: 'DANA UMUM', icon: '🏛️', landmark: 'Kas Warga Kudus', lm: 'chest' },
    { id: 18, type: 'city', name: 'Pasar Bitingan', short: 'BITINGAN', group: 'oranye', price: 180000, rent: [14000, 70000, 200000, 550000, 750000, 950000], landmark: 'Pasar Induk & Kuliner Malam', lm: 'pasar_bitingan', img: './img/kudus/pasar_bitingan.jpg' },
    { id: 19, type: 'city', name: 'Jl. Sunan Kudus', short: 'SENTRA JENANG', group: 'oranye', price: 200000, rent: [16000, 80000, 220000, 600000, 800000, 1000000], landmark: 'Sentra Jenang & Soto Kudus', lm: 'sentra_jenang', img: './img/kudus/sentra_jenang.jpg' },

    { id: 20, type: 'parking', name: 'ALUN-ALUN BEBAS', short: 'ALUN-ALUN', icon: '🅿️', sub: 'Jackpot!', landmark: 'Taman Santai Alun-Alun', lm: 'parking_spot' },
    { id: 21, type: 'city', name: 'Museum Patiayam', short: 'PATIAYAM', group: 'merah', price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Situs Fosil Gajah Purba', lm: 'patiayam', img: './img/kudus/museum_patiayam.jpg' },
    { id: 22, type: 'kesempatan', name: 'Kesempatan', short: 'KESEMPATAN', icon: '❓', landmark: 'Kartu Hoki Kudus', lm: 'qmark' },
    { id: 23, type: 'city', name: 'Waduk Logung', short: 'WDK. LOGUNG', group: 'merah', price: 220000, rent: [18000, 90000, 250000, 700000, 875000, 1050000], landmark: 'Bendungan Logung Dawe', lm: 'waduk_logung', img: './img/kudus/waduk_logung.jpg' },
    { id: 24, type: 'city', name: 'Kretek Waterpark', short: 'WATERPARK', group: 'merah', price: 240000, rent: [20000, 100000, 300000, 750000, 925000, 1100000], landmark: 'Wahana Air Kretek Waterpark', lm: 'waterpark', img: './img/kudus/kretek_waterpark.jpg' },
    { id: 25, type: 'transport', name: 'Terminal Colo', short: 'TERM. COLO', icon: '🏍️', price: 200000, landmark: 'Pangkalan Ojek Gunung Muria', lm: 'ojek_colo', img: './img/kudus/terminal_colo.jpg' },
    { id: 26, type: 'city', name: 'Pijar Park Kajar', short: 'PIJAR PARK', group: 'kuning', price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Hutan Pinus & Kopi Pijar Park', lm: 'pijar_park', img: './img/kudus/pijar_park.jpg' },
    { id: 27, type: 'city', name: 'Air Terjun Montel', short: 'CURUG MONTEL', group: 'kuning', price: 260000, rent: [22000, 110000, 330000, 800000, 975000, 1150000], landmark: 'Air Terjun Montel Colo', lm: 'montel', img: './img/kudus/air_terjun_montel.jpg' },
    { id: 28, type: 'utility', name: 'PDAM Tirta Muria', short: 'PDAM MURIA', icon: '💧', price: 150000, landmark: 'Mata Air Pegunungan Muria', lm: 'pdam', img: './img/kudus/pdam_muria.jpg' },
    { id: 29, type: 'city', name: 'Desa Rahtawu', short: 'RAHTAWU', group: 'kuning', price: 280000, rent: [24000, 120000, 360000, 850000, 1025000, 1200000], landmark: 'Puncak Abiyoso & Kali Gelis', lm: 'rahtawu', img: './img/kudus/desa_rahtawu.jpg' },

    { id: 30, type: 'gotojail', name: 'RAZIA SIMPANG 7', short: 'KENA RAZIA', icon: '🚨', sub: 'Ke Polres!', landmark: 'Patroli Lalu Lintas Kudus', lm: 'police_car' },
    { id: 31, type: 'city', name: 'Makam Sunan Muria', short: 'SUNAN MURIA', group: 'hijau', price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Wisata Religi Colo Muria', lm: 'sunan_muria', img: './img/kudus/sunan_muria.jpg' },
    { id: 32, type: 'city', name: 'The Hills Vaganza', short: 'HILLS VAGANZA', group: 'hijau', price: 300000, rent: [26000, 130000, 390000, 900000, 1100000, 1275000], landmark: 'Taman Wisata Kajar Muria', lm: 'hills_vaganza', img: './img/kudus/hills_vaganza.jpg' },
    { id: 33, type: 'dana', name: 'Dana Umum', short: 'DANA UMUM', icon: '🏛️', landmark: 'Kas Warga Kudus', lm: 'chest' },
    { id: 34, type: 'city', name: 'Kudus Ext. Mall', short: 'KUDUS MALL', group: 'hijau', price: 320000, rent: [28000, 150000, 450000, 1000000, 1200000, 1400000], landmark: 'Kudus Extension Mall', lm: 'mall_kudus', img: './img/kudus/kudus_mall.jpg' },
    { id: 35, type: 'transport', name: 'Jalan Lingkar Kudus', short: 'JLN. LINGKAR', icon: '🛣️', price: 200000, landmark: 'Jalur Cepat Lingkar Kudus', lm: 'lingkar_kudus', img: './img/kudus/jalan_lingkar.jpg' },
    { id: 36, type: 'kesempatan', name: 'Kesempatan', short: 'KESEMPATAN', icon: '❓', landmark: 'Kartu Hoki Kudus', lm: 'qmark' },
    { id: 37, type: 'city', name: 'Simpang Tujuh', short: 'SIMPANG 7', group: 'birutua', price: 350000, rent: [35000, 175000, 500000, 1100000, 1300000, 1500000], landmark: 'Masjid Agung & Pendopo Kudus', lm: 'simpang_tujuh', img: './img/kudus/simpang_tujuh.jpg' },
    { id: 38, type: 'tax', name: 'Pajak Sultan Kota', short: 'PAJAK KOTA', icon: '💎', amount: 100000, landmark: 'Pajak Properti Mewah', lm: 'diamond_tax' },
    { id: 39, type: 'city', name: 'Menara Kudus', short: 'MENARA KUDUS', group: 'birutua', price: 400000, rent: [50000, 200000, 600000, 1400000, 1700000, 2000000], landmark: 'Masjid Al-Aqsha & Menara Kudus', lm: 'menara_kudus', img: './img/kudus/menara_kudus.jpg' }
  ];
  
  const DANA_CARDS = [
    { title: 'Maju ke Gerbang GKKK!', desc: 'Langsung menuju Gerbang Kudus Kota Kretek (START) dan terima gaji Rp 200.000.', action: 'move_to', tile: 0, collectStart: true },
    { title: 'Borong Jenang Mubarok Laris!', desc: 'Oleh-oleh jenangmu diborong rombongan wisata! Terima laba Rp 200.000.', action: 'gain', amount: 200000 },
    { title: 'Bonus THR Cair!', desc: 'Alhamdulillah! Kamu mendapat bonus THR sebesar Rp 100.000.', action: 'gain', amount: 100000 },
    { title: 'Juara Badminton di GOR Wergu', desc: 'Menang turnamen ganda putra Kudus! Terima hadiah Rp 75.000.', action: 'gain', amount: 75000 },
    { title: 'Hasil Panen Jeruk & Kopi Muria', desc: 'Kopi robusta Colo laris manis! Terima keuntungan Rp 100.000.', action: 'gain', amount: 100000 },
    { title: 'Jualan Baju Pasar Kliwon Ramai', desc: 'Toko grosirmu ramai pembeli dari luar kota! Terima Rp 75.000.', action: 'gain', amount: 75000 },
    { title: 'Cashback Belanja di Mall', desc: 'Dapat promo cashback saat belanja di Kudus Extension Mall! Terima Rp 45.000.', action: 'gain', amount: 45000 },
    { title: 'Tasyakuran & Ulang Tahun!', desc: 'Selamat! Terima angpao kado Rp 25.000 dari setiap pemain lain.', action: 'collect_all', amount: 25000 },
    { title: 'Surat Bebas Tilang', desc: 'Simpan kartu ini! Bisa dipakai keluar dari Polres Kudus secara gratis.', action: 'jail_free' },
    { title: 'Traktir Soto Kerbau & Es', desc: 'Traktir teman-teman makan Soto Kudus! Bayar Rp 50.000.', action: 'pay', amount: 50000 },
    { title: 'Borong Lentog Tanjung Pagi', desc: 'Beli Lentog Tanjung & sate telur puyuh buat sekeluarga! Bayar Rp 30.000.', action: 'pay', amount: 30000 },
    { title: 'Iuran Festival Dandangan', desc: 'Patungan meramaikan tradisi Dandangan Kudus. Bayar Rp 40.000.', action: 'pay', amount: 40000 },
    { title: 'Renovasi Rumah & Kios', desc: 'Bayar Rp 40.000 per Rumah dan Rp 115.000 per Hotel yang kamu miliki.', action: 'repairs', house: 40000, hotel: 115000 },
    { title: 'Kena Razia Lampu Merah!', desc: 'Langsung menuju Polres Kudus tanpa melewati START.', action: 'go_jail' },
    { title: 'Dapat Hadiah Jalan Sehat', desc: 'Menang doorprize Car Free Day Simpang Tujuh! Terima Rp 50.000.', action: 'gain', amount: 50000 },
    { title: 'Ngopi Santai di Pijar Park', desc: 'Bayar Rp 25.000 untuk kopi Muria dan mendoan hangat.', action: 'pay', amount: 25000 }
  ];
  
  const KES_CARDS = [
    { title: 'Pulang ke Gerbang GKKK!', desc: 'Langsung melesat ke START dan terima gaji Rp 200.000.', action: 'move_to', tile: 0, collectStart: true },
    { title: 'Ziarah ke Menara Kudus', desc: 'Maju langsung ke kawasan Menara Kudus!', action: 'move_to', tile: 39, collectStart: true },
    { title: 'Nongkrong di Simpang Tujuh', desc: 'Maju ke Alun-Alun Simpang Tujuh! Jika lewat START terima Rp 200.000.', action: 'move_to', tile: 37, collectStart: true },
    { title: 'Camping di Pijar Park', desc: 'Maju ke Pijar Park Kajar! Jika lewat START terima Rp 200.000.', action: 'move_to', tile: 26, collectStart: true },
    { title: 'Jalan Sore di Taman Oasis', desc: 'Maju ke Taman Oasis Djarum! Jika lewat START terima Rp 200.000.', action: 'move_to', tile: 14, collectStart: true },
    { title: 'Macet Pasar Bitingan! Mundur 3', desc: 'Jalan sedang ramai bongkar muat! Mundur 3 petak ke belakang.', action: 'move_rel', delta: -3 },
    { title: 'Bonus Proyek Kota', desc: 'Proyek bisnismu di Kudus sukses besar! Terima Rp 150.000.', action: 'gain', amount: 150000 },
    { title: 'Dividen Koperasi Kudus', desc: 'SHU tahunan cair! Terima Rp 50.000.', action: 'gain', amount: 50000 },
    { title: 'Surat Bebas Tilang', desc: 'Simpan kartu ini! Bisa dipakai keluar dari Polres Kudus tanpa denda.', action: 'jail_free' },
    { title: 'Perawatan Properti Kota', desc: 'Bayar Rp 25.000 per Rumah dan Rp 100.000 per Hotel yang kamu miliki.', action: 'repairs', house: 25000, hotel: 100000 },
    { title: 'Kena Kamera ETLE Simpang 7', desc: 'Lupa pasang sabuk pengaman! Bayar denda Rp 35.000.', action: 'pay', amount: 35000 },
    { title: 'Traktir Bakmi Jowo Bareng!', desc: 'Bayar Rp 25.000 kepada setiap pemain lain buat makan malam.', action: 'pay_all', amount: 25000 },
    { title: 'Razia Lalu Lintas!', desc: 'Langsung menuju Polres Kudus tanpa melewati START.', action: 'go_jail' },
    { title: 'Beli Oleh-Oleh di Jl. Sunan Kudus', desc: 'Maju ke Sentra Jenang & Soto! Jika lewat START terima Rp 200.000.', action: 'move_to', tile: 19, collectStart: true },
    { title: 'Naik Bus dari Terminal Jati', desc: 'Maju ke Terminal Jati! Jika lewat START terima Rp 200.000.', action: 'move_to', tile: 5, collectStart: true },
    { title: 'Servis Kendaraan di Kudus', desc: 'Ganti oli sebelum naik ke Colo! Bayar Rp 40.000.', action: 'pay', amount: 40000 }
  ];
  
  // Key tetap kompatibel penuh dengan monopoli-game.js & monopoli-mabar.js!
  const ARENAS = {
    nusantara: { id: 'nusantara', name: 'Kudus Cerah', icon: '🕌', sky: 0x7dd3fc, fog: 0xbae6fd, ground: 0x4ade80, rim: 0x7c2d12, gold: 0xfacc15, water: 0x22c55e, cardBg: 'from-amber-600 to-red-700' },
    muria: { id: 'muria', name: 'Lereng Muria', icon: '⛰️', sky: 0x93c5fd, fog: 0xbfdbfe, ground: 0x15803d, rim: 0x14532d, gold: 0x86efac, water: 0x16a34a, cardBg: 'from-emerald-600 to-teal-700' },
    kota: { id: 'kota', name: 'Simpang 7 Malam', icon: '🌃', sky: 0x0f172a, fog: 0x1e293b, ground: 0x1e293b, rim: 0x0f172a, gold: 0x38bdf8, water: 0x1e293b, cardBg: 'from-slate-800 to-indigo-700' },
    pantai: { id: 'pantai', name: 'Senja Kretek', icon: '🌇', sky: 0xfb923c, fog: 0xfdba74, ground: 0x65a30d, rim: 0x9a3412, gold: 0xfde047, water: 0x4d7c0f, cardBg: 'from-orange-500 to-rose-600' }
  };
  
  function formatRp(n) {
    return (n < 0 ? '-Rp ' : 'Rp ') + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
  }
  
  function formatRpShort(n) {
    const neg = n < 0,
      abs = Math.abs(Math.round(n || 0));
    let s;
    if (abs >= 1000000) s = (abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 2).replace('.', ',') + ' Jt';
    else if (abs >= 1000) s = Math.round(abs / 1000) + 'rb';
    else s = String(abs);
    return (neg ? '-Rp ' : 'Rp ') + s;
  }
  
  return {
    GROUPS,
    TILES,
    DANA_CARDS,
    KES_CARDS,
    ARENAS,
    PLAYER_COLORS: ['#ef4444', '#2563eb', '#16a34a', '#f59e0b'],
    PLAYER_COLOR_HEX: [0xef4444, 0x2563eb, 0x16a34a, 0xf59e0b],
    formatRp,
    formatRpShort
  };
})();