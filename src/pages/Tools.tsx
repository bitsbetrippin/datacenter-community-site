/*
 * Data Centers, Answered With Data (v2.0)
 * Original design: BitsBeTrippin (bitsbetrippin.io)
 * Development and site construction support: Claude (Anthropic)
 * Requirements independently validated against the original project brief;
 * see docs/REQUIREMENTS.md for the ask-to-implementation mapping.
 */
import { useSearchParams } from 'react-router-dom'
import { ModelBuilder } from '../components/tools/ModelBuilder'

export function Tools() {
  const [params] = useSearchParams()
  const focus = params.get('focus') ?? undefined

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">
          The Model Builder: design a data center, see what it means for a community
        </h1>
        <p className="mt-1 max-w-2xl text-ink-secondary">
          The honest answer to most data center questions is "it depends on the design and
          the state." Pick a state, size the facility, choose the cooling and power design,
          and watch the land, electricity, water, noise, jobs, and tax answers all change at
          once. Every number shows its math and its sources.
        </p>
      </header>
      <ModelBuilder focus={focus} />
    </div>
  )
}
