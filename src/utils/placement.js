import { clamp, snap } from './core.js'
import { catalogMap } from '../data/catalog.js'

export const isStructural = object => ['door', 'window'].includes(catalogMap[object.type]?.shape)

export function place(object, room, snapping = false, near = [], keepWall = false) {
  let { x, y, width, height, rotation } = object
  const item = catalogMap[object.type]
  if (isStructural(object)) {
    const distances = [Math.abs(y), Math.abs(x - room.width), Math.abs(y - room.height), Math.abs(x)]
    const wall = keepWall && Number.isInteger(object.wall) ? object.wall : distances.indexOf(Math.min(...distances))
    const horizontal = wall % 2 === 0
    width = clamp(width, item.minWidth, horizontal ? room.width : room.height)
    const offset = (value, length, backwards) => {
      const bounded = clamp(snapping ? snap(value, room.gridSize) : value, 0, length)
      return clamp(bounded, backwards ? width : 0, backwards ? length : length - width)
    }
    if (horizontal) {
      x = offset(x, room.width, wall === 2)
      y = wall === 0 ? 0 : room.height
    } else {
      x = wall === 1 ? room.width : 0
      y = offset(y, room.height, wall === 3)
    }
    return { ...object, x, y, width, height, rotation: wall * 90, wall }
  }
  width = clamp(width, item.minWidth, room.width)
  height = clamp(height, item.minHeight, room.height)
  const radians = rotation * Math.PI / 180
  const cosine = Math.abs(Math.cos(radians)), sine = Math.abs(Math.sin(radians))
  const ratio = Math.min(1, room.width / (width * cosine + height * sine), room.height / (width * sine + height * cosine))
  width *= ratio
  height *= ratio
  const padX = (width * cosine + height * sine - width) / 2
  const padY = (width * sine + height * cosine - height) / 2
  const align = (value, size, min, max, axis) => {
    if (!snapping) return clamp(value, min, max)
    const original = value
    let best = .09
    let target = snap(value, room.gridSize)
    const sizeKey = axis === 'x' ? 'width' : 'height'
    const candidates = [min, max, (min + max) / 2]
    for (const other of near) {
      for (const anchor of [0, .5, 1]) {
        for (const edge of [0, .5, 1]) candidates.push(other[axis] + other[sizeKey] * edge - size * anchor)
      }
    }
    for (const candidate of candidates) {
      const distance = Math.abs(candidate - original)
      if (distance < best) { best = distance; target = candidate }
    }
    return clamp(target, min, max)
  }
  x = align(x, width, padX, room.width - width - padX, 'x')
  y = align(y, height, padY, room.height - height - padY, 'y')
  return { ...object, width, height, x, y, rotation: ((rotation % 360) + 360) % 360 }
}
