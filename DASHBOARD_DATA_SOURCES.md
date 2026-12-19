# ArgentinaDatos Dashboard — Data Sources Catalog

Research snapshot: **2026-12-13**. Live probes used `curl` against production APIs with `Origin: http://localhost:5173` for CORS checks.

Primary API base: `https://api.argentinadatos.com/v1`  
OpenAPI reference (API repo): `/home/enzo/Code/esjs-argentina-datos-api/docs/public/openapi.json` (94 public GET paths).  
No `openapi.json` was present in this dashboard worktree.

**CORS summary**

| Source | `Access-Control-Allow-Origin` |
|--------|-------------------------------|
| ArgentinaDatos API | `*` (browser-safe) |
| datos.gob.ar Series API | `*` |
| datos.gob.ar Georef API | `*` |
| BCRA Estadísticas v4 | `*` (v3 Monetarias returns HTTP 410 deprecated) |
| Data912 | Echoes request `Origin` (browser-safe with credentials) |
| ComparaDólar (`api.comparadolar.ar`) | `*` (browser-safe); docs `https://comparadolar.ar/docs/` |

---

## Economía

| Indicator | Endpoint URL (exact) | Source agency | Frequency | Last data date observed | CORS ok? | Sample shape (TypeScript) |
|-----------|----------------------|---------------|-----------|-------------------------|----------|---------------------------|
| CPI monthly variation (%) | `https://api.argentinadatos.com/v1/finanzas/indices/inflacion` | ArgentinaDatos | Monthly | `2026-10-31` | Yes (`*`) | `interface InflacionPunto { fecha: string; valor: number }` |
| CPI YoY (%) | `https://api.argentinadatos.com/v1/finanzas/indices/inflacionInteranual` | ArgentinaDatos | Monthly | `2026-10-31` | Yes | same as above |
| CPI index (national, base Dec-2016) | `https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&sort=desc` | INDEC / SSPM | Monthly | `2026-10-01` | Yes | `interface SerieGobAr { data: [string, number \| null][]; count: number }` |
| CPI MoM / YoY via series transform | `https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&representation_mode=percent_change&sort=desc` (YoY: `percent_change_a_year_ago`) | INDEC / SSPM | Monthly | MoM `2026-09-01`; YoY sample lagged to `2025-10-01` in probe | Yes | same `SerieGobAr` (fraction, e.g. `0.019` = 1.9%) |
| CPI monthly / YoY (BCRA mirror) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/27` / `.../28` | BCRA (INDEC-sourced) | Monthly | `2026-10-31` (2.2% / 33.1%) | Yes | `interface BcraSerie { status: number; results: [{ idVariable: number; detalle: { fecha: string; valor: number }[] }] }` |
| UVA | `https://api.argentinadatos.com/v1/finanzas/indices/uva` | ArgentinaDatos | Daily | `2026-12-14` | Yes | `{ fecha: string; valor: number }` |
| Official / multi-casa FX | `https://api.argentinadatos.com/v1/cotizaciones/dolares` | Ámbito / market scrapes (AD) | Daily | `2026-12-13` | Yes | `interface DolarCotizacion { casa: string; compra: number; venta: number; fecha: string }` |
| Single casa FX history | `https://api.argentinadatos.com/v1/cotizaciones/dolares/{casa}` e.g. `oficial`, `blue`, `bolsa`, `contadoconliqui`, `mayorista`, `tarjeta`, `cripto` | AD | Daily | Oficial venta `1655` on `2026-12-13` | Yes | same `DolarCotizacion` |
| FX by date | `https://api.argentinadatos.com/v1/cotizaciones/dolares/{casa}/{fecha}` | AD | Daily | — | Yes | single object / error |
| Other FX (BRL, CLP, …) | `https://api.argentinadatos.com/v1/cotizaciones` and `/v1/cotizaciones/{moneda}` | AD | Daily | `2026-12-12` | Yes | `{ moneda: string; casa?: string; compra: number; venta: number; fecha: string }` |
| Country risk (history) | `https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais` | Emerging Markets / AD | Daily (business) | `2026-12-11` | Yes | `{ valor: number; fecha: string }` |
| Country risk (actual) | `https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/actual` | AD | Intraday refresh | valor `940`, `fechaActualizacion` `2026-12-13T20:26:45.010Z` | Yes | `{ valor: number; fecha: string; variacionPorcentual: number; fechaActualizacion: string }` |
| Country risk (ultimo) | `https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo` | AD | Daily | `2026-12-11` | Yes | `{ valor: number; fecha: string }` |
| International reserves (daily) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/1` | BCRA | Daily | `2026-12-09` → `49321` M USD | Yes | `BcraSerie` (`idVariable: 1`) |
| Reserves catalog | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias` | BCRA | Catalog | — | Yes | `{ results: { idVariable: number; descripcion: string; periodicidad: string; ultFechaInformada: string; ultValorInformado: number }[] }` |
| Reserves (monthly, datos.gob.ar) | `https://apis.datos.gob.ar/series/api/series/?ids=92.1_RID_0_0_32&sort=desc` | BCRA / SSPM | Monthly | `2026-09-01` | Yes | `SerieGobAr` |
| Reserves (daily, datos.gob.ar) | `https://apis.datos.gob.ar/series/api/series/?ids=92.2_RESERVAS_IRES_0_0_32_40&sort=desc` | BCRA / SSPM | Daily | `2026-09-30` (lagged vs BCRA v4) | Yes | `SerieGobAr` |
| EMAE (seasonally adjusted index) | `https://apis.datos.gob.ar/series/api/series/?ids=143.3_NO_PR_2004_A_31&sort=desc` | INDEC | Monthly | `2026-08-01` | Yes | `SerieGobAr` |
| EMAE MoM % | `https://apis.datos.gob.ar/series/api/series/?ids=143.3_ICE_SER_VM_2004_A_34&sort=desc` | INDEC | Monthly | `2026-08-01` | Yes | `SerieGobAr` (fraction) |
| GDP (PIB) nominal | `https://apis.datos.gob.ar/series/api/series/?ids=9.2_PPC_2004_T_22&sort=desc` (equiv. `4.4_OGP_2004_T_17`; legacy `166.2_PPIB_0_0_3`) | INDEC / SSPM | Quarterly | `2026-04-01` | Yes | `SerieGobAr` — niveles anuales por trimestre |
| Exports FOB (USD) | `https://apis.datos.gob.ar/series/api/series/?ids=77.3_IET_0_A_25&sort=desc` | INDEC | Monthly | `2026-09-01` | Yes | `SerieGobAr` |
| Imports (USD FOB totals series) | `https://apis.datos.gob.ar/series/api/series/?ids=78.3_IIT_0_A_25&sort=desc` | INDEC | Monthly | `2026-09-01` | Yes | `SerieGobAr` |
| Wage index (Índice de Salarios) | `https://apis.datos.gob.ar/series/api/series/?ids=149.1_TL_INDIIOS_OCTU_0_21&sort=desc` | INDEC | Monthly | `2026-08-01` | Yes | `SerieGobAr` |
| RIPTE | `https://apis.datos.gob.ar/series/api/series/?ids=158.1_REPTE_0_0_5&sort=desc` | Secretaría de Trabajo | Monthly | `2026-08-01` | Yes | `SerieGobAr` |
| Primary fiscal result (IMIG) | `https://apis.datos.gob.ar/series/api/series/?ids=452.3_RESULTADO_RIO_0_M_18_54&sort=desc` | Secretaría de Hacienda | Monthly | `2026-09-01` | Yes | `SerieGobAr` (M ARS) |
| Financial fiscal result | `https://apis.datos.gob.ar/series/api/series/?ids=378.9_RESULTADO_017_0_M_18_90&sort=desc` | Secretaría de Hacienda | Monthly | `2026-09-01` | Yes | `SerieGobAr` |
| Public / general government debt (USD) | `https://apis.datos.gob.ar/series/api/series/?ids=161.1_TL_DEUDRAL_0_0_28&sort=desc` | INDEC / accounts | Quarterly | `2024-04-01` (**stale**) | Yes | `SerieGobAr` |
| BCRA REM (latest survey) | `https://api.argentinadatos.com/v1/finanzas/rem/ultimo` | BCRA REM via AD | Monthly survey | informe `2026-10` | Yes | `interface RemFila { informe: string; fecha: string; indicador: string; periodo: string; mediana: number; unidad: string; fuente: string; /* + percentiles */ }` |
| REM catalog / by month | `https://api.argentinadatos.com/v1/finanzas/rem` · `/v1/finanzas/rem/{año}/{mes}` | BCRA / AD | Monthly | — | Yes | array of `RemFila` |
| 30-day deposit rate history | `https://api.argentinadatos.com/v1/finanzas/tasas/depositos30Dias` | BCRA / AD | Daily | `2026-12-10` | Yes | `{ fecha: string; valor: number }` |
| Fixed-term rates (ARS) | `https://api.argentinadatos.com/v1/finanzas/tasas/plazoFijo` | Banks / AD | Irregular / frequent scrape | live snapshot | Yes | `interface PlazoFijo { entidad: string; tnaClientes: number; tnaNoClientes: number; tasas?: { plazoMinDias: number; plazoMaxDias: number; tna: number }[] }` |
| Related rate lists | `/v1/finanzas/tasas/plazoFijoUsd` · `plazoFijoPrecancelable` · `plazoFijoUvaPagoPeriodico` | Banks / AD | Snapshot | — | Yes | similar entity+rate objects |
| API health | `https://api.argentinadatos.com/v1/estado` | AD | — | `{ estado: "Correcto" }` | Yes | `{ estado: string }` |
| Base monetaria | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/15` | BCRA | Daily | `2026-12-09` → `50030927` (millones ARS → format as billones) | Yes | `BcraSerie` (`idVariable: 15`) |
| BADLAR bancos privados (TNA) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/7` | BCRA | Daily | `2026-12-10` → `23.5` % | Yes | `BcraSerie` (`idVariable: 7`) |
| TAMAR bancos privados (TNA) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/44` | BCRA | Daily | `2026-12-10` → `25.0625` % | Yes | `BcraSerie` (`idVariable: 44`) |
| Tasa depósitos a 30 días (TNA) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/12` | BCRA | Daily | `2026-12-10` → `22.46` % | Yes | `BcraSerie` (`idVariable: 12`) |
| Tasa de política monetaria (TNA) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/160` | BCRA | Daily | `2025-07-10` → `29` % (**discontinuada**; no KPI) | Yes | `BcraSerie` (`idVariable: 160`) |
| CER (base 2.2.02=1) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/30` | BCRA | Daily | `2026-12-13` | Yes | `BcraSerie` (`idVariable: 30`) |
| UVA | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/31` | BCRA | Daily | `2026-12-13` → `2240.65` | Yes | `BcraSerie` (`idVariable: 31`) |
| Depósitos en pesos (público + privado NF) | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/91` | BCRA | Daily | `2026-12-04` → `175742488` (millones ARS) | Yes | `BcraSerie` (`idVariable: 91`) — replaces stale id 21 (“Depósitos en efectivo”) |
| Préstamos al sector privado | `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/26` | BCRA | Daily | `2026-12-09` → `156967037` (millones ARS) | Yes | `BcraSerie` (`idVariable: 26`) |

