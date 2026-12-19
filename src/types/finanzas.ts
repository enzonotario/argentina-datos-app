import { z } from 'zod'
import { FciFondoSchema } from '@/types/ahorro'

/** Non-USD official FX quote (`/cotizaciones`, `/cotizaciones/{moneda}`). */
export const CotizacionMonedaSchema = z
  .object({
    moneda: z.string(),
    casa: z.string().optional(),
    compra: z.number().nullable(),
    venta: z.number().nullable(),
    fecha: z.string(),
  })
  .passthrough()
export type CotizacionMoneda = z.infer<typeof CotizacionMonedaSchema>

export const NON_USD_CURRENCIES = ['EUR', 'BRL', 'CLP', 'UYU'] as const
export type NonUsdCurrency = (typeof NON_USD_CURRENCIES)[number]

/** Cancellable ARS time deposit — rates are ratios (0.025 = 2.5%). */
export const PlazoFijoPrecancelableSchema = z
  .object({
    id: z.string(),
    entidad: z.string(),
    logo: z.string().nullable().optional(),
    enlace: z.string().nullable().optional(),
    canal: z.string().nullable().optional(),
    moneda: z.string().optional(),
    plazoMinDias: z.number().nullable().optional(),
    plazoMaxDias: z.number().nullable().optional(),
    plazoPrecancelacionDias: z.number().nullable().optional(),
    avisoPrecancelacionDias: z.number().nullable().optional(),
    montoMinimo: z.number().nullable().optional(),
    montoMaximo: z.number().nullable().optional(),
    modalidad: z.string().nullable().optional(),
    tna: z.number().nullable().optional(),
    tea: z.number().nullable().optional(),
    tnaPrecancelacion: z.number().nullable().optional(),
    teaPrecancelacion: z.number().nullable().optional(),
  })
  .passthrough()
export type PlazoFijoPrecancelable = z.infer<typeof PlazoFijoPrecancelableSchema>

export interface PlazoFijoPrecancelableRow {
  id: string
  entidad: string
  plazoLabel: string
  tnaPercent: number | null
  teaPercent: number | null
  tnaPrecancelPercent: number | null
  teaPrecancelPercent: number | null
}

export interface PlazoFijoUsdRow {
  id: string
  entidad: string
  canal: string | null
  plazoLabel: string
  tnaPercent: number | null
  teaPercent: number | null
}

/** Overnight / term repo print. `tasa*` values are already percent points. */
export const CaucionSchema = z
  .object({
    plazo: z.number(),
    montoContado: z.number().nullable().optional(),
    tasaActual: z.number().nullable().optional(),
    tasaMinDia: z.number().nullable().optional(),
    tasaMaxDia: z.number().nullable().optional(),
    fechaOperacion: z.string().nullable().optional(),
    fechaActualizacion: z.string().nullable().optional(),
    fechaVencimiento: z.string().nullable().optional(),
  })
  .passthrough()
export type Caucion = z.infer<typeof CaucionSchema>
export type CaucionMoneda = 'ars' | 'usd'

const PrestamoMetadataSchema = z
  .object({
    plazoMesesEjemplo: z.number().nullable().optional(),
    plazoMinMeses: z.number().nullable().optional(),
    plazoMaxMeses: z.number().nullable().optional(),
    afectacionIngresos: z.union([z.string(), z.number()]).nullable().optional(),
    montoMin: z.number().nullable().optional(),
    montoMax: z.number().nullable().optional(),
    territorio: z.string().nullable().optional(),
  })
  .passthrough()

/** Curated personal-loan offer — rates are ratios. */
export const PrestamoPersonalSchema = z
  .object({
    entidad: z.string(),
    nombreComercial: z.string().nullable().optional(),
    producto: z.string().nullable().optional(),
    tna: z.number().nullable().optional(),
    tea: z.number().nullable().optional(),
    cftTna: z.number().nullable().optional(),
    cftTea: z.number().nullable().optional(),
    tipoTasa: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    requiereCliente: z.boolean().nullable().optional(),
    condiciones: z.string().nullable().optional(),
    enlace: z.string().nullable().optional(),
    metadata: PrestamoMetadataSchema.optional(),
  })
  .passthrough()
export type PrestamoPersonal = z.infer<typeof PrestamoPersonalSchema>

export interface PrestamoPersonalRow {
  id: string
  entidad: string
  producto: string
  tnaPercent: number | null
  teaPercent: number | null
  cftTeaPercent: number | null
  plazoMaxMeses: number | null
  condiciones: string | null
}

/** Central-bank personal-loan dump — `teaMax` / `cftTeaMax` are ratios. */
export const PrestamoPersonalBcraSchema = z
  .object({
    codigoEntidad: z.union([z.string(), z.number()]).optional(),
    entidad: z.string(),
    nombreComercial: z.string().nullable().optional(),
    producto: z.string().nullable().optional(),
    productoCorto: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    teaMax: z.number().nullable().optional(),
    cftTeaMax: z.number().nullable().optional(),
    tipoTasa: z.string().nullable().optional(),
    requiereCliente: z.boolean().nullable().optional(),
    condiciones: z.string().nullable().optional(),
    vigenciaDesde: z.string().nullable().optional(),
    metadata: PrestamoMetadataSchema.optional(),
  })
  .passthrough()
