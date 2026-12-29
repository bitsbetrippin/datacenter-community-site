/*
 * Data Centers, Answered With Data (v2.0)
 * Original design: BitsBeTrippin (bitsbetrippin.io)
 * Development and site construction support: Claude (Anthropic)
 * Requirements independently validated against the original project brief;
 * see docs/REQUIREMENTS.md for the ask-to-implementation mapping.
 */
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { states, stateByCode, statesContent, factById } from '../../content'
import { CitationPopover } from '../CitationPopover'

/**
 * v2.0 Data Center Model Builder (update brief workstream B).
 * One state-aware model: pick a state and a design, watch every community-facing
 * answer change. Absorbs the four v1 calculators (what-if, water, noise, economics)
 * into a single tool fed by the sourced 51-state dataset in src/content/states.json.
 * County-level rates are explicitly backlog; every tax output is a state-average
 * estimate and is labeled that way.
 *
 * Core constants carry over from the v1 tools and their fact records:
 * acres/MW 0.5-1.5 (APA), homes 10,791 kWh/yr (EIA), evaporative WUE by climate
 * (arXiv 2304.03271), grid water ~3.1 L/kWh, EPA home 300 gal/day, noise physics
 * -6 dB per doubling (FHWA), ops 0.15-0.35 FTE/MW and construction 0.7-2.0/MW
 * (USC), capex $7-16M/MW (industry synthesis), year-1 equipment assessment ~50%
 * (Loudoun schedule, used as a national proxy and labeled as such).
 */

const COOLING = {
  evaporative: { label: 'Evaporative towers', pue: 1.25, noiseDba50: 70, note: 'Least energy, most onsite water' },
  hybrid: { label: 'Hybrid (evaporative + dry)', pue: 1.3, noiseDba50: 69, note: 'Middle ground on water and energy' },
  air: { label: 'Air-cooled (dry)', pue: 1.4, noiseDba50: 68, note: 'Near-zero onsite water, ~10-15% more energy' },
  closedloop: { label: 'Closed-loop liquid', pue: 1.2, noiseDba50: 62, note: 'Filled once, like a radiator; the direction new AI builds are heading' },
} as const

const POWER_ARCH = {
  grid: { label: 'Grid only', note: 'Standard path: utility interconnection and a dedicated substation paid by the facility. Who pays for wider grid upgrades depends on your state tariff; 27 states now have large-load tariffs designed to protect other customers.' },
  gridDr: { label: 'Grid + demand response', note: 'The facility agrees to curtail or shift computing during grid peaks (Google has announced ~1 GW of such agreements; an EPRI demonstration cut an AI cluster 25% for 3 hours). Reduces peak strain; still needs full interconnection.' },
  onsiteGas: { label: 'Grid + onsite gas turbines', note: 'Fastest to power but highest local air impact and permitting risk. Unpermitted turbines in Memphis became a major enforcement and trust failure. Expect air-permit scrutiny.' },
  nuclearPpa: { label: 'Nuclear power purchase deal', note: 'Contracts with existing reactors are real (the Three Mile Island restart for Microsoft targets 2027). Power still flows through the shared grid, and no SMR powers any data center today.' },
} as const

const CLIMATE_WUE: Record<string, { evapWUE: number; label: string }> = {
  cool: { evapWUE: 1.0, label: 'cool' },
  moderate: { evapWUE: 2.2, label: 'moderate' },
  'hot-dry': { evapWUE: 4.5, label: 'hot and dry' },
  'hot-humid': { evapWUE: 2.6, label: 'hot and humid' },
}

const GRID_L_PER_KWH = 3.1
const GAL_PER_L = 1 / 3.785
const EPA_HOME_GAL_DAY = 300
const HOME_KWH_YR = 10791
const TECH_SALARY = 54000

type CoolingKey = keyof typeof COOLING
type ArchKey = keyof typeof POWER_ARCH

