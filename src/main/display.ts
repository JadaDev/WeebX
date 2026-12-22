import { readFileSync } from 'node:fs'

export interface Area { x: number; y: number; width: number; height: number }

/** Shrink and move a window so all of it fits inside the visible work area. */
export function fitWindow(wanted: { width: number; height: number; x?: number; y?: number }, area: Area): Area {
  const width = Math.min(wanted.width, area.width)
  const height = Math.min(wanted.height, area.height)
  const place = (value: number | undefined, start: number, space: number, size: number) => value === undefined
    ? start + Math.round((space - size) / 2)
    : Math.min(Math.max(value, start), start + space - size)
  return { x: place(wanted.x, area.x, area.width, width), y: place(wanted.y, area.y, area.height, height), width, height }
}

export function isRemoteSession(env: NodeJS.ProcessEnv = process.env): boolean {
  return /^(?:rdp|ica)-/i.test(env.SESSIONNAME ?? '')
}

/** Read before Electron is ready, because the GPU can only be disabled that early. */
export function readCompatibilityRendering(file: string): boolean {
  try { return (JSON.parse(readFileSync(file, 'utf8')) as { settings?: { compatibilityRendering?: unknown } }).settings?.compatibilityRendering === true }
  catch { return false }
}

export function usesSoftwareRendering(disabled: boolean, status: { gpu_compositing?: string }): boolean {
  return disabled || /^disabled|software/i.test(status.gpu_compositing ?? '')
}
