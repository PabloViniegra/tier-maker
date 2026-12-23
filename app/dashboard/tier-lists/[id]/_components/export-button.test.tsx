import { describe, expect, it } from 'vitest'
import { exportOptions } from './export-button'

describe('exportOptions', () => {
  it('sizes the PNG to the board plus its padding', () => {
    const board = document.createElement('div')
    Object.defineProperty(board, 'offsetWidth', { value: 800 })
    Object.defineProperty(board, 'offsetHeight', { value: 500 })

    const { width, height, style } = exportOptions(board)

    expect(style.padding).toBe('20px')
    expect({ width, height }).toEqual({ width: 840, height: 540 })
  })
})
