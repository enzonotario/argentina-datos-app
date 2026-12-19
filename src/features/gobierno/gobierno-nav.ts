export const GOBIERNO_NAV = [
  { to: '/gobierno', label: 'Dashboard', exact: true },
  { to: '/gobierno/diputados', label: 'Diputados' },
  { to: '/gobierno/senadores', label: 'Senadores' },
  { to: '/gobierno/votaciones', label: 'Votaciones' },
  { to: '/gobierno/presupuesto', label: 'Presupuesto' },
  { to: '/gobierno/presupuesto-nacional', label: 'Presupuesto nacional' },
  { to: '/gobierno/ingresos-gastos', label: 'Ingresos/gastos' },
  { to: '/gobierno/presidencia', label: 'Presidencia' },
  { to: '/gobierno/elecciones', label: 'Elecciones 2027' },
] as const