---

## Mercados

| Indicator | Endpoint URL (exact) | Source agency | Frequency | Last data date observed | CORS ok? | Sample shape (TypeScript) |
|-----------|----------------------|---------------|-----------|-------------------------|----------|---------------------------|
| Sovereign hard-currency bonds (live) | `https://data912.com/live/arg_bonds` | Data912 (**indicativo**) | Intraday | live | Yes (echoes Origin) | `interface Data912Quote { symbol: string; px_bid: number; px_ask: number; c: number; pct_change: number; v: number; q_op?: number }` — suffix `D`=USD MEP, `C`=cable, none=ARS; Bonares `AL*`/`AE38`, Globales `GD*` |
| Bond history (OHLCV) | `https://data912.com/historical/bonds/{ticker}` e.g. `AL30D` | Data912 | Daily | from ~2021 | Yes | `{ date: string; o: number; h: number; l: number; c: number; v: number; dr?: number; sa?: number }[]` |
| Argentine equities (live) | `https://data912.com/live/arg_stocks` | Data912 (indicativo) | Intraday | live | Yes | same `Data912Quote` |
| CEDEARs (live) | `https://data912.com/live/arg_cedears` | Data912 (indicativo) | Intraday | live | Yes | same `Data912Quote` — suffix `D`=USD MEP, `C`=CCL, none=ARS · dashboard `/economia/cedears` |
| Corporate ONs (live) | `https://data912.com/live/arg_corp` | Data912 (indicativo) | Intraday | live | Yes | same `Data912Quote` — default UI filter serie `D` price&gt;0; also `C` / `O`≈ARS · dashboard `/economia/ons` · **sin TIR** (sin flujos) |
| Notes (probed, not wired) | `https://data912.com/live/arg_notes` | Data912 | Intraday | live | Yes | same shape |
| CER / inflation-linked bonds (quotes + TIR) | `https://api.argentinadatos.com/v1/finanzas/bonos-cer` | Market / AD | Intraday–daily | `fechaActualizacion` `2026-12-13T09:46:49.687Z` | Yes | `interface BonosCerResponse { fechaActualizacion: string; bonos: { ticker: string; precioArs: number; tirPorcentaje: number; fechaVencimiento: string; volumen: number }[] }` |
| LECAPs / BONCAPs | `https://api.argentinadatos.com/v1/finanzas/letras` | BYMA / AD | Intraday | `fechaActualizacion` live | Yes | `{ fechaActualizacion: string; letras: { ticker; precioArs; tnaPorcentaje; teaPorcentaje; temPorcentaje; fechaVencimiento; cierreArs; variacionPorcentaje; volumen; volumenEfectivoArs; diasAlVencimiento; paridadPorcentaje; monedaCupon; isin? }[] }` — BONCAP if ticker starts with `T`, else LECAP · **no OpenAPI operationId** (docs badge → AD docs root) · dashboard `/economia/letras` |
| Cauciones ARS | `https://api.argentinadatos.com/v1/finanzas/cauciones/ars` | BYMA / AD | Daily | `fechaOperacion` `2026-12-07`, refreshed `2026-12-13` | Yes | `{ plazo: number; montoContado: number; tasaActual: number; tasaMinDia: number; tasaMaxDia: number; fechaOperacion: string; fechaActualizacion: string; fechaVencimiento: string }` |
| Cauciones USD | `https://api.argentinadatos.com/v1/finanzas/cauciones/usd` | BYMA / AD | Daily | — | Yes | same shape |
| FCI curated (ComparaTasas) | `https://api.argentinadatos.com/v1/finanzas/fci/comparatasas` | CAFCI / AD | Daily | fondos `fecha` `2026-12-11` | Yes | `{ fechaActualizacion: string; fondos: FciFondo[] }` |
| FCI full universe (~4.8k) | `https://api.argentinadatos.com/v1/finanzas/fci/fondos` | CAFCI / AD | Daily | `2026-12-11` | Yes | large `{ fechaActualizacion; fondos }` — prefer curated or by-name |
| FCI by name / history | `/v1/finanzas/fci/fondos/{nombre}` · `.../historico` | CAFCI / AD | Daily | — | Yes | fund object / series |
| FCI by type+date | `/v1/finanzas/fci/mercadoDinero/{fecha}` · `rentaFija` · `rentaVariable` · `rentaMixta` · `retornoTotal` · `otros/{fecha}` · `mercado/historico` | CAFCI / AD | Daily | — | Yes | fund arrays |
| Crypto / wallet yields | `https://api.argentinadatos.com/v1/finanzas/rendimientos` · `/rendimientos/{entidad}` | Exchanges / AD | Daily | `2026-12-13` | Yes | `{ entidad: string; retiroUsdBancario: boolean; rendimientos: { moneda: string; apy: number; fecha: string }[] }` |
| ARS remunerated accounts / wallets | `https://api.argentinadatos.com/v1/finanzas/fci/otros/ultimo` | Banks / wallets / AD | Daily | `2026-12-18` | Yes | `{ fondo: string; tna: number; tea: number /* ratios */; tope: number /* 0 = no cap */; fecha: string; condiciones: string; condicionesCorto: string; plazoMinDias: number; plazoMaxDias: number }[]` — wired in `/economia/ahorro` and Overview ("Mejor cuenta / billetera": T+0, fresh, no special conditions) · operationId `get-finanzas-fci-otros-fecha` |
| USD remunerated accounts | `https://api.argentinadatos.com/v1/finanzas/cuentas-remuneradas-usd` | Banks / AD | Snapshot | live | Yes | `{ entidad: string; tasa: number; tope: number }` |
| UVA mortgages | `https://api.argentinadatos.com/v1/finanzas/creditos/hipotecariosUva` | Banks / AD | Snapshot | live | Yes | `{ entidad: string; nombreComercial: string; tna: number /* ratio 0.065=6.5% */; metadata: { plazo_max_anios; relacion_cuota_ingreso; financiamiento } }` — wired in `/economia/ahorro` · operationId `get-finanzas-creditos-hipotecarios-uva` |
| Personal loans | `/v1/finanzas/creditos/prestamosPersonales` · `prestamosPersonalesBcra` | Banks / BCRA / AD | Snapshot | — | Yes | entity+rate objects |
| Broker commissions | `https://api.argentinadatos.com/v1/finanzas/brokers/comisiones` | Brokers / AD | Snapshot | — | Yes | broker fee tables |
| Payment / remittance fees | `/v1/finanzas/cobros/comisiones` · `/v1/finanzas/remesas` · `/v1/finanzas/fal` · `/v1/finanzas/criptopesos` · `/v1/finanzas/mcp` | Providers / AD | Snapshot | — | Yes | provider-specific JSON |
| USD / USDT / USDC by provider | `https://api.comparadolar.ar/usd` · `/usdt` · `/usdc` · `/{asset}/providers` · `/{asset}/providers/{slug}/history` | ComparaDólar | Intraday | live | Yes (`*`) | `{ slug; prettyName; bid; ask; pct_variation; usdType; isBank; is24x7; logoUrl; lastSeenAt }[]` · history `{ bid; ask; timestamp }[]` |

