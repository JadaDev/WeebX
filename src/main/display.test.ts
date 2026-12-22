import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fitWindow, isRemoteSession, readCompatibilityRendering, usesSoftwareRendering } from './display'

describe('window placement and rendering', () => {
  it('fits and centers the window inside a small remote desktop', () => {
    expect(fitWindow({ width: 1360, height: 860 }, { x: 0, y: 0, width: 1024, height: 728 })).toEqual({ x: 0, y: 0, width: 1024, height: 728 })
    expect(fitWindow({ width: 1360, height: 860 }, { x: 0, y: 0, width: 1920, height: 1040 })).toEqual({ x: 280, y: 90, width: 1360, height: 860 })
  })

  it('brings an off-screen window back after the resolution changes', () => {
    expect(fitWindow({ x: 1500, y: 900, width: 900, height: 600 }, { x: 0, y: 0, width: 1280, height: 760 })).toEqual({ x: 380, y: 160, width: 900, height: 600 })
  })

  it('recognizes remote sessions and software compositing', () => {
    expect(isRemoteSession({ SESSIONNAME: 'RDP-Tcp#12' })).toBe(true)
    expect(isRemoteSession({ SESSIONNAME: 'Console' })).toBe(false)
    expect(isRemoteSession({})).toBe(false)
    expect(usesSoftwareRendering(false, { gpu_compositing: 'enabled' })).toBe(false)
    expect(usesSoftwareRendering(false, { gpu_compositing: 'disabled_software' })).toBe(true)
  })

  it('reads the compatibility setting and tolerates a missing or damaged file', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'weebx-display-')), 'weebx.json')
    expect(readCompatibilityRendering(file)).toBe(false)
    writeFileSync(file, '{')
    expect(readCompatibilityRendering(file)).toBe(false)
    writeFileSync(file, JSON.stringify({ settings: { compatibilityRendering: true } }))
    expect(readCompatibilityRendering(file)).toBe(true)
  })
})
