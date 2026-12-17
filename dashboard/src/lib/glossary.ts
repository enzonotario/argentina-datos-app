export interface GlossaryEntry {
  term: string
  aliases?: string[]
  /** Spanish equivalent when the term is English or an acronym. */
  label?: string
  description: string
}

/**
 * Financial / macro jargon shown in the dashboard UI.
 * Descriptions are short and Argentina-specific where relevant.
 */
export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'YoY',
    aliases: ['yoy', 'YOY'],
    label: 'Interanual',
    description:
      'Year over year: variación respecto del mismo período del año anterior.',
  },
  {
    term: 'MoM',
    aliases: ['mom', 'MoM'],
    label: 'Mensual',
    description:
      'Month over month: variación respecto del mes inmediato anterior.',
  },
  {
    term: 'MEP',
    label: 'Dólar bolsa',
    description:
      'Mercado Electrónico de Pagos: dólar vía compra-venta de bonos en pesos y dólares en el mercado local.',
  },
  {
    term: 'CCL',
    aliases: ['contado con liqui', 'Contado con liqui'],
    label: 'Contado con liquidación',
    description:
      'Dólar cable: operación de bonos o activos que permite transferir fondos al exterior.',
  },
  {
    term: 'Blue',
    aliases: ['blue'],
    label: 'Dólar informal',
    description:
      'Cotización del dólar en el mercado paralelo / informal de Argentina.',
  },
  {
    term: 'Brecha',
    aliases: ['brecha'],
    description:
      'Diferencia porcentual entre una cotización (p. ej. blue, MEP o CCL) y el dólar oficial.',
  },
  {
    term: 'EMAE',
    label: 'Actividad económica',
    description:
      'Estimador Mensual de Actividad Económica (INDEC): proxy mensual del nivel de actividad.',
  },
  {
    term: 'IPC',
    label: 'Inflación',
    description:
      'Índice de Precios al Consumidor (INDEC): mide la variación de precios de una canasta de bienes y servicios.',
  },
  {
    term: 'TNA',
    label: 'Tasa nominal anual',
    description:
      'Tasa de interés nominal anual, sin capitalización. Referencia habitual en plazos fijos y letras.',
  },
  {
    term: 'TEA',
    label: 'Tasa efectiva anual',
    description:
      'Tasa anual equivalente con capitalización; suele ser mayor que la TNA a igual rendimiento.',
  },
  {
    term: 'TEM',
    label: 'Tasa efectiva mensual',
    description:
      'Rendimiento efectivo en un mes; métrica típica para comparar LECAPs y BONCAPs.',
  },
  {
    term: 'TIR',
    label: 'Tasa interna de retorno',
    description:
      'Rendimiento anualizado que iguala el precio del bono con sus flujos futuros de capital e intereses.',
  },
  {
    term: 'APY',
    label: 'Rendimiento porcentual anual',
    description:
      'Annual Percentage Yield: rendimiento efectivo anualizado con capitalización (p. ej. billeteras).',
  },
  {
    term: 'CER',
    label: 'Coeficiente de estabilización',
    description:
      'Coeficiente del BCRA que ajusta capital por inflación (IPC); base de bonos y créditos CER/UVA.',
  },
  {
    term: 'UVA',
    label: 'Unidad de valor adquisitivo',
    description:
      'Unidad del BCRA actualizada por CER; se usa en créditos hipotecarios y depósitos UVA.',
  },
  {
    term: 'BADLAR',
    description:
      'Tasa de interés de depósitos a plazo fijo de más de $1 millón en bancos privados (BCRA), en % TNA.',
  },
  {
    term: 'TAMAR',
    description:
      'Tasa de interés de depósitos a plazo fijo minoristas en bancos privados (BCRA), en % TNA.',
  },
  {
    term: 'TPM',
    aliases: ['tasa de política monetaria'],
    label: 'Tasa de política monetaria',
    description:
      'Tasa de referencia del BCRA para la política monetaria (serie discontinuada en las estadísticas v4).',
  },
  {
    term: 'LECAP',
    aliases: ['LECAPs', 'Lecap', 'Lecaps'],
    label: 'Letra del Tesoro',
    description:
      'Letra del Tesoro Nacional capitalizable en pesos; rinde por descuento/capitalización hasta el vencimiento.',
  },
  {
    term: 'BONCAP',
    aliases: ['BONCAPs', 'Boncap', 'Boncaps'],
    label: 'Bono capitalizable',
    description:
      'Bono del Tesoro capitalizable en pesos (tickers que suelen empezar con T); similar a LECAP con mayor plazo.',
  },
  {
    term: 'ON',
    aliases: ['ONs', 'ONs.', 'obligaciones negociables'],
    label: 'Obligación negociable',
    description:
      'Deuda corporativa emitida por empresas y negociada en el mercado local (BYMA).',
  },
  {
    term: 'CEDEAR',
    aliases: ['CEDEARs', 'Cedear', 'Cedears'],
    label: 'Certificado de depósito',
    description:
      'Certificado de depósito argentino que replica acciones u otros activos del exterior.',
  },
  {
    term: 'FCI',
    label: 'Fondo común de inversión',
    description:
      'Vehículo de inversión colectiva regulado; en el dashboard suele referirse a money market en pesos.',
  },
  {
    term: 'Money market',
    aliases: ['money market', 'Money Market'],
    label: 'Mercado de dinero',
    description:
      'Fondos de muy corto plazo y alta liquidez que buscan preservar valor con rendimiento diario.',
  },
  {
    term: 'Bid',
    label: 'Compra',
    description: 'Precio de demanda: lo máximo que un comprador ofrece pagar.',
  },
  {
    term: 'Ask',
    label: 'Venta',
    description: 'Precio de oferta: lo mínimo que un vendedor está dispuesto a aceptar.',
  },
  {
    term: 'Spread',
    aliases: ['spread'],
    label: 'Diferencial',
    description:
      'Diferencia entre dos precios o tasas (p. ej. bid–ask, o entre bonos comparables).',
  },
  {
    term: 'Paridad',
    aliases: ['paridad'],
    description:
      'Precio del instrumento como porcentaje del valor nominal (100 = a la par).',
  },
  {
    term: 'bps',
    aliases: ['bp', 'pb', 'pbs', 'puntos básicos'],
    label: 'Puntos básicos',
    description:
      'Basis points: 1 bp = 0,01 puntos porcentuales. El riesgo país se cotiza en bps.',
  },
  {
    term: 'Riesgo país',
    aliases: ['riesgo país', 'EMBI', 'EMBI+'],
    label: 'EMBI',
    description:
      'Indicador (tipo EMBI) del diferencial de tasa de la deuda soberana argentina respecto de Treasuries de EE.UU., en bps.',
  },
  {
    term: 'Base monetaria',
    aliases: ['Base mon.', 'base monetaria'],
    description:
      'Dinero primario del BCRA: circulación monetaria más depósitos de los bancos en cuenta corriente en el BCRA.',
  },
  {
    term: 'IMIG',
    label: 'Resultado fiscal base caja',
    description:
      'Informe Mensual de Ingresos y Gastos del Sector Público Nacional (Secretaría de Hacienda), base caja.',
  },
  {
    term: 'PBI',
    aliases: ['PIB', 'pbi', 'pib'],
    label: 'Producto bruto interno',
    description:
      'Producto Bruto Interno: valor de bienes y servicios finales producidos en el país (INDEC).',
  },
  {
    term: 'EPH',
    label: 'Encuesta permanente de hogares',
    description:
      'Encuesta del INDEC sobre mercado laboral, pobreza e ingresos en aglomerados urbanos.',
  },
  {
    term: 'Desocupación',
    aliases: ['desempleo', 'Desempleo'],
    label: 'Tasa de desocupación',
    description:
      'Porcentaje de la población económicamente activa que busca trabajo y no lo encuentra (EPH).',
  },
  {
    term: 'Tasa de actividad',
    aliases: ['tasa de actividad'],
    description:
      'Porcentaje de la población que participa del mercado laboral (ocupados + desocupados) según la EPH.',
  },
  {
    term: 'Tasa de empleo',
    aliases: ['tasa de empleo'],
    description:
      'Porcentaje de la población que está ocupada, según la EPH continua del INDEC.',
  },
  {
    term: 'Superávit primario',
    aliases: ['superávit primario', 'Deficit primario', 'Déficit primario'],
    description:
      'Ingresos menos gastos del Sector Público sin contar intereses de la deuda.',
  },
  {
    term: 'Superávit financiero',
    aliases: [
      'superávit financiero',
      'Déficit financiero',
      'Deficit financiero',
    ],
    description:
      'Resultado fiscal total tras intereses: primario menos intereses netos (IMIG base caja).',
  },
  {
    term: 'Intereses netos',
    aliases: ['intereses netos'],
    description:
      'Pago neto de intereses de la deuda pública en el resultado financiero (IMIG).',
  },
  {
    term: 'Hard-currency',
    aliases: ['hard-currency', 'hard currency', 'Hard currency'],
    label: 'Moneda dura',
    description:
      'Deuda o activos denominados en divisas fuertes (típicamente dólares), no en pesos.',
  },
  {
    term: 'Serie D',
    aliases: ['serie D', 'USD MEP (D)'],
    label: 'USD MEP',
    description:
      'Serie de cotización en dólares MEP (liquidación local) en feeds como Data912.',
  },
  {
    term: 'Serie C',
    aliases: ['serie C', 'CCL (C)'],
    label: 'USD cable',
    description:
      'Serie de cotización en dólares cable / CCL en feeds como Data912.',
  },
  {
    term: 'indicativo',
    aliases: ['Indicativo'],
    description:
      'Precio de referencia no vinculante (p. ej. Data912): orientativo, no un cierre oficial de mercado.',
  },
  {
    term: 'BCRA',
    label: 'Banco Central',
    description:
      'Banco Central de la República Argentina: autoridad monetaria y publicador de series de base, tasas y CER/UVA.',
  },
  {
    term: 'INDEC',
    label: 'Instituto de estadística',
    description:
      'Instituto Nacional de Estadística y Censos: IPC, EMAE, EPH, pobreza y cuentas nacionales.',
  },
  {
    term: 'Data912',
    description:
      'Proveedor de cotizaciones indicativas de mercado argentino (bonos, ONs, CEDEARs, Merval).',
  },
  {
    term: 'BYMA',
    label: 'Bolsas y Mercados Argentinos',
    description:
      'Mercado de valores donde se negocian acciones, CEDEARs, ONs y otros instrumentos locales.',
  },
]

