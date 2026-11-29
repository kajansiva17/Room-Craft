import React, { useState } from 'react'
import { Armchair, BedDouble, Box, Circle, Copy, DoorOpen, Flower2, Lamp, Layers3, Lock, Plus, RotateCcw, RotateCw, Search, Square, Trash2, Unlock, X } from 'lucide-react'
import { catalog, catalogMap, categories } from '../data/catalog.js'
import { inputToMetres } from '../utils/core.js'
import { isStructural } from '../utils/placement.js'
import { area, grids, measure } from './Projects.jsx'
import { IconButton } from './ui.jsx'

const icons = {sofa:Armchair,chair:Armchair,bed:BedDouble,door:DoorOpen,plant:Flower2,circle:Circle,storage:Box,table:Square,rug:Layers3,window:Square}
export function Library({ unit, add, close, visible }) {
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('All')
  const results=catalog.filter(item=>(category==='All'||item.category===category)&&item.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <aside className={'panel library '+(visible?'drawer-active':'')} aria-label="Furniture library">
    <header className="panel-heading"><div><p className="eyebrow">LIBRARY</p><h2>Furniture</h2></div><span className="drawer-close"><IconButton icon={X} label="Close library" onClick={close}/></span></header>
    <label className="search"><Search size={16}/><input aria-label="Search furniture" placeholder="Search furniture…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="categories" aria-label="Furniture category">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
    <div className="catalog">{results.length ? results.map(item=>{
      const Icon=item.type==='floor-lamp'?Lamp:icons[item.shape]||Box
      return <button className="furniture-row" key={item.type} draggable onDragStart={e=>{e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('application/roomcraft',item.type)}} onClick={()=>add(item.type)} aria-label={'Add '+item.name}>
        <span className="thumbnail" style={{'--swatch':item.color}}><Icon size={23}/></span><span><strong>{item.name}</strong><small>{measure(item.width,unit)} × {measure(item.height,unit)} {unit}</small></span><Plus size={15}/>
      </button>
    }) : <p className="muted">No items match your search.</p>}</div>
  </aside>
}

function NumberField({ label, value, onChange, disabled, min, max, step='any' }) {
  const [draft,setDraft]=useState(null)
  return <label>{label}<input type="number" value={draft??value} onChange={e=>setDraft(e.target.value)} onBlur={()=>{
    const number=Number(draft)
    if(draft!==null && draft.trim() && Number.isFinite(number) && (min===undefined||number>=min) && (max===undefined||number<=max)) onChange(number)
    setDraft(null)
  }} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur()}} disabled={disabled} min={min} max={max} step={step}/></label>
}

