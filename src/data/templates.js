import { catalogMap } from './catalog.js'
import { uid } from '../utils/core.js'

const obj = (type, x, y, rotation = 0) => ({ id: uid('obj'), type, name: catalogMap[type].name, x, y, width: catalogMap[type].width, height: catalogMap[type].height, rotation, color: catalogMap[type].color, opacity: 1, locked: false, swing: 'right' })
export const templates = [
  { id:'empty', name:'Empty Room', icon:'◇', roomType:'custom', room:{ width:5, height:4 }, objects:[] },
  { id:'living', name:'Modern Living Room', icon:'▣', roomType:'living-room', room:{ width:6, height:4.5, floorColor:'#eadbc6', wallColor:'#f9f5ee' }, objects:[obj('living-rug',1.65,1.6),obj('sofa-3',1.8,.4),obj('armchair',.5,2),obj('coffee-table',2.3,2),obj('tv-unit',2.2,3.85),obj('large-plant',5,.5)] },
  { id:'bedroom', name:'Compact Bedroom', icon:'▤', roomType:'bedroom', room:{ width:4, height:3.5, floorColor:'#e9ddd8', wallColor:'#faf6f3' }, objects:[obj('double-bed',1.2,.35),obj('bedside',.55,.45),obj('wardrobe',.3,2.7)] },
  { id:'office', name:'Home Office', icon:'▥', roomType:'home-office', room:{ width:4.5, height:3.5, floorColor:'#dbdfde', wallColor:'#eef2f1' }, objects:[obj('office-desk',1.4,.3),obj('office-chair',1.8,1.2),obj('bookshelf',.4,2.8)] },
  { id:'dining', name:'Dining Room', icon:'◉', roomType:'dining-room', room:{ width:5, height:4, floorColor:'#e5d2bd', wallColor:'#fff5e8' }, objects:[obj('dining-table',1.6,1.45),obj('dining-chair',1,1.6),obj('dining-chair',3.6,1.6),obj('cabinet',1.8,3.3)] },
  { id:'studio', name:'Studio Apartment', icon:'▦', roomType:'studio', room:{ width:7, height:5, floorColor:'#f0e7d7', wallColor:'#faf8ef' }, objects:[obj('double-bed',.5,.5),obj('sofa-2',3.2,.6),obj('coffee-table',3.5,1.8),obj('dining-table',4.8,3.4),obj('wardrobe',.5,4)] }
]
export const roomDefaults = { unit:'m', floorColor:'#ede4d7', wallColor:'#f8fafc', wallThickness:.15, gridSize:.25 }
export function makeProject({ name, roomType='custom', width=5, height=4, unit='m', floorColor='#ede4d7', wallColor='#f8fafc', gridSize=.25, objects=[] }) {
  const now = new Date().toISOString()
  return { id:uid('project'), name, roomType, createdAt:now, updatedAt:now, version:1, room:{...roomDefaults,width,height,unit,floorColor,wallColor,gridSize}, objects:objects.map(o=>({...o,id:uid('obj')})) }
}
