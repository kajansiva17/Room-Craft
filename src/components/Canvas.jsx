import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arc, Circle, Group, Layer, Line, Rect, Stage, Text, Transformer } from 'react-konva'
import { catalogMap } from '../data/catalog.js'
import { alignmentGuides, clamp, displayUnit, fitPlan, screenToRoom, snapRotation } from '../utils/core.js'
import { isStructural, place } from '../utils/placement.js'

const SCALE = 100
const ink = '#594d41'
const dimension = (size, unit) => Number(displayUnit(size, unit).toFixed(2)) + ' ' + unit

function Furniture({ object, floor, wallThickness }) {
  const { width, height, color, type, swing } = object
  const w = width * SCALE, h = height * SCALE
  const shape = catalogMap[type].shape
  const parts = (count, fn) => Array.from({ length: count }, (_, i) => fn(i))
  if (shape === 'door' || shape === 'window') {
    const door = shape === 'door'
    const right = swing !== 'left'
    const split = right ? .55 : .45
    const leaves = type === 'double-door' ? [[0, false, w*split], [w, true, w*(1-split)]] : [[right ? 0 : w, !right, w]]
    return <>
      <Rect width={w} y={-wallThickness * SCALE / 2 - 1} height={wallThickness * SCALE + 2} fill={door ? floor : '#d8eef7'}/>
      {door ? leaves.map(([hinge, flip, length]) => <Group key={hinge} x={hinge} scaleX={flip ? -1 : 1}>
        <Arc angle={90} outerRadius={length} innerRadius={length} stroke={ink} opacity={.6} strokeWidth={1} dash={[4, 3]}/>
        <Line points={[0, 0, 0, length]} stroke={color} strokeWidth={4}/>
      </Group>) : <><Line points={[0, -3, w, -3]} stroke={color} strokeWidth={2}/><Line points={[0, 3, w, 3]} stroke={color} strokeWidth={2}/></>}
    </>
  }
  if (shape === 'circle' || shape === 'plant') return <>
    <Circle x={w/2} y={h/2} radius={Math.min(w,h)*.47} fill={shape === 'plant' ? '#ddd0b9' : color} stroke={ink} strokeWidth={1.5}/>
    {shape === 'plant' && parts(7, i => <Circle key={i} x={w/2 + Math.cos(i * .9)*w*.21} y={h/2 + Math.sin(i*.9)*h*.21} radius={Math.min(w,h)*.2} fill={color} stroke="#ffffff66" strokeWidth={1}/>)}
    {shape === 'circle' && <Circle x={w/2} y={h/2} radius={Math.min(w,h)*.35} stroke="#ffffff66" strokeWidth={1}/>}
  </>
  return <>
    <Rect width={w} height={h} fill={color} stroke={ink} strokeWidth={1.3} cornerRadius={shape === 'rug' ? 3 : Math.min(8, h*.15)} shadowColor="#463624" shadowBlur={7} shadowOpacity={.2} shadowOffsetY={2}/>
    {(shape === 'sofa' || shape === 'chair') && <>
      <Rect x={w*.08} y={h*.08} width={w*.84} height={h*.2} fill="#ffffff55" cornerRadius={4}/>
      {parts(type === 'sofa-3' ? 3 : type === 'sofa-2' ? 2 : 1, (i) => {
        const count = type === 'sofa-3' ? 3 : type === 'sofa-2' ? 2 : 1
        return <Rect key={i} x={w*(.12 + .76*i/count)} y={h*.32} width={w*.73/count} height={h*.57} cornerRadius={5} fill="#ffffff43" stroke="#46362455" strokeWidth={1}/>
      })}
    </>}
    {shape === 'bed' && <>
      <Rect x={w*.06} y={h*.05} width={w*.88} height={h*.9} fill="#fffaf2" cornerRadius={5}/>
      {parts(type === 'double-bed' ? 2 : 1, i => <Rect key={i} x={w*(.13 + i*.39)} y={h*.1} width={w*(type === 'double-bed' ? .34 : .74)} height={h*.18} fill="#e1dbd2" cornerRadius={5}/>)}
      <Rect x={w*.07} y={h*.33} width={w*.86} height={h*.61} fill={color} cornerRadius={4}/>
      <Line points={[w*.08,h*.42,w*.92,h*.42]} stroke="#ffffff78" strokeWidth={3}/>
    </>}
    {shape === 'storage' && parts(3, i => <Rect key={i} x={w*(.045+i*.31)} y={h*.15} width={w*.29} height={h*.7} fill="#ffffff28" stroke="#46362465" strokeWidth={1}/>)}
    {(shape === 'rug' || shape === 'table') && <Rect x={w*.07} y={h*.12} width={w*.86} height={h*.76} stroke="#ffffff7d" dash={shape === 'rug' ? [3, 4] : []} strokeWidth={1.5} cornerRadius={3}/>}
  </>
}