**Note:** ArgentinaDatos OpenAPI still has no hard-currency sovereign curve (only **bonos-cer**). Dashboard fills **prices** (not TIR) from Data912 `arg_bonds` serie D; TIR omitted without cash-flow schedules. Data912 labels itself educational / indicative.

**Ahorro / tasas (dashboard `/economia/ahorro`):** plazo fijo TNA arrives as **ratio** (`0.1925` → display `19.25%`); billeteras ARS APY and FCI `tnaEstimada` are already **percent points**. Real monthly rate (Fisher): `i_m = (1 + TNA/100)^(1/12) − 1`, `r_m = (1+i_m)/(1+CPI_m/100) − 1`. Chart “PF mediana vs BADLAR/TAMAR vs inflación” skipped — PF is snapshot-only (no historical median series).

---

## Gobierno

| Indicator | Endpoint URL (exact) | Source agency | Frequency | Last data date observed | CORS ok? | Sample shape (TypeScript) |
|-----------|----------------------|---------------|-----------|-------------------------|----------|---------------------------|
| Deputies roster | `https://api.argentinadatos.com/v1/diputados/diputados` | HCDN / AD | Session updates | current mandates through `2029-12-09` | Yes | `interface Diputado { id: string; nombre: string; apellido: string; bloque?: string; provincia?: string; periodoMandato?: { inicio: string; fin: string }; foto?: string }` |
| Deputy votes (all / by year) | `https://api.argentinadatos.com/v1/diputados/actas` · `/v1/diputados/actas/{año}` | HCDN | Per session | latest `2026-11-27` | Yes | `interface DiputadosActa { id: string; titulo: string; resultado: string; fecha: string; votosAfirmativos: number; votosNegativos: number; abstenciones: number; ausentes: number; votos: { diputado: string; tipoVoto: string }[] }` |
| Deputy periods | `https://api.argentinadatos.com/v1/diputados/periodos/lista` | HCDN / AD | Per legislature | periodo `144` (`2026-03-01`…) | Yes | `{ periodo: string; inicio: string; fin: string; tramos: { id: string; tipo: string; inicio: string; fin: string }[] }` |
| Related diputados | `/v1/diputados/comisiones` · `recinto` · `viajes` · `misiones` · `id-aliases` | HCDN / AD | Irregular | — | Yes | various |
| Senators roster | `https://api.argentinadatos.com/v1/senado/senadores` | Senado / AD | Mandate updates | includes current + historical | Yes | `interface Senador { id: string; nombre: string; bloque?: string \| null; provincia?: string; periodoLegal?: { inicio: string; fin: string }; meta?: object \| null }` |
| Senate votes | `https://api.argentinadatos.com/v1/senado/actas` · `/v1/senado/actas/{año}` | Senado | Per session | `2026-02-12` (and Dec-2025 budget votes) | Yes | `interface SenadoActa { actaId: number; fecha: string; titulo: string; resultado: string; afirmativos: number; negativos: number; abstenciones: number; votos: { nombre: string; voto: string }[] }` |
| Senate blocs | `https://api.argentinadatos.com/v1/senado/bloques` | Senado | Composition changes | 14 blocs observed | Yes | `{ id: string; nombre: string; presidente: string; integrantes: number; senadores: { id: string; nombre: string }[] }` |
| Related senado | `/v1/senado/comisiones` · `presidencia` · `gasto` · `escala-salarial` · `viajes*` · `senadores/{id}/*` | Senado / AD | Irregular | — | Yes | various |
| Presidents | `https://api.argentinadatos.com/v1/presidentes` | Historical / AD | Static + rare updates | Milei `inicio: 2023-12-10` | Yes | `{ nombre: string; inicio: string; fin: string \| null; partido: string; vicepresidente: string; imagen?: string }` |
| Presidential events | `https://api.argentinadatos.com/v1/eventos/presidenciales` | Historical / AD | Rare | last `2023-12-10` asunción | Yes | `{ fecha: string; tipo: string; evento: string }` |
| Government confidence index | `https://api.argentinadatos.com/v1/politica/indices/confianza-gobierno` · `/ultimo` | UTDT / AD | Monthly | `2026-11-01` valor `2.035` | Yes | `{ fecha: string; valor: number; variacion: number }` |
| Holidays | `https://api.argentinadatos.com/v1/feriados/{año}` | Official calendar / AD | Annual | 2026 list complete | Yes | `{ fecha: string; tipo: string; nombre: string }` |
| Bank holidays | `https://api.argentinadatos.com/v1/feriados-bancarios/{año}` | BCRA calendar / AD | Annual | 2026 | Yes | `{ fecha: string; nombre: string }` |
| Budget execution (approx.) | Use fiscal series above (IMIG primary/financial) | Hacienda | Monthly | `2026-09-01` | Yes | `SerieGobAr` |
| National budget execution | `https://api.argentinadatos.com/v1/finanzas/presupuesto/ejecucion` | Ministerio de Economía – Presupuesto Abierto (DGSIAF) / AD | Annual | 2004–2026 (current year partial) | Yes | `{ serie: [{ anio, creditoPresupuestado, creditoVigente, creditoDevengado, creditoPagado, recursosPercibidos, pib, devengadoPctPib, cerPromedioAnio, parcial, corte? }] }` |
| National spending by finalidad | `https://api.argentinadatos.com/v1/finanzas/presupuesto/finalidad` | Ministerio de Economía – Presupuesto Abierto (DGSIAF) / AD | Annual | 2004–2026 | Yes | `{ serie: [{ anio, parcial, finalidades: [{ id, nombre, devengado, funciones: [{ id, nombre, devengado }] }] }] }` |
| National spending by province (index) | `https://api.argentinadatos.com/v1/finanzas/presupuesto/provincias` | DGSIAF / AD | Annual | years `2004`–`2026` | Yes | `{ anios, provincias, otros, nota }` |
| National spending by province (year) | `https://api.argentinadatos.com/v1/finanzas/presupuesto/provincias/{anio}` | DGSIAF, INDEC, BCRA / AD | Annual | 2025 closed; 2026 partial | Yes | `{ anio, parcial, cerPromedioAnio, provincias: [{ id, nombre, presupuestado, vigente, devengado, pagado, poblacion }], otros, totales, nota }` |
| National spending by province (series) | `https://api.argentinadatos.com/v1/finanzas/presupuesto/provincias/series/{id}` | DGSIAF / AD | Annual | 2004–2026 | Yes | `{ id, nombre, serie: [{ anio, presupuestado, vigente, devengado, pagado, poblacion, cerPromedioAnio }] }` |