export type PrestamoPersonalBcra = z.infer<typeof PrestamoPersonalBcraSchema>

export interface PrestamoPersonalBcraRow {
  id: string
  entidad: string
  producto: string
  teaMax: number | null
  cftTeaMax: number | null
  plazoMaxMeses: number | null
  montoMax: number | null
}

/** Tokenized ARS yield — `tna` is a ratio. */
export const CriptopesoSchema = z
  .object({
    token: z.string(),
    entidad: z.string(),
    tna: z.number(),
  })
  .passthrough()
export type Criptopeso = z.infer<typeof CriptopesoSchema>

export interface CriptopesoRow {
  id: string
  token: string
  entidad: string
  tnaPercent: number
}

export const RemesaSchema = z
  .object({
    compania: z.string(),
    cuentaPropia: z.boolean().nullable().optional(),
    moneda: z.string().nullable().optional(),
    inversiones: z.boolean().nullable().optional(),
    tarjetaUsa: z.boolean().nullable().optional(),
    costoRecibirPagos: z.string().nullable().optional(),
    costoMantenimientoTarjeta: z.string().nullable().optional(),
    costoTarjeta: z.string().nullable().optional(),
    retiroArs: z.string().nullable().optional(),
    metodosRecepcion: z.array(z.string()).nullable().optional(),
    calificacionAndroid: z.number().nullable().optional(),
    calificacionIos: z.number().nullable().optional(),
  })
  .passthrough()
export type Remesa = z.infer<typeof RemesaSchema>

export const RemesasResponseSchema = z.object({
  fechaActualizacion: z.string().optional(),
  remesas: z.array(RemesaSchema),
})
export type RemesasResponse = z.infer<typeof RemesasResponseSchema>

export const FCI_CATEGORIAS = [
  'mercadoDinero',
  'rentaVariable',
  'rentaFija',
  'rentaMixta',
  'retornoTotal',
  'otros',
] as const
export type FciCategoria = (typeof FCI_CATEGORIAS)[number]

export const FciCategoriaFondoSchema = z
  .object({
    fondo: z.string(),
    tipo: z.string().nullable().optional(),
    horizonte: z.string().nullable().optional(),
    fecha: z.string().nullable().optional(),
    vcp: z.number().nullable().optional(),
    ccp: z.number().nullable().optional(),
    patrimonio: z.number().nullable().optional(),
    tna: z.number().nullable().optional(),
    tea: z.number().nullable().optional(),
    tope: z.number().nullable().optional(),
    condicionesCorto: z.string().nullable().optional(),
  })
  .passthrough()
export type FciCategoriaFondo = z.infer<typeof FciCategoriaFondoSchema>