function Plan({ project, grid, labels, paintObject, dark }) {
  const { room, objects } = project
  const w = room.width*SCALE, h = room.height*SCALE, step = room.gridSize*SCALE
  const ruler = dark ? '#b3bdd1' : '#526078'
  return <>
    <Rect width={w} height={h} fill={room.floorColor}/>
    {grid && <>
      {Array.from({length: Math.ceil(w/step)-1}, (_,i) => <Line key={i} points={[(i+1)*step,0,(i+1)*step,h]} stroke="#6b56432c" strokeWidth={1}/>)}
      {Array.from({length: Math.ceil(h/step)-1}, (_,i) => <Line key={i} points={[0,(i+1)*step,w,(i+1)*step]} stroke="#6b56432c" strokeWidth={1}/>)}
    </>}
    <Rect width={w} height={h} stroke="#52495a" strokeWidth={room.wallThickness*SCALE+3} listening={false}/>
    <Rect width={w} height={h} stroke={room.wallColor} strokeWidth={room.wallThickness*SCALE} listening={false}/>
    {objects.map(paintObject)}
    {labels && <>
      <Line points={[0,-32,w,-32]} stroke={ruler} strokeWidth={1}/>
      <Line points={[-32,0,-32,h]} stroke={ruler} strokeWidth={1}/>
      {Array.from({length: Math.floor(room.width)+1}, (_,i) => <Line key={i} points={[i*SCALE,-37,i*SCALE,-28]} stroke={ruler}/>)}
      {Array.from({length: Math.floor(room.height)+1}, (_,i) => <Line key={i} points={[-37,i*SCALE,-28,i*SCALE]} stroke={ruler}/>)}
      <Text y={-56} width={w} align="center" text={dimension(room.width,room.unit)} fill={ruler} fontSize={16} fontFamily="system-ui"/>
      <Text x={-56} y={h} rotation={-90} width={h} align="center" text={dimension(room.height,room.unit)} fill={ruler} fontSize={16} fontFamily="system-ui"/>
    </>}
  </>
}

function ObjectShape({ object, room, ...events }) {
  const structural = isStructural(object)
  const ox = structural ? 0 : object.width*SCALE/2
  const oy = structural ? 0 : object.height*SCALE/2
  return <Group id={object.id} x={object.x*SCALE+ox} y={object.y*SCALE+oy} offsetX={ox} offsetY={oy} rotation={object.rotation} opacity={object.opacity} {...events}>
    <Rect y={structural ? -object.height*SCALE/2 : 0} width={object.width*SCALE} height={object.height*SCALE} fill="transparent"/>
    <Furniture object={object} floor={room.floorColor} wallThickness={room.wallThickness}/>
  </Group>
}

export function ExportPlan({ project, grid, labels, stageRef }) {
  return <div className="export-stage" aria-hidden="true"><Stage ref={stageRef} width={project.room.width*SCALE+144} height={project.room.height*SCALE+144}>
    <Layer><Rect width={project.room.width*SCALE+144} height={project.room.height*SCALE+144} fill="#ffffff"/><Group x={72} y={72}>
      <Plan project={project} grid={grid} labels={labels} paintObject={object => <ObjectShape key={object.id} object={object} room={project.room}/>}/>
    </Group></Layer>
  </Stage></div>
}