---

## Sociedad

| Indicator | Endpoint URL (exact) | Source agency | Frequency | Last data date observed | CORS ok? | Sample shape (TypeScript) |
|-----------|----------------------|---------------|-----------|-------------------------|----------|---------------------------|
| Unemployment (desocupación) | `https://apis.datos.gob.ar/series/api/series/?ids=42.3_EPH_PUNTUATAL_0_M_30&sort=desc` | INDEC EPH | Quarterly | `2026-04-01` → `0.079` (7.9%) | Yes | `SerieGobAr` |
| Poverty (population %) | `https://apis.datos.gob.ar/series/api/series/?ids=64.2_POBLACION_NUA_0_0_34_74&sort=desc` | INDEC EPH | Semiannual | `2026-07-01` → `0.323` (32.3%) | Yes | `SerieGobAr` |
| Poverty (households %) | `https://apis.datos.gob.ar/series/api/series/?ids=63.2_HOGARES_PONUA_0_0_33_21&sort=desc` | INDEC EPH | Semiannual | `2026-07-01` → `0.244` | Yes | `SerieGobAr` |
| Poverty / indigency **lines** (ARS) | `...ids=150.1_LA_POBREZA_0_D_13` · `150.1_LA_INDICIA_0_D_16` | INDEC | Monthly | lines through `2026-08-01` | Yes | `SerieGobAr` |
| Indigence **incidence** % (modern TOTAL) | — | INDEC | Semiannual | — | — | **Gap** in Series API (only discontinued / line series found) |
| Population | `https://apis.datos.gob.ar/series/api/series/?ids=9.1_POB_2004_A_9&sort=desc` (annual) · `9.2_P_2004_T_9` (quarterly) | INDEC / SPE | Annual / quarterly | annual `2025-01-01` → `46_387_098`; quarterly `2026-04-01` | Yes | `SerieGobAr` |
| Education / health indicators | — | — | — | — | — | **Gap** for Overview/Sociedad detail (no curated free series locked in this pass) |