export const FciMercadoHistoricoPuntoSchema = z
  .object({
    fecha: z.string(),
    clases: z.number().optional(),
    patrimonio: z.number().nullable().optional(),
    flujoEstimado: z.number().nullable().optional(),
    byType: z
      .record(
        z.string(),
        z
          .object({
            clases: z.number().optional(),
            patrimonio: z.number().nullable().optional(),
            flujoEstimado: z.number().nullable().optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough()
export type FciMercadoHistoricoPunto = z.infer<typeof FciMercadoHistoricoPuntoSchema>

export const FciMercadoHistoricoSchema = z.object({
  fechaActualizacion: z.string().optional(),
  puntos: z.array(FciMercadoHistoricoPuntoSchema),
})
export type FciMercadoHistorico = z.infer<typeof FciMercadoHistoricoSchema>

export const FciFondosResponseSchema = z.object({
  fechaActualizacion: z.string().optional(),
  fondos: z.array(FciFondoSchema),
})
export type FciFondosResponse = z.infer<typeof FciFondosResponseSchema>

export interface FciFondoRow {
  id: string
  nombre: string
  slug: string | null
  tipoRenta: string | null
  moneda: string | null
  administradora: string | null
  patrimonio: number | null
  tnaEstimada: number | null
  unMes: number | null
  fecha: string | null
}

const BrokerComisionMetadataSchema = z
  .object({
    fuenteUrl: z.string().nullable().optional(),
    celdaOriginal: z.string().nullable().optional(),
    notas: z.string().nullable().optional(),
    mercado: z.string().nullable().optional(),
    comisionMinimaMoneda: z.string().nullable().optional(),
    factorInternet: z.number().nullable().optional(),
    membresiaCondicional: z.boolean().nullable().optional(),
    membresiaPeriodo: z.string().nullable().optional(),
    tasaPublicada: z.number().nullable().optional(),
  })
  .passthrough()

export const BrokerComisionSchema = z
  .object({
    entidad: z.string(),
    nombreComercial: z.string().nullable().optional(),
    producto: z.string().nullable().optional(),
    operacion: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    canal: z.string().nullable().optional(),
    plan: z.string().nullable().optional(),
    tasa: z.number().nullable().optional(),
    tasaBase: z.string().nullable().optional(),
    tasaAnualEquivalente: z.number().nullable().optional(),
    tasaEsTope: z.boolean().nullable().optional(),
    incluyeIva: z.boolean().nullable().optional(),
    ivaAdicional: z.boolean().nullable().optional(),
    prorrateoDias: z.number().nullable().optional(),
    comisionMinima: z.number().nullable().optional(),
    membresiaMensual: z.number().nullable().optional(),
    membresiaIvaAdicional: z.boolean().nullable().optional(),
    derechoMercado: z.number().nullable().optional(),
    enlace: z.string().nullable().optional(),
    metadata: BrokerComisionMetadataSchema.optional(),
  })
  .passthrough()
export type BrokerComision = z.infer<typeof BrokerComisionSchema>

export const BrokerComisionesResponseSchema = z.object({
  fechaActualizacion: z.string().optional(),
  comisiones: z.array(BrokerComisionSchema),
})
export type BrokerComisionesResponse = z.infer<typeof BrokerComisionesResponseSchema>

export interface BrokerComisionRow {
  id: string
  entidad: string
  /** Raw product slug (`acciones`, `alquiler_titulos`, …). */
  producto: string
  productoLabel: string
  plan: string | null
  planLabel: string
  moneda: string | null
  operacion: string | null
  operacionLabel: string
  tasaPercent: number | null
  derechoMercadoPercent: number | null
  /** Compact conditions that distinguish otherwise identical-looking rows. */
  detalle: string
}

const CobroComisionMetadataSchema = z
  .object({
    fuenteUrl: z.string().nullable().optional(),
    celdaOriginal: z.string().nullable().optional(),
    adquirente: z.string().nullable().optional(),
    grupoProvincial: z.string().nullable().optional(),
    marca: z.string().nullable().optional(),
    medioOriginal: z.string().nullable().optional(),
    plazosHabiles: z
      .union([z.string(), z.number(), z.array(z.number())])
      .nullable()
      .optional(),
    tambienAplicaA: z.array(z.string()).nullable().optional(),
    tituloOriginal: z.string().nullable().optional(),
  })
  .passthrough()

export const CobroComisionSchema = z
  .object({
    entidad: z.string(),
    nombreComercial: z.string().nullable().optional(),
    producto: z.string().nullable().optional(),
    canal: z.string().nullable().optional(),
    medioPago: z.string().nullable().optional(),
    arancel: z.number().nullable().optional(),
    arancelEsTope: z.boolean().nullable().optional(),
    acreditacionLabel: z.string().nullable().optional(),
    acreditacionPlazoHabiles: z.number().nullable().optional(),
    acreditacionTipo: z.string().nullable().optional(),
    incluyeIva: z.boolean().nullable().optional(),
    ivaAdicional: z.boolean().nullable().optional(),
    condiciones: z.string().nullable().optional(),
    vigenciaDesde: z.string().nullable().optional(),
    vigenciaHasta: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    enlace: z.string().nullable().optional(),
    metadata: CobroComisionMetadataSchema.optional(),
  })
  .passthrough()
export type CobroComision = z.infer<typeof CobroComisionSchema>

export const CobrosComisionesResponseSchema = z.object({
  fechaActualizacion: z.string().optional(),
  comisiones: z.array(CobroComisionSchema),
})
export type CobrosComisionesResponse = z.infer<typeof CobrosComisionesResponseSchema>

export interface CobroComisionRow {
  id: string
  entidad: string
  producto: string
  canal: string | null
  canalLabel: string
  medioPago: string | null
  medioLabel: string
  arancelPercent: number | null
  acreditacion: string | null
  detalle: string
}

export const FalAlternativaSchema = z
  .object({
    entidad: z.string(),
    nombreComercial: z.string().nullable().optional(),
    plan: z.string().nullable().optional(),
    nombrePlan: z.string().nullable().optional(),
    vehiculo: z.string().nullable().optional(),
    sociedadGerente: z.string().nullable().optional(),
    comisionAnual: z.number().nullable().optional(),
    horizonte: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    reintegroAportes: z.boolean().nullable().optional(),
  })
  .passthrough()
export type FalAlternativa = z.infer<typeof FalAlternativaSchema>

export const FalResponseSchema = z.object({
  fechaActualizacion: z.string().optional(),
  alternativas: z.array(FalAlternativaSchema),
  erroresExtraccion: z
    .array(z.object({ fuente: z.string(), error: z.string() }).passthrough())
    .optional(),
})
export type FalResponse = z.infer<typeof FalResponseSchema>

export interface FalRow {
  id: string
  entidad: string
  plan: string
  horizonte: string | null
  comisionPercent: number | null
  moneda: string | null
}

export const McpProveedorSchema = z
  .object({
    entidad: z.string(),
    nombre: z.string().nullable().optional(),
    estado: z.string().nullable().optional(),
    mcp: z.boolean().nullable().optional(),
    fuente: z.string().nullable().optional(),
    fechaFuente: z.string().nullable().optional(),
  })
  .passthrough()
export type McpProveedor = z.infer<typeof McpProveedorSchema>

export interface RendimientoEntidadRow {
  id: string
  moneda: string
  apy: number
  fecha: string | null
}
