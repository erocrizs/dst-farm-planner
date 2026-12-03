import { describe, expect, it } from 'vitest'
import PlotData from '@/library/PlotData'

describe('PlotData', () => {
  it('gives the giant crop yield when the plant has no stress', () => {
    const plot = new PlotData(0, 0)
    plot.plant('carrot')
    plot.family = 3

    const nutrients = { growthFormula: 0, compost: 0, manure: 0 }

    expect(plot.getOptimalYield(nutrients, 'autumn')).toEqual({ crop: 2.75, seed: 2.25 })
  })
})