---

## Territorio

| Indicator | Endpoint URL (exact) | Source agency | Frequency | Last data date observed | CORS ok? | Sample shape (TypeScript) |
|-----------|----------------------|---------------|-----------|-------------------------|----------|---------------------------|
| Provinces | `https://apis.datos.gob.ar/georef/api/provincias` | Georef AR | Static | 24 provinces | Yes | `interface GeorefProvincias { cantidad: number; provincias: { id: string; nombre: string; centroide: { lat: number; lon: number } }[] }` |
| Provinces (trimmed fields) | `https://apis.datos.gob.ar/georef/api/provincias?campos=id,nombre,centroide` | Georef AR | Static | 24 | Yes | same |
| Departments | `https://apis.datos.gob.ar/georef/api/departamentos?provincia={id}&max=N` | Georef AR | Static | — | Yes | `{ departamentos: { id: string; nombre: string; provincia: { id: string; nombre: string } }[] }` |
| Municipalities | `https://apis.datos.gob.ar/georef/api/municipios?provincia={id}&max=N` | Georef AR | Static | — | Yes | similar |
| Provincial socio-economic comparisons | Partial: EPH poverty/unemployment by agglomeration series exist in Series API; no single AD “provincias KPI” endpoint | INDEC | Varies | — | Yes (Series) | per-series |
| Provincial budget execution (index) | `https://api.argentinadatos.com/v1/finanzas/provincias/ejecucion` | Secretaría de Hacienda / AD | Annual | years `2005`–`2026` | Yes | `{ fuente, actualizado, anios: number[], provincias: { id, nombre }[] }` |
| Provincial budget execution (year) | `https://api.argentinadatos.com/v1/finanzas/provincias/ejecucion/{anio}` | Secretaría de Hacienda, INDEC, BCRA / AD | Annual (YTD if trimestre &lt; 4) | 2025 Q4; 2026 Q2 | Yes | `{ anio, trimestre, unidad: "millones de pesos", cerPromedioAnio, provincias: [{ id, nombre, poblacion, ingresosTotales, …, resultadoFinanciero }] }` (fields may be null) |
| Provincial budget execution (series) | `https://api.argentinadatos.com/v1/finanzas/provincias/ejecucion/series/{id}` | Secretaría de Hacienda / AD | Annual | 2005–2026 | Yes | `{ id, nombre, fuente, unidad, serie: [{ anio, trimestre, … }] }` |
| CER daily (ArgentinaDatos) | `https://api.argentinadatos.com/v1/finanzas/indices/cer` | BCRA / AD | Daily | `2026-12-19` | Yes | `{ fecha: string; valor: number }[]` |