const PRESETS: { label: string; params: Record<string, string> }[] = [
  { label: 'Hyperscale campus (VA)', params: { state: 'VA', mw: '300', cool: 'evaporative', arch: 'grid', setback: '500' } },
  { label: 'Mid-size facility (OH)', params: { state: 'OH', mw: '100', cool: 'hybrid', arch: 'gridDr', setback: '300' } },
  { label: 'AI campus (TX)', params: { state: 'TX', mw: '1000', cool: 'closedloop', arch: 'gridDr', setback: '1000' } },
]

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return `${Math.round(n)}`
}
function fmtM(m: number): string {
  if (m >= 1000) return `$${(m / 1000).toFixed(2)}B`
  if (m >= 1) return `$${m.toFixed(1)}M`
  return `$${Math.round(m * 1000).toLocaleString()}k`
}

function Cite({ id }: { id: string }) {
  const fact = factById(id)
  return fact ? <CitationPopover fact={fact} /> : null
}

function num(v: string | null, def: number, min: number, max: number): number {
  const n = Number(v)
  return Number.isFinite(n) && n >= min && n <= max ? n : def
}

export function ModelBuilder({ focus }: { focus?: string }) {
  const [params, setParams] = useSearchParams()

  const stateCode = stateByCode(params.get('state') ?? '') ? (params.get('state') as string) : 'VA'
  const mw = num(params.get('mw'), 250, 50, 1000)
  const coolParam = params.get('cool') ?? 'evaporative'
  const cooling: CoolingKey = coolParam in COOLING ? (coolParam as CoolingKey) : 'evaporative'
  const archParam = params.get('arch') ?? 'grid'
  const arch: ArchKey = archParam in POWER_ARCH ? (archParam as ArchKey) : 'grid'
  const setback = num(params.get('setback'), 500, 100, 2000)
  const load = num(params.get('load'), 80, 40, 100)
  const capexPerMw = num(params.get('capex'), 10, 7, 16)
  const equipShare = num(params.get('equip'), 55, 40, 75)
  const abatePct = num(params.get('abate'), 0, 0, 100)
  const barrier = params.get('barrier') === '1'

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    setParams(next, { replace: true })
  }
  const applyPreset = (p: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(p)) next.set(k, v)
    setParams(next, { replace: true })
  }

  const st = stateByCode(stateCode)!

  const out = useMemo(() => {
    // Land and construction
    const acresLow = Math.round(mw * 0.5)
    const acresHigh = Math.round(mw * 1.5)
    const buildings = Math.max(1, Math.round(mw / 60))
    const buildYears = mw <= 100 ? '1.5-2.5 years' : mw <= 400 ? '2-4 years (phased)' : '3-6+ years (phased campus)'
    // Power
    const annualMwh = mw * 8760 * (load / 100)
    const homes = Math.round((annualMwh * 1000) / HOME_KWH_YR)
    // Water
    const itKwhDay = mw * 1000 * 24 * (load / 100)
    const evapBase = CLIMATE_WUE[st.climateZone].evapWUE
    const onsiteWUE = cooling === 'evaporative' ? evapBase : cooling === 'hybrid' ? evapBase * 0.45 : cooling === 'air' ? 0.03 : 0.01
    const onsiteGalDay = itKwhDay * onsiteWUE * GAL_PER_L
    const indirectGalDay = itKwhDay * COOLING[cooling].pue * GRID_L_PER_KWH * GAL_PER_L
    const waterHomes = Math.round(onsiteGalDay / EPA_HOME_GAL_DAY)
    // Noise
    const noiseRaw = COOLING[cooling].noiseDba50 - 20 * Math.log10(setback / 50) - (barrier ? 7 : 0)
    const noise = Math.max(25, Math.round(noiseRaw))
    // Jobs
    const opsLow = Math.round(mw * 0.15)
    const opsHigh = Math.round(mw * 0.35)
    const conLow = Math.round(mw * 0.7)
    const conHigh = Math.round(mw * 2.0)
    // Taxes (state-average methodology; see methodology drawer)
    const capexM = mw * capexPerMw
    const rate = st.avgEffectivePropertyTaxRate
    const realBase = capexM * (1 - equipShare / 100)
    const equipBase = capexM * (equipShare / 100)
    const realTaxY1 = realBase * rate * (1 - abatePct / 100)
    const equipProxy = equipBase * 0.5 * rate
    const equipLow = st.taxesEquipmentBPP === 'yes' ? equipProxy : 0
    const equipHigh = st.taxesEquipmentBPP === 'no' ? 0 : equipProxy
    const payrollM = (opsLow * TECH_SALARY) / 1_000_000
    return {
      acresLow, acresHigh, buildings, buildYears, annualMwh, homes,
      onsiteGalDay, indirectGalDay, waterHomes, noise,
      opsLow, opsHigh, conLow, conHigh,
      capexM, realTaxY1, equipLow, equipHigh, equipBase, payrollM,
    }
  }, [mw, load, cooling, setback, barrier, capexPerMw, equipShare, abatePct, st])

  const cardCls = 'rounded-xl border border-[color:var(--color-hairline)] bg-surface p-5 scroll-mt-20'
  const focusRing = (id: string) => (focus === id ? ' outline outline-2 outline-[color:var(--color-brand)]' : '')
  const exemptionWord = st.dcSalesTaxExemption === 'yes' ? 'exempt' : st.dcSalesTaxExemption === 'partial' ? 'conditionally exempt' : 'taxed'

  return (
    <div className="space-y-5">
      {/* Inputs */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Build your hypothetical facility</h2>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => applyPreset(p.params)}
                className="rounded-full border border-[color:var(--color-hairline)] px-3 py-1 text-xs font-medium text-ink-secondary hover:text-ink">
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Every answer below updates as you change the design. The address bar updates too,
          so you can copy the link to share exactly what you built. Modeled estimates from
          sourced benchmarks, not predictions for any real project.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-sm">
            <span className="font-medium text-ink">State</span>
            <select value={stateCode} onChange={(e) => setParam('state', e.target.value)}
              className="mt-1 w-full rounded-md border border-[color:var(--color-hairline)] bg-surface p-2 text-ink">
              {states.map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
            <span className="mt-0.5 block text-xs text-ink-muted">
              Sets tax treatment, electricity prices, and climate for water modeling
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">Campus size: {mw} MW</span>
            <input type="range" min={50} max={1000} step={50} value={mw}
              onChange={(e) => setParam('mw', e.target.value)}
              className="mt-1 w-full accent-[color:var(--color-brand)]" />
            <span className="text-xs text-ink-muted">50 MW edge site to 1 GW AI campus</span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">Operating load: {load}%</span>
            <input type="range" min={40} max={100} step={5} value={load}
              onChange={(e) => setParam('load', e.target.value)}
              className="mt-1 w-full accent-[color:var(--color-brand)]" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">Cooling design</span>
            <select value={cooling} onChange={(e) => setParam('cool', e.target.value)}
              className="mt-1 w-full rounded-md border border-[color:var(--color-hairline)] bg-surface p-2 text-ink">
              {Object.entries(COOLING).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <span className="mt-0.5 block text-xs text-ink-muted">{COOLING[cooling].note}</span>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">Power architecture</span>
            <select value={arch} onChange={(e) => setParam('arch', e.target.value)}
              className="mt-1 w-full rounded-md border border-[color:var(--color-hairline)] bg-surface p-2 text-ink">
              {Object.entries(POWER_ARCH).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">Setback to nearest home: {setback.toLocaleString()} ft</span>
            <input type="range" min={100} max={2000} step={100} value={setback}
              onChange={(e) => setParam('setback', e.target.value)}
              className="mt-1 w-full accent-[color:var(--color-brand)]" />
            <label className="mt-1 flex items-center gap-2 text-xs text-ink">
              <input type="checkbox" checked={barrier} onChange={(e) => setParam('barrier', e.target.checked ? '1' : '0')}
                className="accent-[color:var(--color-brand)]" />
              Acoustic barrier or berm (must block line of sight)
            </label>
          </label>
        </div>
      </div>

      {/* State context */}
      <div className={cardCls + focusRing('state')} id="state-context">
        <h3 className="text-sm font-bold text-ink">What {st.name} brings to the table</h3>
        <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Equipment (server) taxation</p>
            <p className="mt-0.5 text-ink-secondary">
              {st.taxesEquipmentBPP === 'yes' ? 'Taxed. ' : st.taxesEquipmentBPP === 'no' ? 'Not taxed. ' : 'Partially taxed. '}
              {st.bppNote || 'See methodology for how this drives local revenue.'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Sales tax on equipment purchases</p>
            <p className="mt-0.5 text-ink-secondary">
              {exemptionWord.charAt(0).toUpperCase() + exemptionWord.slice(1)}.{' '}
              {st.exemptionNote || ''}
            </p>
          </div>
          {st.dcMarketNote ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Market</p>
              <p className="mt-0.5 text-ink-secondary">{st.dcMarketNote}</p>
            </div>
          ) : null}
          {st.legislationNote ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Recent rules</p>
              <p className="mt-0.5 text-ink-secondary">{st.legislationNote}</p>
            </div>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          State dataset as of {statesContent.asOf}. Sources: <Cite id="lincoln-proptax-2025" />{' '}
          <Cite id="taxfoundation-tpp-2025" /> <Cite id="ntu-exemptions-2026" />{' '}
          <Cite id="eia-state-prices-2026" /> <Cite id="pnnl-climate-zones" />
        </p>
      </div>

      {/* Outputs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cardCls + focusRing('taxes')} id="taxes">
          <h3 className="text-sm font-bold text-ink">Local tax revenue (year 1, modeled)</h3>
          <p className="mt-2 text-2xl font-bold text-brand-deep">
            {out.equipLow === out.equipHigh
              ? fmtM(out.realTaxY1 + out.equipLow)
              : `${fmtM(out.realTaxY1 + out.equipLow)} to ${fmtM(out.realTaxY1 + out.equipHigh)}`}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {fmtM(out.realTaxY1)} real property{abatePct > 0 ? ` (after ${abatePct}% abatement)` : ''} +{' '}
            {out.equipLow === out.equipHigh ? fmtM(out.equipLow) : `${fmtM(out.equipLow)}-${fmtM(out.equipHigh)}`} equipment,
            on {fmtM(out.capexM)} capex at {st.name}'s {(st.avgEffectivePropertyTaxRate * 100).toFixed(2)}% average effective commercial rate
          </p>
          <p className="mt-2 rounded-md bg-brand-wash p-2 text-xs text-brand-deep">
            {st.taxesEquipmentBPP === 'yes'
              ? `${st.name} taxes business equipment, which is most of a data center's value. Our uniform proxy is conservative here: counties with special computer-equipment rates (Loudoun, VA charges $4.15 per $100) collect several times more than shown.`
              : st.taxesEquipmentBPP === 'no'
                ? `${st.name} does not tax business equipment, which is most of a data center's value. Local revenue comes from the building alone: a fraction of what the same facility yields in an equipment-tax state.`
                : `${st.name} partially taxes business equipment (${st.bppNote ? 'see note above' : 'exemptions apply'}), so the equipment line is shown as a range from fully exempt to fully taxed.`}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Equipment purchases are {exemptionWord} from sales tax in {st.name}.
            {st.dcSalesTaxExemption !== 'no' ? ' For scale: Virginia\'s exemption cost $928.6M in FY23, a state-level cost that does not reduce local revenue.' : ''}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="font-medium text-ink">Capex: ${capexPerMw}M per MW ({fmtM(out.capexM)})</span>
              <input type="range" min={7} max={16} step={1} value={capexPerMw}
                onChange={(e) => setParam('capex', e.target.value)}
                className="mt-1 w-full accent-[color:var(--color-brand)]" />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-ink">Equipment share: {equipShare}%</span>
              <input type="range" min={40} max={75} step={5} value={equipShare}
                onChange={(e) => setParam('equip', e.target.value)}
                className="mt-1 w-full accent-[color:var(--color-brand)]" />
            </label>
            <label className="block text-xs sm:col-span-2">
              <span className="font-medium text-ink">Real-property abatement negotiated: {abatePct}%</span>
              <input type="range" min={0} max={100} step={5} value={abatePct}
                onChange={(e) => setParam('abate', e.target.value)}
                className="mt-1 w-full accent-[color:var(--color-brand)]" />
            </label>
          </div>
          <details className="mt-3 rounded-lg bg-[color:var(--color-hairline)]/50 p-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink">Show the math and its honest limits</summary>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>STATE AVERAGE, NOT YOUR COUNTY: the rate is the effective commercial rate in {st.name}'s largest city from the Lincoln Institute 50-state study (taxes paid 2025). Actual rates are set locally and vary widely within every state. County-level modeling is on this site's roadmap.</li>
              <li>Real property: capex × (1 − equipment share) × rate × (1 − abatement).</li>
              <li>Equipment: capex × equipment share × 50% year-1 assessment × rate, only where the state taxes business equipment. The 50% year-1 assessment is Loudoun County's schedule used as a national proxy; equipment value then depreciates fast and holds up only with server refreshes every 3-7 years.</li>
              <li>Some equipment-tax states apply special (higher or lower) rates to computer equipment: Loudoun's $4.15 per $100 is far above its real property rate, so this proxy understates Virginia-style outcomes.</li>
              <li>Sales tax is shown as a status, not a dollar figure, because this dataset does not carry state sales tax rates. It is a state-level cost, separate from local property revenue.</li>
              <li>Service costs to the locality (fire capability, roads, water) are real but small relative to revenue in documented cases; itemize them, do not ignore them.</li>
            </ul>
            <p className="mt-2">
              Sources: <Cite id="lincoln-proptax-2025" /> <Cite id="taxfoundation-tpp-2025" />{' '}
              <Cite id="loudoun-share-and-rates" /> <Cite id="va-sales-tax-exemption" />
            </p>
          </details>
        </div>

        <div className={cardCls + focusRing('power')} id="power">
          <h3 className="text-sm font-bold text-ink">Electricity</h3>
          <p className="mt-2 text-2xl font-bold text-ink">≈ {fmtNum(out.homes)} homes</p>
          <p className="mt-1 text-xs text-ink-secondary">
            {mw} MW at {load}% load ≈ {fmtNum(out.annualMwh)} MWh/year, against the EIA average home (10,791 kWh/yr)
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            {st.name} average retail prices: {st.residentialElecPrice.toFixed(1)}¢/kWh residential,{' '}
            {st.industrialElecPrice.toFixed(1)}¢/kWh industrial (EIA, Oct 2026). Large facilities
            usually negotiate special contracts or fall under large-load tariffs.
          </p>
          <p className="mt-2 rounded-md bg-[color:var(--color-hairline)]/50 p-2 text-xs text-ink-secondary">
            {POWER_ARCH[arch].note}
          </p>
          <details className="mt-3 rounded-lg bg-[color:var(--color-hairline)]/50 p-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink">Will this raise my bill? The honest answer</summary>
            <p className="mt-2">
              It depends on your market and the deal. Independent evidence now points both ways:
              a Dallas Fed model attributes a 6.9% national wholesale price increase to data
              centers by 2025 (up to ~15% in Northern Virginia), and PJM's market monitor
              attributes $29.4B in capacity costs to forecast data center load. But a
              retrospective study found utilities with data center growth often cut real rates,
              and 27 states now have tariffs that push grid costs onto the facilities themselves.
              Ask which tariff the facility signs and who pays for the substation.
            </p>
            <p className="mt-2">
              Sources: <Cite id="dallas-fed-wholesale-2026" /> <Cite id="pjm-imm-capacity-attribution" />{' '}
              <Cite id="pjm-capacity-price-record" /> <Cite id="eei-large-load-tariffs-2026" />{' '}
              <Cite id="eia-state-prices-2026" />
            </p>
          </details>
        </div>

        <div className={cardCls + focusRing('water')} id="water">
          <h3 className="text-sm font-bold text-ink">Water</h3>
          <p className="mt-2 text-2xl font-bold text-brand-deep">{fmtNum(out.onsiteGalDay)} gal/day onsite</p>
          <p className="mt-1 text-xs text-ink-secondary">
            ≈ {out.waterHomes.toLocaleString()} average homes (EPA 300 gal/day), in {st.name}'s{' '}
            {CLIMATE_WUE[st.climateZone].label} climate (DOE zone {st.doeZone})
          </p>
          {st.climateZone === 'hot-humid' ? (
            <p className="mt-1 text-xs text-ink-muted">
              Hot-humid note: humidity limits how well evaporative cooling works here, which
              pushes designs toward more energy use or liquid cooling rather than more water.
            </p>
          ) : null}
          {st.climateNote ? <p className="mt-1 text-xs text-ink-muted">{st.climateNote}</p> : null}
          <p className="mt-2 text-xs text-ink-secondary">
            Plus ≈ {fmtNum(out.indirectGalDay)} gal/day consumed at power plants generating its
            electricity (grid average ~3.1 L/kWh), wherever that generation sits.
          </p>
          <p className="mt-2 rounded-md bg-brand-wash p-2 text-xs text-brand-deep">
            {cooling === 'evaporative' || cooling === 'hybrid'
              ? 'With evaporative cooling, roughly 80% of onsite water evaporates and leaves the watershed; ~20% returns as blowdown.'
              : 'This design uses almost no water onsite; the water footprint shifts to the power plants.'}
          </p>
          <details className="mt-3 rounded-lg bg-[color:var(--color-hairline)]/50 p-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink">Methodology and sources</summary>
            <p className="mt-2">
              Onsite = IT energy × WUE. Evaporative WUE by climate zone (~1.0 cool, ~2.2
              moderate, ~4.5 hot-dry L/kWh; hot-humid modeled at ~2.6 with an effectiveness
              caveat) from UC Riverside/UT Arlington research; air-cooled ≈0.03, closed-loop
              ≈0.01. Hybrid modeled at 45% of evaporative. State climate zone is the dominant
              DOE Building America zone, corridor-adjusted. Real projects vary: demand the
              site-specific water balance in the zoning application. Fleet contrasts for scale:
              hyperscaler-reported WUEs run 0.12-0.27 L/kWh (company-reported).
            </p>
            <p className="mt-2">
              Sources: <Cite id="pnnl-climate-zones" /> <Cite id="microsoft-wue" />{' '}
              <Cite id="aws-wue-2025" /> <Cite id="google-2024-water" />
            </p>
          </details>
        </div>

        <div className={cardCls + focusRing('noise')} id="noise">
          <h3 className="text-sm font-bold text-ink">Noise at the nearest home</h3>
          <p className="mt-2 text-2xl font-bold text-ink">~{out.noise} dBA</p>
          <p className="mt-1 text-xs text-ink-secondary">
            {COOLING[cooling].label} cooling at {setback.toLocaleString()} ft
            {barrier ? ', with an acoustic barrier (−7 dB)' : ''}
          </p>
          <p className={`mt-2 rounded-md p-2 text-xs ${out.noise >= 50 ? 'bg-[color:var(--color-status-critical)]/10 text-[color:var(--color-status-critical)]' : 'bg-[color:var(--color-status-good)]/10 text-[color:var(--color-status-good)]'}`}>
            {out.noise > 50
              ? `${out.noise - 50} dB above a typical 50 dBA nighttime property-line limit. This design needs quieter equipment, more distance, or barriers.`
              : out.noise === 50
                ? 'Right at a typical 50 dBA nighttime property-line limit, with no margin for wind, terrain, or low-frequency hum. Add distance, barriers, or quieter equipment.'
                : `${50 - out.noise} dB below a typical 50 dBA nighttime property-line limit.`}
          </p>
          <details className="mt-3 rounded-lg bg-[color:var(--color-hairline)]/50 p-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink">Methodology and limits</summary>
            <p className="mt-2">
              Point-source physics: −6 dB per doubling of distance (FHWA), floored at 25 dBA
              rural background. This ideal-conditions model understates low-frequency hum,
              which carries on still nights, and ignores wind and terrain. Generator tests add
              brief, louder events (90-105 dBA at 25 ft). Enforceable property-line limits with
              dBA and dBC measurement beat any model, including this one. Adopted setbacks for
              reference: Fairfax 200 ft buildings / 300 ft generators; Henrico 500 ft.
            </p>
          </details>
        </div>

        <div className={cardCls + focusRing('jobs')} id="jobs">
          <h3 className="text-sm font-bold text-ink">Jobs and payroll</h3>
          <p className="mt-2 text-2xl font-bold text-ink">{out.opsLow}-{out.opsHigh} permanent</p>
          <p className="mt-1 text-xs text-ink-secondary">
            Total 24/7 headcount at 0.15-0.35 jobs per MW; {out.conLow.toLocaleString()}-{out.conHigh.toLocaleString()} construction
            workers at peak. Permanent payroll starts around {fmtM(out.payrollM)}/yr at entry
            technician wages and runs higher with the real role mix (engineers to $175k+ medians).
          </p>
          <p className="mt-2 rounded-md bg-[color:var(--color-hairline)]/50 p-2 text-xs text-ink-secondary">
            Published per-facility jobs figures are total headcount, not one shift. Do not
            multiply them by shifts; the 24/7 math is already inside them.
          </p>
          <details className="mt-3 rounded-lg bg-[color:var(--color-hairline)]/50 p-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer font-medium text-ink">Sources and the honest caveat</summary>
            <p className="mt-2">
              Per-MW staffing from USC research; ~50 jobs per building (Virginia JLARC);
              independent county-level research (Brookings) finds net employment effects of
              100-200 jobs, smaller than industry studies claim. Wages: BLS May 2025 medians
              run from $38k (security guards) through $63k (electricians) to $134k (network
              architects) and $175k (IS managers). See the Jobs page for the full role matrix.
            </p>
            <p className="mt-2">
              Sources: <Cite id="bls-trades-wages-2025" /> <Cite id="bls-network-architect-median" />{' '}
              <Cite id="fed-ai-gdp-2026" />
            </p>
          </details>
        </div>

        <div className={cardCls + focusRing('land')} id="land">
          <h3 className="text-sm font-bold text-ink">Land and construction</h3>
          <p className="mt-2 text-2xl font-bold text-ink">{out.acresLow}-{out.acresHigh} acres</p>
          <p className="mt-1 text-xs text-ink-secondary">
            ~{out.buildings} building{out.buildings > 1 ? 's' : ''} (APA 0.5-1.5 acres/MW) built over {out.buildYears}
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            Construction is the loudest, most disruptive phase: truck traffic, dust, and a
            workforce that peaks in the hundreds to thousands and then leaves. Ask for a
            construction management plan with routes, hours, and a complaint line.
          </p>
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        All outputs are modeled estimates from sourced benchmarks (each card shows its math and
        sources). Tax figures are state averages: actual rates are set by counties and cities.
        For a real proposal, request the site-specific water balance, acoustic study, utility
        agreement, and fiscal impact analysis, then compare them against these benchmarks.
      </p>
    </div>
  )
}