export interface GlossaryMatch {
  start: number
  end: number
  entry: GlossaryEntry
  matched: string
}

const WORD_CHAR = String.raw`A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9`

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formsFor(entry: GlossaryEntry): string[] {
  const raw = [entry.term, ...(entry.aliases ?? [])]
  const seen = new Set<string>()
  const out: string[] = []
  for (const form of raw) {
    const key = form.toLocaleLowerCase('es-AR')
    if (seen.has(key)) continue
    seen.add(key)
    out.push(form)
  }
  return out.sort((a, b) => b.length - a.length)
}

type Candidate = GlossaryMatch & { entryIndex: number }

/**
 * Finds glossary terms in `text`. Only the first hit per glossary entry is kept,
 * overlaps prefer the earlier then longer match.
 */
export function findGlossaryMatches(text: string): GlossaryMatch[] {
  if (!text) return []

  const candidates: Candidate[] = []

  GLOSSARY.forEach((entry, entryIndex) => {
    let best: Candidate | null = null
    for (const form of formsFor(entry)) {
      const re = new RegExp(
        `(^|[^${WORD_CHAR}])(${escapeRegExp(form)})(?![${WORD_CHAR}])`,
        'gi',
      )
      const m = re.exec(text)
      if (!m || m[2] == null) continue
      const matched = m[2]
      const start = (m.index ?? 0) + m[1]!.length
      const end = start + matched.length
      if (!best || start < best.start || (start === best.start && matched.length > best.matched.length)) {
        best = { start, end, entry, matched, entryIndex }
      }
    }
    if (best) candidates.push(best)
  })

  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start
    return b.matched.length - a.matched.length
  })

  const usedEntries = new Set<number>()
  const taken: GlossaryMatch[] = []
  let cursor = 0
  for (const c of candidates) {
    if (c.start < cursor) continue
    if (usedEntries.has(c.entryIndex)) continue
    usedEntries.add(c.entryIndex)
    taken.push({ start: c.start, end: c.end, entry: c.entry, matched: c.matched })
    cursor = c.end
  }
  return taken
}