---

## ArgentinaDatos — full public route index

From OpenAPI (`docs/public/openapi.json`), all `GET` paths under `https://api.argentinadatos.com`:

**Cotizaciones:** `/v1/cotizaciones`, `/v1/cotizaciones/{moneda}`, `/v1/cotizaciones/dolares`, `/v1/cotizaciones/dolares/{casa}`, `/v1/cotizaciones/dolares/{casa}/{fecha}`  

**Finanzas índices:** `/v1/finanzas/indices/inflacion`, `inflacionInteranual`, `uva`, `cer`, `riesgo-pais`, `riesgo-pais/actual`, `riesgo-pais/ultimo`  

**Finanzas provincias:** `/v1/finanzas/provincias/ejecucion`, `/v1/finanzas/provincias/ejecucion/{anio}`, `/v1/finanzas/provincias/ejecucion/series/{id}`  

**Finanzas presupuesto:** `/v1/finanzas/presupuesto/ejecucion`, `/v1/finanzas/presupuesto/finalidad`, `/v1/finanzas/presupuesto/provincias`, `/v1/finanzas/presupuesto/provincias/{anio}`, `/v1/finanzas/presupuesto/provincias/series/{id}`  

**Finanzas tasas / crédito / productos:** `tasas/depositos30Dias`, `plazoFijo`, `plazoFijoUsd`, `plazoFijoPrecancelable`, `plazoFijoUvaPagoPeriodico`, `bonos-cer`, `cauciones/ars`, `cauciones/usd`, `creditos/hipotecariosUva`, `prestamosPersonales`, `prestamosPersonalesBcra`, `cuentas-remuneradas-usd`, `rendimientos`, `rendimientos/{entidad}`, `remesas`, `fal`, `criptopesos`, `mcp`, `brokers/comisiones`, `cobros/comisiones`  

**FCI:** `fci/comparatasas`, `fci/fondos`, `fci/fondos/{nombre}`, `fci/fondos/{nombre}/historico`, `fci/mercado/historico`, `fci/mercadoDinero/{fecha}`, `fci/rentaFija/{fecha}`, `fci/rentaVariable/{fecha}`, `fci/rentaMixta/{fecha}`, `fci/retornoTotal/{fecha}`, `fci/otros/{fecha}`  

**REM:** `finanzas/rem`, `rem/ultimo`, `rem/{año}/{mes}`  

**Política / Congreso:** `diputados/*` (actas, comisiones, diputados, misiones, periodos, recinto, viajes…), `senado/*` (actas, bloques, comisiones, senadores, viajes, gasto…), `politica/indices/confianza-gobierno`, `confianza-gobierno/ultimo`, `presidentes`, `eventos/presidenciales`  

**Otros:** `feriados/{año}`, `feriados-bancarios/{año}`, `estado`

Approximate AD update cadence (from live dates + product knowledge): FX/risk/UVA/cauciones/FCI **business-daily**; CPI **monthly (~mid-month for prior month)**; congressional votes **event-driven**; holidays **yearly**.

---

## Recommended mapping → Overview panels (plan rows 1–5)

