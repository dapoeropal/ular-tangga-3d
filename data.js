// =========================================================================
// 5 KARAKTER MOBIL HOT WHEELS 3D (INDEX 40–44)
// =========================================================================
(function addHotWheelsCharacters() {
  if (typeof CHARACTERS === 'undefined' || CHARACTERS.some(c => c.id === 'hw_twinmill')) return;

  const hotWheelsList = [
    {
      id: 'hw_twinmill',
      label: 'Twin Mill Flame',
      defaultName: 'Twin Mill',
      evoLabel: 'Twin Mill Gold Supercharged',
      emoji: '🔥',
      isCar: true,
      isHotWheels: true,
      color: 0xf97316,
      bg: 'bg-orange-200',
      cardClass: 'bg-orange-50 border-orange-300',
      turnBorder: 'border-orange-500'
    },
    {
      id: 'hw_boneshaker',
      label: 'Bone Shaker Rod',
      defaultName: 'Bone Shaker',
      evoLabel: 'Bone Shaker Hellfire',
      emoji: '💀',
      isCar: true,
      isHotWheels: true,
      color: 0xdc2626,
      bg: 'bg-rose-200',
      cardClass: 'bg-slate-100 border-rose-400',
      turnBorder: 'border-red-600'
    },
    {
      id: 'hw_shark',
      label: 'Sharkruiser Jaw',
      defaultName: 'Sharkruiser',
      evoLabel: 'Megalodon Turbo',
      emoji: '🦈',
      isCar: true,
      isHotWheels: true,
      color: 0x0284c7,
      bg: 'bg-sky-200',
      cardClass: 'bg-sky-50 border-sky-400',
      turnBorder: 'border-sky-500'
    },
    {
      id: 'hw_deora',
      label: 'Deora II Wave',
      defaultName: 'Deora II',
      evoLabel: 'Deora II Hydro Jet',
      emoji: '🏄',
      isCar: true,
      isHotWheels: true,
      color: 0x06b6d4,
      bg: 'bg-cyan-200',
      cardClass: 'bg-cyan-50 border-cyan-400',
      turnBorder: 'border-cyan-500'
    },
    {
      id: 'hw_cyber',
      label: 'Nitro Cyber X',
      defaultName: 'Nitro Cyber',
      evoLabel: 'Hyper Cyber Overdrive',
      emoji: '⚡',
      isCar: true,
      isHotWheels: true,
      color: 0x9333ea,
      bg: 'bg-purple-200',
      cardClass: 'bg-purple-50 border-purple-400',
      turnBorder: 'border-purple-500'
    }
  ];

  hotWheelsList.forEach(hw => {
    CHARACTERS.push(hw);
    if (typeof DEFAULT_NAMES_SET !== 'undefined' && DEFAULT_NAMES_SET instanceof Set) {
      DEFAULT_NAMES_SET.add(hw.defaultName);
    }
  });
})();
