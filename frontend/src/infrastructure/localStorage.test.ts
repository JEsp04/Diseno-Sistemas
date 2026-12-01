import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyData, loadData } from './localStorage'

const storageKey = 'sat.frontend.v1'

function stubLocalStorage(saved: string | null) {
  const values = new Map<string, string>()
  if (saved !== null) values.set(storageKey, saved)
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
  }
  vi.stubGlobal('localStorage', storage)
  return storage
}

describe('local data validation', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads valid stored data', () => {
    const data = createEmptyData()
    stubLocalStorage(JSON.stringify(data))

    expect(loadData()).toEqual({ data, error: null })
  })

  it('loads a requested seed only when storage is empty', () => {
    stubLocalStorage(null)
    vi.stubGlobal('window', { location: { search: '?seed=schedule' } })

    const result = loadData()
    expect(result.data.employees).toHaveLength(5)
    expect(result.error).toBeNull()
  })

  it('prefers saved data over a requested seed', () => {
    const data = { ...createEmptyData(), employees: [{
      id: 'EMP-01',
      name: 'Laura',
      email: 'laura@example.test',
      jobRole: 'Operador',
      active: true,
    }] }
    stubLocalStorage(JSON.stringify(data))
    vi.stubGlobal('window', { location: { search: '?seed=schedule' } })

    expect(loadData().data).toEqual(data)
  })

  it('reports an unknown seed instead of silently using another dataset', () => {
    stubLocalStorage(null)
    vi.stubGlobal('window', { location: { search: '?seed=unknown' } })

    expect(loadData().error).toContain('no existe')
  })

  it('continues to load legacy employees with the unused weeklyHours field', () => {
    const data = {
      ...createEmptyData(),
      employees: [{
        id: 'EMP-01',
        name: 'Laura',
        email: 'laura@example.test',
        jobRole: 'Operador',
        weeklyHours: 16,
        active: true,
      }],
    }
    stubLocalStorage(JSON.stringify(data))

    expect(loadData().error).toBeNull()
  })

  it('rejects malformed entries without replacing the stored value', () => {
    const invalid = JSON.stringify({
      ...createEmptyData(),
      employees: [{ id: 'EMP-01', name: 7 }],
    })
    const storage = stubLocalStorage(invalid)

    const result = loadData()

    expect(result.data).toEqual(createEmptyData())
    expect(result.error).toContain('formato esperado')
    expect(storage.setItem).not.toHaveBeenCalled()
  })

  it('rejects shifts with invalid timestamps', () => {
    const invalid = JSON.stringify({
      ...createEmptyData(),
      shifts: [{
        id: 'shift-1',
        employeeId: 'EMP-01',
        startsAt: 'not-a-date',
        endsAt: '2026-01-05T14:00:00.000Z',
        status: 'assigned',
      }],
    })
    stubLocalStorage(invalid)

    expect(loadData().error).toContain('formato esperado')
  })
})
