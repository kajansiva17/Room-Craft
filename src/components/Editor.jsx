import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CircleHelp, Download, Grid2X2, Hand, Magnet, Maximize, Minus, MoreHorizontal, MousePointer2, Plus, Redo2, Save, Sofa, SlidersHorizontal, Undo2, Upload } from 'lucide-react'
import Canvas from './Canvas.jsx'
import { Library, Inspector } from './Panels.jsx'
import { Brand, IconButton } from './ui.jsx'
import { area, measure } from './Projects.jsx'
import { clamp } from '../utils/core.js'

export default function Editor({ project, settings, changeSettings, theme, status, home, show, actions, selection, select, canUndo, canRedo, modal }) {
  const [zoom,setZoom]=useState(1), [pan,setPan]=useState({x:0,y:0}), [hand,setHand]=useState(false), [drawer,setDrawer]=useState('')
  const more=useRef(null)
  const selected=project.objects.find(o=>o.id===selection)
  const {room}=project
  const fit=()=>{setZoom(1);setPan({x:0,y:0})}
  const scale=delta=>setZoom(value=>clamp(value+delta,.25,3))
  useEffect(()=>{
    function shortcuts(event) {
      if (modal) return
      const key=event.key.toLowerCase()
      const mod=event.ctrlKey||event.metaKey
      if (mod&&key==='s') {event.preventDefault();actions.save();return}
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      const method=mod?({z:event.shiftKey?'redo':'undo',y:'redo',c:'copy',v:'paste',d:'duplicate'})[key]:null
      if (method) {event.preventDefault();actions[method]();return}
      if (mod) return
      if (key==='escape') {select(null);setDrawer('');if(more.current)more.current.open=false}
      if (key==='delete'||key==='backspace') {event.preventDefault();actions.remove()}
      if (key==='+'||key==='=') scale(.1)
      if (key==='-') scale(-.1)
      if (key==='0') fit()
      if (key==='['||key===']') {
        const list=project.objects, index=list.findIndex(o=>o.id===selection)
        if(list.length) select(list[index<0?(key===']'?0:list.length-1):(index+(key===']'?1:-1)+list.length)%list.length].id)
      }
      const directions={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
      if (selected&&!selected.locked&&directions[key]) {
        event.preventDefault()
        const [x,y]=directions[key], step=(settings.snapEnabled?room.gridSize:.05)*(event.shiftKey?4:1)
        actions.update(selected.id,{x:selected.x+x*step,y:selected.y+y*step})
      }
    }
    window.addEventListener('keydown',shortcuts)
    return ()=>window.removeEventListener('keydown',shortcuts)
  },[project,settings,actions,selection,select,selected,room,modal])
  const add=(type,position)=>{actions.add(type,position);setDrawer('')}
  return <main className="editor">
    <header className="editor-header"><div className="row editor-identity"><IconButton icon={ArrowLeft} label="Back to projects" onClick={home}/><span className="desktop-brand"><Brand/></span>
      <input aria-label="Project name" className="project-name" maxLength={96} key={project.name} defaultValue={project.name} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==project.name) actions.rename(name);else e.target.value=project.name}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
    </div><div className="row editor-actions">
      <IconButton icon={Undo2} label="Undo" disabled={!canUndo} onClick={actions.undo}/><IconButton icon={Redo2} label="Redo" disabled={!canRedo} onClick={actions.redo}/>
      <span className={'save-state '+(status==='Saved'?'saved':'')} role="status">{status==='Saved'&&<Check size={14}/>} {status}</span>
      <IconButton icon={Save} label="Save project" onClick={actions.save}/><span className="desktop-action"><IconButton icon={Upload} label="Import project" onClick={()=>show('import')}/></span>
      <button className="primary export-button" onClick={()=>show('export')} aria-label="Export design"><Download size={17}/><span>Export</span></button>
      <span className="desktop-action">{theme}</span>
      <details ref={more} className="options"><summary aria-label="More options" title="More options"><MoreHorizontal size={19}/></summary><div>
        {theme}<button onClick={()=>{more.current.open=false;show('new')}}>New design</button><button onClick={()=>{more.current.open=false;show('templates')}}>Browse templates</button><button onClick={()=>{more.current.open=false;show('import')}}>Import project</button>
        <button onClick={()=>{more.current.open=false;show('clear')}}>Clear room</button><button onClick={()=>{more.current.open=false;show('reset')}}>Reset local data</button>
      </div></details>
    </div></header>
    <div className="editor-body">
      {drawer&&<button className="drawer-backdrop" aria-label="Close side panel" onClick={()=>setDrawer('')}/>}
      <Library unit={room.unit} add={add} close={()=>setDrawer('')} visible={drawer==='library'}/>
      <Canvas project={project} selected={selection} select={select} add={add} update={actions.update} settings={settings} zoom={zoom} setZoom={setZoom} pan={pan} setPan={setPan} hand={hand}/>
      <div className="canvas-tools"><IconButton icon={MousePointer2} label="Select tool" aria-pressed={!hand} onClick={()=>setHand(false)}/><IconButton icon={Hand} label="Pan tool" aria-pressed={hand} onClick={()=>setHand(true)}/></div>
      <Inspector project={project} object={selected} select={select} update={actions.update} updateRoom={actions.room} duplicate={actions.duplicate} remove={actions.remove} layer={actions.layer} close={()=>setDrawer('')} visible={drawer==='inspector'}/>
    </div>
    <footer className="status-bar">
      <div className="row room-status"><span>{measure(room.width,room.unit)} × {measure(room.height,room.unit)} {room.unit}</span><span>{area(room)} {room.unit}²</span><span>{project.objects.length} objects</span></div>
      <div className="row mobile-actions"><IconButton icon={Sofa} label="Open furniture library" onClick={()=>setDrawer(drawer==='library'?'':'library')}/><IconButton icon={SlidersHorizontal} label="Open properties" onClick={()=>setDrawer(drawer==='inspector'?'':'inspector')}/></div>
      <span className="orientation">Landscape gives you more room.</span>
      <div className="row status-tools">
        <IconButton icon={Grid2X2} label="Toggle grid" aria-pressed={settings.gridVisible} onClick={()=>changeSettings({gridVisible:!settings.gridVisible})}/>
        <IconButton icon={Magnet} label="Toggle snapping" aria-pressed={settings.snapEnabled} onClick={()=>changeSettings({snapEnabled:!settings.snapEnabled})}/>
        <IconButton icon={Minus} label="Zoom out" disabled={zoom<=.25} onClick={()=>scale(-.1)}/><span className="zoom">{Math.round(zoom*100)}%</span><IconButton icon={Plus} label="Zoom in" disabled={zoom>=3} onClick={()=>scale(.1)}/><IconButton icon={Maximize} label="Fit to screen" onClick={fit}/><IconButton icon={CircleHelp} label="Keyboard shortcuts" onClick={()=>show('help')}/>
      </div>
    </footer>
  </main>
}
