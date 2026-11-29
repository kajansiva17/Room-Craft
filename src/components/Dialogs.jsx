import React, { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Modal } from './ui.jsx'
import { ExportPlan } from './Canvas.jsx'
import { area, measure, types } from './Projects.jsx'
import { exportProject, readProject } from '../utils/projectFiles.js'

export function ExportDialog({ project, close, notify, gridVisible }) {
  const [format,setFormat]=useState('png'),[grid,setGrid]=useState(gridVisible),[labels,setLabels]=useState(true)
  const [high,setHigh]=useState(false),[inventory,setInventory]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const stage=useRef(null)
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const {room}=project
      await exportProject({format,project,stage:stage.current,high,inventory,summary:types[project.roomType]+' | '+measure(room.width,room.unit)+' x '+measure(room.height,room.unit)+' '+room.unit+' | '+area(room)+' '+room.unit+'²'})
      notify(format.toUpperCase()+' exported')
      close()
    } catch { setError('The download could not be created. Try again at standard resolution.'); setBusy(false) }
  }
  return <Modal title="Export design" close={close}><form onSubmit={submit}>
    <label>File format<select aria-label="File format" value={format} onChange={e=>setFormat(e.target.value)}><option value="png">PNG image</option><option value="pdf">PDF plan</option><option value="json">JSON project backup</option></select></label>
    {format!=='json'&& <>
      <label className="check"><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Include grid</label>
      <label className="check"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/> Include measurements</label>
      <label className="check"><input type="checkbox" checked={high} onChange={e=>setHigh(e.target.checked)}/> High resolution</label>
      {format==='pdf'&&<label className="check"><input type="checkbox" checked={inventory} onChange={e=>setInventory(e.target.checked)}/> Include furniture list</label>}
      <ExportPlan project={project} grid={grid} labels={labels} stageRef={stage}/>
    </>}
    {error&&<p className="error" role="alert">{error}</p>}
    <footer><button type="button" onClick={close}>Cancel</button><button type="submit" className="primary" disabled={busy}><Download size={16}/>{busy?'Exporting…':'Download '+format.toUpperCase()}</button></footer>
  </form></Modal>
}

export function ImportDialog({ close, active, accept }) {
  const [file,setFile]=useState(null), [replace,setReplace]=useState(false), [error,setError]=useState(''), [busy,setBusy]=useState(false)
  async function submit(event) {
    event.preventDefault()
    if (!file || file.size>2_000_000) return setError('Choose a RoomCraft JSON file under 2 MB.')
    setBusy(true);setError('')
    try {
      const result=readProject(JSON.parse(await file.text()))
      if (!result.valid) { setError(result.error); return }
      accept(result.project,replace)
    } catch { setError('This file could not be read as RoomCraft JSON.') }
    finally { setBusy(false) }
  }
  return <Modal title="Import a project" close={close}><form onSubmit={submit}>
    <label>RoomCraft JSON file<input type="file" accept=".json,application/json" onChange={e=>setFile(e.target.files[0])}/></label>
    {active&&<label>Import mode<select aria-label="Import mode" value={replace?'replace':'new'} onChange={e=>setReplace(e.target.value==='replace')}><option value="new">Create a new project</option><option value="replace">Replace the current design</option></select></label>}
    {error&&<p className="error" role="alert">{error}</p>}
    <footer><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={!file||busy}>{busy?'Checking file…':'Import project'}</button></footer>
  </form></Modal>
}

const shortcuts=[['Save','Ctrl/⌘ + S'],['Undo','Ctrl/⌘ + Z'],['Redo','Ctrl/⌘ + Shift + Z or Ctrl/⌘ + Y'],['Copy / paste','Ctrl/⌘ + C / V'],['Duplicate','Ctrl/⌘ + D'],['Delete object','Delete / Backspace'],['Deselect / close','Esc'],['Cycle selection','[ or ]'],['Move object','Arrow keys'],['Move farther','Shift + arrow keys'],['Zoom in / out','+ / −'],['Fit to screen','0']]
export function HelpDialog({ close }) {
  return <Modal title="Keyboard shortcuts" close={close}><dl className="shortcuts">{shortcuts.map(([name,key])=><React.Fragment key={name}><dt>{name}</dt><dd><kbd>{key}</kbd></dd></React.Fragment>)}</dl></Modal>
}