export function Inspector({ project, object, select, update, updateRoom, duplicate, remove, layer, close, visible }) {
  const { room, objects }=project
  const { unit }=room
  const number=(key,label,target,apply,disabled=false,min,max)=><NumberField key={key} label={label+' ('+unit+')'} value={measure(target[key],unit)} onChange={value=>apply({[key]:inputToMetres(value,unit)})} disabled={disabled} min={min} max={max}/>
  const set=patch=>update(object.id,patch)
  const structural=object&&isStructural(object)
  const door=object&&catalogMap[object.type].shape==='door'
  return <aside className={'panel inspector '+(visible?'drawer-active':'')} aria-label="Properties">
    <header className="panel-heading"><div><p className="eyebrow">INSPECTOR</p><h2>{object?object.name:'Room properties'}</h2></div><span className="drawer-close"><IconButton icon={X} label="Close properties" onClick={close}/></span></header>
    <div className="inspector-body" key={object?.id||'room'}>
      <label>Selected object<select aria-label="Selected object" value={object?.id||''} onChange={e=>select(e.target.value||null)}><option value="">Room</option>{objects.map((o,i)=><option value={o.id} key={o.id}>{i+1}. {o.name}</option>)}</select></label>
      {object ? <>
        <h3>Transform</h3><div className="fields">
          {number('x','Position X',object,set,object.locked)}{number('y','Position Y',object,set,object.locked)}
          {number('width','Width',object,set,object.locked,.01)}{!structural&&number('height','Height',object,set,object.locked,.01)}
          {!structural&&<NumberField label="Rotation (°)" value={Number(object.rotation.toFixed(2))} disabled={object.locked} onChange={rotation=>set({rotation})}/>}
        </div>
        {!structural&&<><label className="check"><input type="checkbox" checked={!!object.proportions} disabled={object.locked} onChange={e=>set({proportions:e.target.checked})}/> Lock proportions</label>
          <div className="row"><IconButton icon={RotateCcw} label="Rotate left 15 degrees" disabled={object.locked} onClick={()=>set({rotation:object.rotation-15})}/><IconButton icon={RotateCw} label="Rotate right 15 degrees" disabled={object.locked} onClick={()=>set({rotation:object.rotation+15})}/><button disabled={object.locked} onClick={()=>set({rotation:0})}>Reset angle</button></div></>}
        {structural&&<label>Wall<select aria-label="Wall" value={object.wall} disabled={object.locked} onChange={e=>set({wall:Number(e.target.value)})}>{['Top','Right','Bottom','Left'].map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>}
        {door&&<label>Swing<select aria-label="Swing" value={object.swing} onChange={e=>set({swing:e.target.value})}><option value="right">Right hinge</option><option value="left">Left hinge</option></select></label>}
        <h3>Appearance</h3><label>Colour<input type="color" value={object.color} onChange={e=>set({color:e.target.value})}/></label>
        <div className="row wrap swatches">{[...new Set(catalogMap[object.type].colors)].map(color=><button key={color} type="button" aria-label={'Set colour '+color} aria-pressed={color===object.color} style={{background:color}} onClick={()=>set({color})}/>)}</div>
        <NumberField label="Opacity (%)" value={Math.round(object.opacity*100)} min={10} max={100} onChange={value=>set({opacity:value/100})}/>
        <h3>Layer {objects.indexOf(object)+1} of {objects.length}</h3><div className="fields">{[['forward','Bring forward'],['backward','Send backward'],['front','Bring to front'],['back','Send to back']].map(([action,label])=><button key={action} onClick={()=>layer(action)}>{label}</button>)}</div>
        <h3>Actions</h3><div className="row wrap"><IconButton icon={object.locked?Unlock:Lock} label={object.locked?'Unlock object':'Lock object'} onClick={()=>set({locked:!object.locked})}/><IconButton icon={Copy} label="Duplicate object" onClick={()=>duplicate(object)}/><IconButton icon={Trash2} label="Delete object" onClick={remove}/></div>
      </> : <>
        <h3>Dimensions</h3><div className="fields">{number('width','Width',room,updateRoom,false,measure(2,unit),measure(20,unit))}{number('height','Height',room,updateRoom,false,measure(2,unit),measure(20,unit))}</div>
        <label>Units<select value={unit} onChange={e=>updateRoom({unit:e.target.value})}><option value="m">Metres</option><option value="ft">Feet</option></select></label>
        <h3>Surfaces</h3><div className="fields"><label>Floor colour<input type="color" value={room.floorColor} onChange={e=>updateRoom({floorColor:e.target.value})}/></label><label>Wall colour<input type="color" value={room.wallColor} onChange={e=>updateRoom({wallColor:e.target.value})}/></label></div>
        {number('wallThickness','Wall thickness',room,updateRoom,false,measure(.05,unit),measure(.5,unit))}
        <label>Grid size<select aria-label="Grid size" value={room.gridSize} onChange={e=>updateRoom({gridSize:Number(e.target.value)})}>{grids.map(v=><option key={v} value={v}>{measure(v,unit)} {unit}</option>)}</select></label>
        <h3>Room statistics</h3><dl className="stats"><dt>Area</dt><dd>{area(room)} {unit}²</dd><dt>Total objects</dt><dd>{objects.length}</dd><dt>Furniture</dt><dd>{objects.filter(o=>!isStructural(o)).length}</dd><dt>Doors</dt><dd>{objects.filter(o=>catalogMap[o.type].shape==='door').length}</dd><dt>Windows</dt><dd>{objects.filter(o=>catalogMap[o.type].shape==='window').length}</dd></dl>
      </>}
    </div>
  </aside>
}