| Overview row | Panel | Prefer endpoint | Fallback |
|--------------|-------|-----------------|----------|
| **1. KPIs** | YoY inflation | AD `.../inflacionInteranual` (last point) | BCRA `Monetarias/28` or Series `148.3_...&representation_mode=percent_change_a_year_ago` |
| **1. KPIs** | Official dollar | AD `.../dolares/oficial` (last) or filter `dolares` | BCRA `Monetarias/4` (minorista) / `5` (mayorista) |
| **1. KPIs** | Country risk | AD `.../riesgo-pais/actual` | `.../ultimo` |
| **1. KPIs** | Reserves | BCRA `Monetarias/1` | Series `92.1_RID_0_0_32` |
| **2. Economy** | Inflation evolution | AD `inflacion` + `inflacionInteranual` | Series `148.3_INIVELNAL_DICI_M_26` |
| **2. Economy** | FX evolution | AD `dolares/oficial` + `blue` (+ MEP `bolsa` / CCL `contadoconliqui`) | — |
| **2. Economy** | Macro strip | EMAE `143.3_NO_PR_2004_A_31`, PIB `166.2_PPIB_0_0_3`, unemployment `42.3_EPH_...`, RIPTE `158.1_REPTE_0_0_5` | REM `finanzas/rem/ultimo` for expectations |
| **3. Markets** | Sovereign / CER bonds | AD `finanzas/bonos-cer` | — |
| **3. Markets** | Yield / rates curve proxy | AD `cauciones/ars` + `tasas/depositos30Dias` + `plazoFijo` | BCRA monetarias tasas (`7` BADLAR, `12` depósitos 30d) |
| **3. Markets** | Historical country risk | AD `finanzas/indices/riesgo-pais` | — |
| **3. Markets** | Quotes | AD `cotizaciones/dolares` (multi-casa table) | `cotizaciones` multi-FX |
| **4. Government** | Budget execution | Series IMIG `452.3_RESULTADO_RIO_0_M_18_54` + `378.9_RESULTADO_017_0_M_18_90` | — |
| **4. Government** | Congress composition | AD `diputados/diputados` + `senado/bloques` / `senado/senadores` (filter active mandates) | — |
| **4. Government** | Latest votes | AD `diputados/actas/{año}` + `senado/actas/{año}` (prefer year filter; full actas payloads are huge) | — |
| **5. Society** | Poverty | Series `64.2_POBLACION_NUA_0_0_34_74` | households `63.2_HOGARES_PONUA_0_0_33_21` |
| **5. Society** | Unemployment | Series `42.3_EPH_PUNTUATAL_0_M_30` | — |
| **5. Society** | Population | Series `9.1_POB_2004_A_9` / `9.2_P_2004_T_9` | — |
| **5. Society** | Social extras | Wage index `149.1_TL_INDIIOS_OCTU_0_21`, confidence `politica/indices/confianza-gobierno/ultimo` | — |

**Cache hints (`staleTime`):** FX/risk/reserves minutes–hours; CPI/EMAE/wages ~1 day; EPH poverty/unemployment days–weeks; georef days; congressional lists hours.

---

## Gaps (plan indicators without a reliable free CORS JSON source)

| Plan need | Status |
|-----------|--------|
| **Detailed presupuesto / ejecución presupuestaria** (MECON portal-style) | Available via ArgentinaDatos `/v1/finanzas/presupuesto/*` (ejecución, finalidad, provincias) |
| **Public debt (timely)** | Series `161.1_TL_DEUDRAL_0_0_28` works but last point `2024-04-01` — too stale for a KPI; need MECON debt bulletins / another feed |
| **Hard-currency sovereign bonds / letras curve** | **Prices** via Data912 `arg_bonds` (indicativo); **TIR/yield curve** still a gap (no verified cash-flow schedule) |
| **Indigence incidence % (modern national)** | Series API has poverty incidence + indigency *lines*, not a current TOTAL indigency rate series |
| **Education** | No curated free series selected / verified in this pass |
| **Health** | No curated free series selected / verified in this pass |
| **Provincial KPI dashboard pack** | Georef gives geography only; socio-economic comparisons need many per-agglomeration Series IDs or future AD endpoints |
| **BCRA API v3** | Deprecated (`410`); use **v4** `Monetarias` / `Monetarias/{id}` |

---

## IMIG · flujo ingresos / gastos

Página: `/gobierno/ingresos-gastos`. Dataset IMIG mensual (`452.2_*` / `452.3_*`), unidades **millones de pesos**, frecuencia `R/P1M`, último punto observado ~`2026-08-01`.

**USD:** promedio mensual CCL `(compra+venta)/2` desde ArgentinaDatos `/v1/cotizaciones/dolares/contadoconliqui`; cada mes IMIG → USD, suma 12m → USDb. Subtítulo: **USD corrientes** (sin ajuste IPC EE.UU.).

**% PBI:** serie PIB nominal precios corrientes `9.2_PPC_2004_T_22` (INDEC/SSPM, trimestral, M$ corrientes; mismo nivel que `4.4_OGP_2004_T_17` / legado `166.2_PPIB_0_0_3`). Cada observación trimestral está en **nivel anual** (el promedio de 4T ≈ serie anual `9.1_PPC_2004_A_22`); se usa el **promedio de los 4 trimestres más recientes**, no la suma. `% = fila ARS 12m / PBI ARS (promedio 4T)`.

**Check:** suma hojas de ingresos − suma hojas de gastos = serie resultado financiero `452.3_RESULTADO_ERO_0_M_20_25` en la misma ventana (verificado Sep-2025→Ago-2026, diff 0).