export default function Canvas({ project, selected, select, add, update, settings, zoom, setZoom, pan, setPan, hand }) {
  const host = useRef(null), stage = useRef(null), transformer = useRef(null), gesture = useRef(null), drag = useRef(null)
  const [size,setSize] = useState({width:1,height:1})
  const [guides,setGuides] = useState([])
  const { room, objects } = project
  const current = objects.find(o => o.id === selected)
  useLayoutEffect(() => {
    const resize = () => setSize({width:host.current.clientWidth,height:host.current.clientHeight})
    const observer = new ResizeObserver(resize)
    observer.observe(host.current)
    resize()
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const node = current && stage.current?.findOne('#'+current.id)
    transformer.current?.nodes(node && !hand ? [node] : [])
  }, [current, hand, size])
  const viewport = fitPlan(size,room,SCALE)
  const scale = viewport.scale*zoom
  const center = viewport.center(zoom)
  const origin = {x:center.x+pan.x,y:center.y+pan.y}
  const panTo = (point) => setPan({x:clamp(point.x,-size.width*.43,size.width*.43),y:clamp(point.y,-size.height*.43,size.height*.43)})
  const zoomAt = (value, point) => {
    const next = clamp(value,.25,3)
    const ratio = next/zoom
    const nextCenter = viewport.center(next)
    panTo({x:point.x-(point.x-origin.x)*ratio-nextCenter.x,y:point.y-(point.y-origin.y)*ratio-nextCenter.y})
    setZoom(next)
  }
  const furniture = object => {
    const structural = isStructural(object)
    const others = objects.filter(o => o.id !== object.id && !isStructural(o))
    const coords = node => ({x:(node.x()-node.offsetX())/SCALE,y:(node.y()-node.offsetY())/SCALE})
    const preview = node => place({...object,...coords(node)},room,settings.snapEnabled,others)
    return <ObjectShape key={object.id} object={object} room={room} draggable={!object.locked && !hand}
      onClick={e=>{if (!hand) { e.cancelBubble=true; select(object.id) }}}
      onTap={e=>{if (!hand) { e.cancelBubble=true; select(object.id) }}}
      onDragStart={()=>{drag.current=null;select(object.id)}}
      onDragMove={e=>{
        const next = preview(e.target)
        drag.current=next
        e.target.position({x:next.x*SCALE+e.target.offsetX(),y:next.y*SCALE+e.target.offsetY()})
        e.target.rotation(next.rotation)
        if (!structural && settings.snapEnabled) setGuides(alignmentGuides(next,others,.025,room))
      }}
      onDragEnd={e=>{setGuides([]); update(object.id,drag.current||preview(e.target));drag.current=null}}
      onTransformEnd={e=>{
        const node = e.target
        const width = object.width*node.scaleX(), height = object.height*node.scaleY()
        const next = place({...object,x:node.x()/SCALE-width/2,y:node.y()/SCALE-height/2,width,height,rotation:snapRotation(node.rotation(),settings.snapEnabled)},room)
        node.scale({x:1,y:1})
        node.position({x:(next.x+next.width/2)*SCALE,y:(next.y+next.height/2)*SCALE})
        node.rotation(next.rotation)
        update(object.id,next)
      }}/>
  }
  const touches = event => Array.from(event.evt.touches || [])
  const distance = points => Math.hypot(points[0].clientX-points[1].clientX,points[0].clientY-points[1].clientY)
  return <section ref={host} className={'canvas '+(hand?'panning':'')} aria-label="Room plan. Select furniture on the canvas or the inspector object list. Use the inspector to edit dimensions."
    onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'}}
    onDrop={e=>{e.preventDefault(); const bounds=host.current.getBoundingClientRect(); add(e.dataTransfer.getData('application/roomcraft'),screenToRoom({x:e.clientX-bounds.left,y:e.clientY-bounds.top},scale*SCALE,origin))}}>
    <Stage ref={stage} {...size} draggable={hand}
      onDragEnd={e=>{if(e.target===stage.current){panTo({x:pan.x+e.target.x(),y:pan.y+e.target.y()}); e.target.position({x:0,y:0})}}}
      onClick={()=>select(null)} onTap={()=>select(null)}
      onWheel={e=>{e.evt.preventDefault();zoomAt(zoom*(e.evt.deltaY<0?1.1:1/1.1),stage.current.getPointerPosition())}}
      onTouchMove={e=>{
        const points=touches(e)
        if(points.length!==2) return
        e.evt.preventDefault()
        e.target.stopDrag?.()
        const span=distance(points), bounds=host.current.getBoundingClientRect()
        if(gesture.current && span>0) zoomAt(zoom*span/gesture.current,{x:(points[0].clientX+points[1].clientX)/2-bounds.left,y:(points[0].clientY+points[1].clientY)/2-bounds.top})
        gesture.current=span
      }} onTouchEnd={()=>{gesture.current=null}}>
      <Layer><Group {...origin} scaleX={scale} scaleY={scale}>
        <Plan project={project} grid={settings.gridVisible} labels dark={settings.theme==='dark'} paintObject={furniture}/>
        {!objects.length && <Text x={0} y={room.height*SCALE/2-10} width={room.width*SCALE} align="center" fill="#514758" fontSize={18} text="Add furniture to begin" listening={false}/>}
        {guides.map(({axis,value},i)=><Line key={i} points={axis==='x'?[value*SCALE,0,value*SCALE,room.height*SCALE]:[0,value*SCALE,room.width*SCALE,value*SCALE]} stroke="#5944ff" strokeWidth={2} dash={[6,4]} listening={false}/>)}
        <Transformer ref={transformer} rotateEnabled={!!current && !current.locked && !isStructural(current)} resizeEnabled={!!current && !current.locked && !isStructural(current)} borderStroke="#5944ff" anchorStroke="#5944ff" anchorFill="#fff" flipEnabled={false} keepRatio={!!current?.proportions} ignoreStroke boundBoxFunc={(old,next)=> {
          if (!current) return old
          const item=catalogMap[current.type]
          return next.width<item.minWidth*SCALE*scale || next.height<item.minHeight*SCALE*scale ? old : next
        }}/>
      </Group></Layer>
    </Stage>
    <div className="canvas-caption">FLOOR PLAN <span>·</span> TOP VIEW</div>
  </section>
}
