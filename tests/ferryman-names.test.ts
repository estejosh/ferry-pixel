// What Ferryman writes into tasks/<id>/ today (surveyed 13 Dec 2026 across
// every X:\ferry\comms\*-ferryman channel), checked against what we parse.
// `it.fails` marks a known mismatch: the "fix mismatches" M1 step flips it to `it`.
import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { classifyChannelPath } from '../src/watcher'
import { parseChannelEvent } from '../src/types'

const at = (file: string) => classifyChannelPath(join('tasks', 't-fixture1', file))

describe('Ferryman file names today', () => {
  it('classifies order, claim, numbered result and numbered review', () => {
    expect(at('order.json')?.kind).toBe('order')
    expect(at('claim.alpha.json')?.kind).toBe('claim')
    expect(at('result.alpha.001.json')?.kind).toBe('result')
    expect(at('result.alpha.002.json')?.kind).toBe('result')
    expect(at('review.001.json')?.kind).toBe('review')
  })

  it('ignores the other per-task files', () => {
    for (const f of [
      'delivered.alpha.json', 'read.alpha.json', 'release.alpha.json',
      'heartbeat.alpha.json', 'interrupt.alpha.json', 'hold.alpha.json',
      'verification.bravo.001.json', 'recommendation.bravo.001.json',
      'offer.alpha.json', 'contract.json',
    ]) expect(at(f), f).toBeNull()
  })

  it.fails('ignores Syncthing temp and conflict copies', () => {
    expect(at('~syncthing~review.001.json.tmp')).toBeNull()
    expect(at('claim.alpha.sync-conflict-20261201-000000-FIXTURE.json')).toBeNull()
  })
})

describe('Ferryman field shapes today', () => {
  it('reads claim agent and boolean review verdict', () => {
    expect(parseChannelEvent('claim', 't-fixture1', { order_id: 't-fixture1', agent: 'alpha' }))
      .toMatchObject({ agent: 'alpha' })
    expect(parseChannelEvent('review', 't-fixture1', { reviewer: 'bravo', accepted: true }))
      .toMatchObject({ verdict: 'accepted', reviewer: 'bravo' })
    expect(parseChannelEvent('review', 't-fixture1', { reviewer: 'bravo', accepted: false }))
      .toMatchObject({ verdict: 'rejected' })
  })

  it.fails('reads order assignee from assigned_to and title from payload.task', () => {
    const order = { id: 't-fixture1', assigned_to: 'alpha', issued_by: 'bravo', payload: { task: 'Paint the fence' } }
    expect(parseChannelEvent('order', 't-fixture1', order))
      .toMatchObject({ agent: 'alpha', title: 'Paint the fence' })
  })
})