### Mapeo de filas → series

| Fila UI | Tipo | Series (ids) / regla |
|---------|------|----------------------|
| Aportes y contribuciones | ingreso | `452.2_APORTES_COIAL_0_T_39_29` |
| IVA neto de reintegros | ingreso | `452.2_IVA_NETO_RROS_0_T_19_67` |
| Ganancias | ingreso | `452.2_GANANCIASIAS_0_T_9_51` |
| Débitos y créditos | ingreso | `452.2_DEBITOS_CRTOS_0_T_16_22` |
| Otros tributos | ingreso | `452.2_COMBUSTIBLLES_0_T_12_97` + `452.2_BIENES_PERLES_0_T_17_26` + `452.2_IMPUESTOS_NOS_0_T_18_87` + `452.2_RESTO_TRIBIOS_0_T_17_0` |
| Otros ingresos corrientes | ingreso | **residual** = total ingresos − filas de ingreso listadas |
| Derechos de exportación | ingreso | `452.2_DERECHOS_EION_0_T_20_42` |
| Derechos de importación | ingreso | `452.2_DERECHOS_IION_0_T_20_60` |
| Rentas de la propiedad | ingreso | `452.2_FGS_COBRADERO_0_T_53_90` + `452.2_RESTO_RENTDAD_0_T_22_24` |
| Ingresos de capital | ingreso | `452.2_INGRESOS_CTAL_0_T_16_75` |
| Jubilaciones y pensiones (contributivas) | gasto | `452.2_JUBILACIONVAS_0_T_36_18` |
| Funcionamiento y otros | gasto | `452.2_SALARIOSIOS_0_T_8_22` + `452.2_OTROS_GASTNTO_0_T_27_55` |
| Intereses netos | gasto | `452.3_INTERESES_TOS_0_M_15_62` |
| Subsidios económicos | gasto | `452.2_ENERGIAGIA_0_T_7_56` + `452.2_TRANSPORTERTE_0_T_10_32` + `452.2_OTRAS_FUNCNES_0_T_15_25` |
| Asignaciones (universales y familiares) | gasto | `452.2_ASIGNACIONIJO_0_T_26_67` (incluye familiares y universales) |
| PAMI | gasto | `452.2_PRESTACIONSJP_0_T_19_86` (prestaciones INSSJP) |
| Otros programas sociales | gasto | `452.2_OTROS_PROGMAS_0_T_15_11` |
| Otros gastos (capital, transferencias corrientes a provincias y otros) | gasto | **residual** = total gastos − filas de gasto listadas (capital nación/provincias, FFS, transferencias provinciales, resto corrientes, déficit empresas públicas) |
| Pensiones no contributivas | gasto | `452.2_PENSIONES_VAS_0_T_26_164` |
| Universidades | gasto | `452.2_OTROS_CORRDES_0_T_45_79` |

**Totales hoja (para residuales y check):** hojas de ingreso listadas en `IMIG_INGRESO_LEAF_KEYS` y de gasto en `IMIG_GASTO_LEAF_KEYS` (`src/services/ingresos-gastos.ts`). Constante de filas UI: `FISCAL_FLOW_ROWS`.

**Filas omitidas:** ninguna; AUH no tiene serie IMIG separada (va dentro de asignaciones).

---

## Widgets (embed)

Shareable iframes live at `/embed?path=<page>&panel=<panelKey>&theme=…` (no app chrome).

- **`path`**: page pathname that hosts the panel (`/`, `/economia`, `/gobierno/ingresos-gastos`, …). Resolved via `src/features/embed/page-loaders.tsx` (mirrors feature routes — not a per-panel registry).
- **`panel`**: stable panel key. Default = slug of the panel/card title (accents stripped). If two panels on the same page would share a slug, set an explicit `panelKey` prop on `DashboardPanel` / `MetricCard`.
- **`theme`**: `light` | `dark` | `auto` (default auto / `prefers-color-scheme`).

Every `DashboardPanel` and `MetricCard` offers **Insertar widget…** / **Copiar enlace** (plus Copiar imagen / Descargar PNG). No per-panel registration.

**How it renders:** the embed route mounts the same page component off-layout and portals the matching panel into the visible root (hooks/queries keep running). In-panel controls (range tabs, etc.) still work inside the iframe.

**Cost / limitation:** the full page (sibling charts, subnav markup, etc.) still mounts in a hidden container. Acceptable for now; a future optimization could skip non-target work.

**Not found:** bad `path` or unknown `panel` → «Widget no encontrado».

**Framing:** Vite/dev and the repo `vercel.json` do **not** set `X-Frame-Options` or CSP `frame-ancestors`. Embeds are intentionally framable. If a reverse proxy adds restrictive headers later, allow embedding for `/embed` (or omit `frame-ancestors` / use `*`).

Example: `/embed?path=/&panel=ccl-brecha&theme=light` (Overview KPI «CCL / brecha»).

---

## Probe notes

- ArgentinaDatos `access-control-allow-origin: *` on all sampled routes — suitable for a Vite SPA without a backend proxy.
- Prefer **year-scoped** congressional actas and **casa-scoped** FX endpoints; full `dolares`, `diputados/actas`, `senado/actas`, and `fci/fondos` responses are multi‑MB.
- datos.gob.ar Series values for rates/poverty are often **fractions** (`0.079` = 7.9%); AD inflation endpoints return **percent points** (`2.2`).
- BCRA v4 history: `GET https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/{idVariable}` supports `limit` / paging via metadata `resultset`.
