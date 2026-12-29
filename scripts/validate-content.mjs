#!/usr/bin/env node
/**
 * Content integrity gate (release plan §4, verification gate 1).
 * Fails the build if any fact record is missing required fields,
 * if any FAQ/case-study references a nonexistent fact, or if a
 * fact lacks a real URL. Run: node scripts/validate-content.mjs
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const load = (p) => JSON.parse(readFileSync(join(root, 'src/content', p), 'utf8'))

const facts = load('facts.json')
const concerns = load('concerns.json')
const faqs = load('faq.json')
const caseStudies = load('case-studies.json')
const rumorFacts = load('rumorfact.json')
const pareto = load('pareto.json')
const jobsRoles = load('jobsroles.json')
const realityCheck = load('realitycheck.json')

const errors = []
const factIds = new Set()
const concernIds = new Set(concerns.map((c) => c.id))
const REQUIRED = ['id', 'claim', 'sourceOrg', 'sourceTitle', 'pubDate', 'tier', 'url', 'geography', 'confidence', 'concernTags']
const TIERS = ['government', 'academic', 'independent', 'industry', 'community']

for (const f of facts) {
  for (const field of REQUIRED) {
    if (f[field] === undefined || f[field] === '') errors.push(`fact ${f.id ?? '?'}: missing ${field}`)
  }
  if (factIds.has(f.id)) errors.push(`fact ${f.id}: duplicate id`)
  factIds.add(f.id)
  if (f.tier && !TIERS.includes(f.tier)) errors.push(`fact ${f.id}: invalid tier "${f.tier}"`)
  if (f.url && !/^https:\/\//.test(f.url)) errors.push(`fact ${f.id}: url must be https`)
  if (f.pubDate && !/^\d{4}-\d{2}-\d{2}$/.test(f.pubDate)) errors.push(`fact ${f.id}: pubDate must be YYYY-MM-DD`)
  for (const tag of f.concernTags ?? []) {
    if (!concernIds.has(tag) && tag !== 'trust') errors.push(`fact ${f.id}: unknown concern tag "${tag}"`)
  }
  if (f.tier === 'industry' && f.companyReported !== true) {
    errors.push(`fact ${f.id}: tier "industry" requires companyReported: true`)
  }
}

for (const q of faqs) {
  for (const fid of q.factIds ?? []) {
    if (!factIds.has(fid)) errors.push(`faq ${q.id}: references unknown fact "${fid}"`)
  }
  if ((q.answer20w ?? '').split(/\s+/).length > 28) {
    errors.push(`faq ${q.id}: answer20w exceeds ~20 words`)
  }
}

for (const cs of caseStudies) {
  for (const fid of cs.factIds ?? []) {
    if (!factIds.has(fid)) errors.push(`case study ${cs.id}: references unknown fact "${fid}"`)
  }
}

for (const b of rumorFacts) {
  if (!concernIds.has(b.concernId)) errors.push(`rumorfact ${b.id}: unknown concernId "${b.concernId}"`)
  for (const fid of b.factIds ?? []) {
    if (!factIds.has(fid)) errors.push(`rumorfact ${b.id}: references unknown fact "${fid}"`)
  }
  for (const field of ['question', 'shortAnswer', 'whyConcerned', 'whatDetermines', 'verify']) {
    if (!b[field]) errors.push(`rumorfact ${b.id}: missing ${field}`)
  }
}

for (const e of [...pareto.quantified, ...pareto.qualitative]) {
  if (!factIds.has(e.factId)) errors.push(`pareto "${e.concern}": references unknown fact "${e.factId}"`)
}
if (!pareto.methodology) errors.push('pareto: missing methodology statement (required — brief §7)')

for (const fid of jobsRoles.staffing?.factIds ?? []) {
  if (!factIds.has(fid)) errors.push(`jobsroles staffing: references unknown fact "${fid}"`)
}
for (const r of jobsRoles.roles ?? []) {
  if (!r.sourceUrl || !/^https:\/\//.test(r.sourceUrl)) errors.push(`jobsroles "${r.role}": missing/invalid sourceUrl`)
}
for (const item of realityCheck.items ?? []) {
  for (const fid of item.factIds ?? []) {
    if (!factIds.has(fid)) errors.push(`realitycheck ${item.id}: references unknown fact "${fid}"`)
  }
  if (!item.verdict || !item.whatDataShows) errors.push(`realitycheck ${item.id}: missing verdict or whatDataShows`)
}

// v2.0: state dataset for the Model Builder
const statesData = load('states.json')
const meta = load('meta.json')
const STATE_FIELDS = ['code', 'name', 'avgEffectivePropertyTaxRate', 'propertyTaxClass', 'taxesEquipmentBPP', 'dcSalesTaxExemption', 'residentialElecPrice', 'industrialElecPrice', 'climateZone', 'doeZone', 'sources']
const TRI = ['yes', 'no', 'partial']
const ZONES = ['cool', 'moderate', 'hot-dry', 'hot-humid']
if (!Array.isArray(statesData.states) || statesData.states.length !== 51) {
  errors.push(`states: expected 51 records (50 states + DC), got ${statesData.states?.length}`)
}
if (!statesData.asOf || !statesData.methodology) errors.push('states: missing asOf or methodology')
const stateCodes = new Set()
for (const s of statesData.states ?? []) {
  for (const field of STATE_FIELDS) {
    if (s[field] === undefined || s[field] === null || s[field] === '') errors.push(`state ${s.code ?? '?'}: missing ${field}`)
  }
  if (stateCodes.has(s.code)) errors.push(`state ${s.code}: duplicate code`)
  stateCodes.add(s.code)
  if (!TRI.includes(s.taxesEquipmentBPP)) errors.push(`state ${s.code}: invalid taxesEquipmentBPP`)
  if (!TRI.includes(s.dcSalesTaxExemption)) errors.push(`state ${s.code}: invalid dcSalesTaxExemption`)
  if (!ZONES.includes(s.climateZone)) errors.push(`state ${s.code}: invalid climateZone "${s.climateZone}"`)
  if (!(s.avgEffectivePropertyTaxRate > 0.002 && s.avgEffectivePropertyTaxRate < 0.06)) {
    errors.push(`state ${s.code}: property tax rate ${s.avgEffectivePropertyTaxRate} out of sane bounds`)
  }
  if (!(s.residentialElecPrice > 5 && s.residentialElecPrice < 60)) errors.push(`state ${s.code}: residential price out of bounds`)
  if (!(s.industrialElecPrice > 3 && s.industrialElecPrice < 50)) errors.push(`state ${s.code}: industrial price out of bounds`)
  for (const [k, v] of Object.entries(s.sources ?? {})) {
    if (!factIds.has(v) && !/^https:\/\//.test(v)) errors.push(`state ${s.code}: source ${k} "${v}" is neither a fact id nor an https URL`)
  }
}
if (!meta.lastReviewed || !/^\d{4}-\d{2}$/.test(meta.lastReviewed)) errors.push('meta: lastReviewed must be YYYY-MM')
for (const fid of meta.whatsNew ?? []) {
  if (!factIds.has(fid)) errors.push(`meta whatsNew: unknown fact "${fid}"`)
}

if (errors.length) {
  console.error(`✗ Content validation failed (${errors.length} problem${errors.length > 1 ? 's' : ''}):`)
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}
console.log(`✓ Content valid: ${facts.length} facts, ${concerns.length} concerns, ${faqs.length} FAQs, ${caseStudies.length} case studies, ${rumorFacts.length} rumor-fact blocks, ${pareto.quantified.length + pareto.qualitative.length} pareto entries, ${statesData.states.length} state records (as of ${statesData.asOf}).`)
