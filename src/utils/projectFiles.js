import { APP_VERSION, validateImport } from './core.js'
import { catalogMap } from '../data/catalog.js'
import { place } from './placement.js'

const colors = /^#[\da-f]{6}$/i
const types = ['custom','living-room','bedroom','dining-room','home-office','studio']
const between = (v,min,max) => Number.isFinite(v) && v>=min && v<=max

export function readProject(data) {
  if (data?.version !== APP_VERSION) return {valid:false,error:'Unsupported RoomCraft file version.'}
  const result=validateImport(data,Object.keys(catalogMap))
  if (!result.valid) return result
  const source=result.project
  const {room,objects}=source
  if (typeof source.name !== 'string' || source.name.length>96 || !types.includes(source.roomType)
    || !['m','ft'].includes(room.unit) || !colors.test(room.floorColor) || !colors.test(room.wallColor)
    || !between(room.wallThickness,.05,.5) || ![.1,.25,.5,1].includes(room.gridSize) || objects.length>500) {
    return {valid:false,error:'The file contains invalid room settings or too many objects.'}
  }
  const ids=new Set()
  if (objects.some(o=>{
    if (!o || typeof o.id!=='string' || !/^[\w-]{1,100}$/.test(o.id) || ids.has(o.id)) return true
    ids.add(o.id)
    return !between(o.x,-20,40)||!between(o.y,-20,40)||!between(o.width,.01,20)||!between(o.height,.01,20)
      || !between(o.rotation,-360,360)||!between(o.opacity,.1,1)||!colors.test(o.color)||typeof o.locked!=='boolean'
      || (o.wall!==undefined&&![0,1,2,3].includes(o.wall))
  })) return {valid:false,error:'An object has invalid dimensions, appearance, or identity.'}
  const cleanRoom = {
    width:room.width,height:room.height,unit:room.unit,floorColor:room.floorColor,
    wallColor:room.wallColor,wallThickness:room.wallThickness,gridSize:room.gridSize
  }
  const cleanObjects = objects.map(({id,type,x,y,width,height,rotation,color,opacity,locked,wall,swing,proportions}) =>
    place({id,type,name:catalogMap[type].name,x,y,width,height,rotation,color,opacity,locked,wall,
      swing:swing==='left'?'left':'right',proportions:proportions===true},cleanRoom,false,[],true))
  return {valid:true,project:{id:source.id,name:source.name.trim(),roomType:source.roomType,
    createdAt:source.createdAt,updatedAt:source.updatedAt,version:APP_VERSION,room:cleanRoom,objects:cleanObjects}}
}

export function download(url,name) {
  const link=document.createElement('a')
  link.href=url
  link.download=name
  document.body.append(link)
  link.click()
  link.remove()
}

export async function exportProject({ format, project, stage, high, inventory, summary }) {
  const name=project.name.trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase()||'roomcraft'
  if (format==='json') {
    const url=URL.createObjectURL(new Blob([JSON.stringify({version:APP_VERSION,project},null,2)],{type:'application/json'}))
    download(url,name+'.json')
    setTimeout(()=>URL.revokeObjectURL(url),2000)
    return
  }
  const png=stage.toDataURL({pixelRatio:high?2:1})
  if (format==='png') return download(png,name+'.png')
  const {jsPDF}=await import('jspdf')
  const pdf=new jsPDF()
  pdf.setFontSize(20)
  const title=pdf.splitTextToSize(project.name,176)
  pdf.text(title,17,22)
  let y=23+title.length*8
  pdf.setFontSize(10)
  pdf.text(summary,17,y)
  pdf.text('Exported '+new Date().toLocaleDateString(),17,y+6)
  y+=13
  const ratio=Math.min(176/stage.width(),160/stage.height())
  pdf.addImage(png,'PNG',17,y,stage.width()*ratio,stage.height()*ratio)
  if (inventory) {
    const counts=new Map()
    for (const object of project.objects) counts.set(object.name,(counts.get(object.name)||0)+1)
    y+=stage.height()*ratio+12
    if (y>269) { pdf.addPage(); y=20 }
    pdf.setFontSize(13)
    pdf.text('Furniture and fixtures',17,y)
    pdf.setFontSize(10)
    if (!counts.size) pdf.text('No objects',17,y+7)
    for (const [item,count] of counts) {
      y+=6
      if (y>278) { pdf.addPage(); y=20 }
      pdf.text(count+' x '+item,17,y)
    }
  }
  pdf.save(name+'.pdf')
}
