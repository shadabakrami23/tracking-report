// null entries render as dividers
export const ZONES = [
  { flag: '🇮🇳', short: 'IST',  label: 'India Standard Time',      offset: 5.5  },
  { flag: '🇦🇪', short: 'GST',  label: 'UAE / Dubai',               offset: 4    },
  null,
  { flag: '🇸🇦', short: 'AST',  label: 'Saudi Arabia / Kuwait',     offset: 3    },
  { flag: '🇶🇦', short: 'AST',  label: 'Qatar / Bahrain',           offset: 3    },
  { flag: '🇴🇲', short: 'GST',  label: 'Oman / Muscat',             offset: 4    },
  null,
  { flag: '🌐',  short: 'UTC',  label: 'UTC',                       offset: 0    },
  { flag: '🇬🇧', short: 'GMT',  label: 'UK / Portugal',             offset: 0    },
  { flag: '🇩🇪', short: 'CET',  label: 'Germany / France / Italy',  offset: 1    },
  { flag: '🇬🇷', short: 'EET',  label: 'Greece / Romania',          offset: 2    },
  null,
  { flag: '🇺🇸', short: 'EST',  label: 'New York / Eastern',        offset: -5   },
  { flag: '🇺🇸', short: 'CST',  label: 'Chicago / Central',         offset: -6   },
  { flag: '🇺🇸', short: 'PST',  label: 'Los Angeles / Pacific',     offset: -8   },
  null,
  { flag: '🇸🇬', short: 'SGT',  label: 'Singapore',                 offset: 8    },
  { flag: '🇯🇵', short: 'JST',  label: 'Japan / Korea',             offset: 9    },
  { flag: '🇦🇺', short: 'AEST', label: 'Sydney / Melbourne',        offset: 10   },
  null,
  { flag: '⚙️',  short: 'Custom', label: 'Custom Offset',           offset: null },
]

export const DEFAULT_ZONE = ZONES[0] // IST
