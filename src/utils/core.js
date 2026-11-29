export const APP_VERSION = 1
export const STORAGE_KEY = 'roomcraft:data:v1'
export const FT_PER_M = 3.28084

export const uid = (prefix = 'id') => prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))
export const metresToFeet = value => value * FT_PER_M
export const feetToMetres = value => value / FT_PER_M
export const displayUnit = (value, unit) => unit === 'ft' ? metresToFeet(value) : value
export const inputToMetres = (value, unit) => unit === 'ft' ? feetToMetres(value) : Number(value)
export const snap = (value, grid) => Math.round(value / grid) * grid
export const snapRotation = (value, enabled = true) => enabled ? Math.round(value / 15) * 15 : value
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
export const constrainObject = (object, room) => ({
  ...object,
  x: clamp(object.x, 0, Math.max(0, room.width - object.width)),
  y: clamp(object.y, 0, Math.max(0, room.height - object.height))
})
export const roomToScreen = (point, scale, origin = { x: 0, y: 0 }) => ({ x: origin.x + point.x * scale, y: origin.y + point.y * scale })
export const screenToRoom = (point, scale, origin = { x: 0, y: 0 }) => ({ x: (point.x - origin.x) / scale, y: (point.y - origin.y) / scale })
export function fitPlan(viewport, room, pixelsPerMetre) {
  const width = room.width * pixelsPerMetre
  const height = room.height * pixelsPerMetre
  const wallMargin = room.wallThickness * pixelsPerMetre / 2 + 2
  const left = Math.max(59, wallMargin)
  const top = Math.max(60, wallMargin)
  const sidePadding = viewport.width < 560 ? 26 : 46
  const scale = Math.max(.025, Math.min(1.45,
    (viewport.width - sidePadding) / (width + left + wallMargin),
    (viewport.height - 70) / (height + top + wallMargin)))
  return {
    scale,
    center(zoom) {
      const factor = scale * zoom
      return {
        x: (viewport.width - (width + wallMargin - left) * factor) / 2,
        y: (viewport.height - (height + wallMargin - top) * factor) / 2
      }
    }
  }
}
export function alignmentGuides(object, objects, threshold = .08, room) {
  return ['x','y'].flatMap(axis => {
    const size = axis === 'x' ? 'width' : 'height'
    const anchors = value => [value[axis],value[axis]+value[size]/2,value[axis]+value[size]]
    const positions = anchors(object)
    const targets = new Set(objects.filter(other=>other.id!==object.id).flatMap(anchors))
    if (room) targets.add(room[size]/2)
    return [...targets].filter(value=>positions.some(position=>Math.abs(position-value)<=threshold)).map(value=>({axis,value}))
  })
}
export const createHistory = (initial, limit = 50) => ({ past: [], present: initial, future: [], limit })
export const commitHistory = (h, next) => ({ ...h, past: [...h.past, h.present].slice(-h.limit), present: next, future: [] })
export const undoHistory = h => h.past.length ? ({ ...h, past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] }) : h
export const redoHistory = h => h.future.length ? ({ ...h, past: [...h.past, h.present].slice(-h.limit), present: h.future[0], future: h.future.slice(1) }) : h

export function validateProject(project) {
  const errors = []
  if (!project || typeof project !== 'object') return { valid: false, errors: ['Project data is missing.'] }
  if (typeof project.name !== 'string' || !project.name.trim()) errors.push('Project name is required.')
  if (!project.room || !Number.isFinite(project.room.width) || project.room.width < 2 || project.room.width > 20) errors.push('Room width must be between 2 and 20 metres.')
  if (!project.room || !Number.isFinite(project.room.height) || project.room.height < 2 || project.room.height > 20) errors.push('Room height must be between 2 and 20 metres.')
  if (!Array.isArray(project.objects)) errors.push('Objects must be an array.')
  return { valid: !errors.length, errors }
}

export function validateImport(data, validTypes) {
  const payload = data?.project || data
  if (data?.version && data.version > APP_VERSION) return { valid: false, error: 'This file was created by a newer RoomCraft version.' }
  const result = validateProject(payload)
  if (!result.valid) return { valid: false, error: result.errors.join(' ') }
  if (payload.objects.some(o => !o || !validTypes.includes(o.type))) return { valid: false, error: 'The file contains an unknown object type.' }
  return { valid: true, project: payload }
}

export function loadStore(storage) {
  try {
    storage ??= globalThis.localStorage
    const parsed = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null')
    return parsed?.version === APP_VERSION && Array.isArray(parsed.projects) ? parsed : { version: APP_VERSION, projects: [], lastProjectId: null, settings: {} }
  } catch { return { version: APP_VERSION, projects: [], lastProjectId: null, settings: {}, warning: 'Saved data could not be read.' } }
}
export function saveStore(data, storage) {
  try { (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify({ ...data, version: APP_VERSION })); return true } catch { return false }
}
