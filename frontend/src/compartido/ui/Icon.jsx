/**
 * Set de iconos del diseño. Todos los trazos vienen tal cual del `.dc.html`
 * (viewBox 24, sin relleno, stroke `currentColor`), así que heredan color y se
 * pueden usar en cualquier fondo sin tocar el SVG.
 */

const PATHS = {
  pin: (
    <>
      <path d="M20 10.5c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10.2" r="2.6" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowUpRight: <path d="M7 17 17 7M9 7h8v8" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  route: (
    <>
      <path d="M4 17h5l6-10h5" />
      <circle cx="4" cy="17" r="2" />
      <circle cx="20" cy="7" r="2" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5.5" r="2.6" />
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="18.5" r="2.6" />
      <path d="m8.4 10.8 7.2-4M8.4 13.2l7.2 4" />
    </>
  ),
  // Sitio web y redes. Mismo trazo de 24 y sin relleno que el resto: las marcas
  // oficiales de cada red son a color y con su propia caja, y meterlas aquí
  // rompería la tira de iconos de la ficha.
  web: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </>
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M16.9 7.1h.01" />
    </>
  ),
  facebook: <path d="M14.5 21v-8h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.5 1.6-1.5h1.6V3.3c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.5H8.5V13h2.8v8" />,
  whatsapp: (
    <>
      <path d="M3.5 20.5 5 16.4A8.2 8.2 0 1 1 8 19.3l-4.5 1.2Z" />
      <path d="M9 9c.3 1.6 1.2 3.2 2.6 4.4 1.4 1.2 2.6 1.5 3.4 1.6l1-1.4-2-1.2-.9.9c-.7-.3-1.4-.9-2-1.6l.7-1L10.4 8 9 9Z" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="M21 15.5 16 10l-6.5 7" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="8" rx="2" />
      <rect x="14" y="3" width="7" height="5" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="11" width="7" height="10" rx="2" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v5h5" />
    </>
  ),
  ticket: (
    <>
      <path d="M20 12a8 8 0 1 1-3.2-6.4" />
      <path d="M21 4v5h-5" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.2 2.7-5.8 6-5.8s6 2.6 6 5.8" />
      <path d="M16 5.6a3.2 3.2 0 0 1 0 6.2M21 20c0-2.5-1.6-4.6-3.9-5.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 20c0-3.4 2.9-6.2 6.5-6.2s6.5 2.8 6.5 6.2" />
    </>
  ),
  grupo: (
    <>
      <circle cx="12" cy="7.4" r="2.8" />
      <path d="M6.6 19c0-2.9 2.4-5.2 5.4-5.2s5.4 2.3 5.4 5.2" />
      <path d="M6.4 6.6a2.6 2.6 0 0 0 0 5.2M2.6 17.4c0-2.1 1.3-3.9 3.2-4.7" />
      <path d="M17.6 6.6a2.6 2.6 0 0 1 0 5.2M21.4 17.4c0-2.1-1.3-3.9-3.2-4.7" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 2 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.4-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20 11a2 2 0 1 1 0 4Z" />
    </>
  ),
  logout: <path d="M15 17l5-5-5-5M20 12H9M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.2l3.4 2" />
    </>
  ),
  phone: (
    <path d="M6.5 3.5h3l1.5 4-2 1.4a12 12 0 0 0 6.1 6.1l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" />
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 5.5L20 7" />
    </>
  ),
  navigation: <path d="m3 11 18-8-8 18-2-8-8-2Z" />,
  volume: (
    <>
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
    </>
  ),
  volumeMute: (
    <>
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="M23 9l-6 6M17 9l6 6" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.2 2.7 2.7L16 9.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  heart: (
    <path d="M12 20s-7.5-4.7-7.5-9.4A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 7.5 2.8C19.5 15.3 12 20 12 20Z" />
  ),
  star: <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9Z" />,
  download: <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 19h14" />,
  edit: (
    <>
      <path d="M4 20h4L19 9a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5 4 20Z" />
      <path d="m14.5 6.5 3.5 3.5" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5 2.8 20h18.4L12 4.5Z" />
      <path d="M12 10v4.2M12 17.2v.1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8v.1" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="4" width="16" height="12" rx="3" />
      <path d="M4 10h16M7 20v-2M17 20v-2" />
      <circle cx="8" cy="13.2" r="1" />
      <circle cx="16" cy="13.2" r="1" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.5" r="1.8" />
      <path d="M11 21l1.6-5.4-2.6-2.4.8-4.2 3.2 1.6 2.4 2.2M9.4 12.2 7 14.6M13 15.6 15.4 21" />
    </>
  ),
  wifi: <path d="M4 9.5a12 12 0 0 1 16 0M7 13a8 8 0 0 1 10 0M10.5 16.4a3.5 3.5 0 0 1 3 0M12 19.6v.1" />,
  parking: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M10 16V8.5h2.6a2.6 2.6 0 0 1 0 5.2H10" />
    </>
  ),
  accessible: (
    <>
      <circle cx="12" cy="4.6" r="1.8" />
      <path d="M9 8.5h6M12 8.5v5h4l2 6M12 13.5a4.5 4.5 0 1 0 3.6 7.2" />
    </>
  ),
  bed: (
    <>
      <path d="M3 18V7M3 12h18v6M21 18v-6a3 3 0 0 0-3-3h-6v3" />
      <circle cx="7.5" cy="10" r="1.8" />
    </>
  ),
  utensils: (
    <>
      <path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11" />
      <path d="M17 3c-1.6 1.2-2.5 3-2.5 5.2 0 1.8.8 2.8 2.5 2.8V21" />
    </>
  ),
  layers: <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  tree: (
    <>
      <path d="M12 21v-5.5" />
      <path d="M12 3 6.5 11h11L12 3ZM9 10.5 5 16.5h14l-4-6" />
    </>
  ),
  landmark: (
    <>
      <path d="M3 21h18M4 10h16M12 3 3.5 8h17L12 3Z" />
      <path d="M7 10v8M12 10v8M17 10v8" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-1.8 0-1.6-1.5-1.7-1.5-3 0-1 .8-1.7 1.8-1.7H16a5 5 0 0 0 5-5c0-3.6-4-6.5-9-6.5Z" />
      <circle cx="8" cy="10" r="1" />
      <circle cx="12" cy="7.5" r="1" />
      <circle cx="16" cy="10" r="1" />
    </>
  ),
  mountain: <path d="M2.5 20 9 7.5l4 7 2-3.2L21.5 20H2.5Z" />,
  shoppingBag: (
    <>
      <path d="M5 7h14l-1.2 13.5H6.2L5 7Z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </>
  ),
  activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  map: (
    <>
      <path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </>
  ),
  trendingUp: (
    <>
      <path d="M3.5 17 9.5 11l3.5 3.5L21 7" />
      <path d="M15 7h6v6" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20 4v4h-4" />
    </>
  ),
  upload: <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19h14" />,
  logo: (
    <>
      <path d="M20 10.5c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10.2" r="2.6" />
    </>
  ),
}

/// La base guarda los iconos en kebab (`shopping-bag`) porque así los nombra el
/// panel; aquí las claves son camelCase. Se traduce en vez de duplicar entradas.
const enCamel = (nombre = '') => nombre.replace(/-([a-z])/g, (_, letra) => letra.toUpperCase())

export default function Icon({ name, size = 18, stroke = 1.7, filled = false, className, style }) {
  const path = PATHS[name] ?? PATHS[enCamel(name)]
  if (!path) return null
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {path}
    </svg>
  )
}
