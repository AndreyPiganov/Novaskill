import { describe, expect, it } from 'vitest'
import { baseline, required, simulate, staffFor, growth, months, format } from '../src/analytics'

describe('Планирование смен', () => {
  it('покрывает неделю при обоих графиках', () => {
    expect(required).toBe(7)
    expect(staffFor(required, 6)).toBe(9)
    expect(baseline).toMatchObject({ staff: 10, withReserve: 12, delta: 1, status: 'Баланс' })
    expect(format(baseline.hours, 2)).toBe('6,86')
  })
  it.each([
    [5, 9.6, 'Дефицит'],
    [6, 8, 'Дефицит'],
    [8, 6, 'Резерв'],
    [10, 4.8, 'Резерв'],
  ] as const)('смена из %i', (shift, hours, status) => {
    expect(simulate(shift)).toMatchObject({ hours, status, capacity: shift * 7 })
  })
  it('проверяет границы', () => {
    for (const n of [0, 1.5, 16]) expect(() => simulate(n)).toThrow()
    expect(simulate(1).delta).toBe(-41)
    expect(simulate(15).delta).toBe(57)
  })
  it('считает рост за лето', () => {
    expect(growth(months[2].warm, months[0].warm)).toBeCloseTo(91.3, 1)
    expect(growth(months[2].hot, months[0].hot)).toBe(100)
  })
})
