import React, { useState } from 'react'
import { ArrowRight, Copy, Grid2X2, Layers3, Plus, Ruler, Trash2, Upload } from 'lucide-react'
import { templates } from '../data/templates.js'
import { displayUnit, inputToMetres, validateProject } from '../utils/core.js'
import { Brand, IconButton, Modal } from './ui.jsx'

export const types = {'living-room':'Living Room',bedroom:'Bedroom','dining-room':'Dining Room','home-office':'Home Office',studio:'Studio',custom:'Custom Room'}
export const grids = [.1,.25,.5,1]
export const measure = (value, unit) => Number(displayUnit(value,unit).toFixed(3))
export const area = room => Number((displayUnit(room.width,room.unit)*displayUnit(room.height,room.unit)).toFixed(2))

export function Welcome({ store, open, duplicate, remove, show, theme }) {
  const recent = [...store.projects].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))
  const last = recent.find(p => p.id === store.lastProjectId) || recent[0]
  return <main className="welcome">
    <header className="welcome-nav"><Brand/><div className="row"><button onClick={()=>show('import')}><Upload size={16}/> Import project</button>{theme}</div></header>
    <section className="hero">
      <div><p className="eyebrow">THE INTERIOR PLANNER</p><h1>Design Your<br/><em>Space</em></h1><p className="hero-copy">Plan rooms, arrange furniture, and bring your ideas to life.</p>
        <div className="row wrap"><button className="primary" onClick={()=>show('new')}><Plus size={18}/> Create New Design</button><button onClick={()=>show('templates')}>Browse Templates <ArrowRight size={16}/></button></div>
        {last && <button className="text-button" onClick={()=>open(last)}>Continue Last Design <ArrowRight size={16}/></button>}
      </div>
      <img className="hero-art" src={import.meta.env.BASE_URL+'room-preview.svg'} alt="Top-down living room plan with a sofa, rug, table, chairs and plants"/>
    </section>
    <section className="welcome-section"><div className="section-heading"><h2>Recent Projects</h2><span>Saved on this device</span></div>
      {recent.length ? <div className="project-grid">{recent.map(p=><article key={p.id} className="project-card"><span className="feature-icon"><Layers3 size={21}/></span><h3>{p.name}</h3><p>{types[p.roomType]} · {measure(p.room.width,p.room.unit)} × {measure(p.room.height,p.room.unit)} {p.room.unit}</p><p>Edited {new Date(p.updatedAt).toLocaleDateString()}</p><div className="row"><button onClick={()=>open(p)}>Open <ArrowRight size={15}/></button><IconButton icon={Copy} label={'Duplicate '+p.name} onClick={()=>duplicate(p)}/><IconButton icon={Trash2} label={'Delete '+p.name} onClick={()=>remove(p)}/></div></article>)}</div> : <div className="empty-projects"><Layers3 size={21}/><div><strong>No projects yet</strong><p>Create a design or start with a furnished template.</p></div><button onClick={()=>show('templates')}>Explore templates <ArrowRight size={15}/></button></div>}
    </section>
    <section className="features welcome-section">{[[Grid2X2,'Start with a template','Six room layouts you can make your own.'],[Ruler,'Plan to scale','Place furniture and check exact dimensions.'],[Layers3,'Keep your designs','Save locally and export PNG, PDF or JSON.']].map(([Icon,title,copy])=><article key={title}><Icon size={20}/><div><h3>{title}</h3><p>{copy}</p></div></article>)}</section>
  </main>
}

export function ProjectSetup({ close, create, preferredUnit }) {
  const [unit,setUnit]=useState(preferredUnit)
  const [dimensions,setDimensions]=useState([measure(5,unit),measure(4,unit)])
  const [error,setError]=useState('')
  function submit(event) {
    event.preventDefault()
    const data=Object.fromEntries(new FormData(event.currentTarget))
    const [width,height]=dimensions.map(value=>inputToMetres(value,unit))
    const result=validateProject({name:data.name,room:{width,height},objects:[]})
    if (!result.valid) return setError(result.errors.join(' '))
    create({...data,name:data.name.trim(),width,height,unit,gridSize:Number(data.gridSize)})
  }
  return <Modal title="Create a new design" close={close}><form onSubmit={submit} noValidate>
    <label>Project name<input autoFocus name="name" placeholder="e.g. My living room" maxLength={96} required/></label>
    <div className="fields"><label>Room type<select name="roomType">{Object.entries(types).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label>
      <label>Units<select value={unit} onChange={e=>{setDimensions(dimensions.map(v=>v===''?'':measure(inputToMetres(v,unit),e.target.value)));setUnit(e.target.value)}}><option value="m">Metres</option><option value="ft">Feet</option></select></label>
      {['Width','Height'].map((name,i)=><label key={name}>{name} ({unit})<input required type="number" step="any" value={dimensions[i]} onChange={e=>setDimensions(dimensions.map((v,j)=>j===i?e.target.value:v))}/></label>)}
      <label>Floor colour<input type="color" name="floorColor" defaultValue="#ede4d7"/></label><label>Wall colour<input type="color" name="wallColor" defaultValue="#f8fafc"/></label>
      <label>Grid size<select name="gridSize" defaultValue={.25}>{grids.map(v=><option key={v} value={v}>{measure(v,unit)} {unit}</option>)}</select></label>
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    <footer><button type="button" onClick={close}>Cancel</button><button className="primary" type="submit"><Plus size={16}/> Create design</button></footer>
  </form></Modal>
}

export function TemplateSelector({ close, create, unit }) {
  return <Modal title="Choose a room template" close={close}><div className="templates">{templates.map(t=><button key={t.id} onClick={()=>create({...t,...t.room,unit})}><span className="template-icon" aria-hidden="true">{t.icon}</span><strong>{t.name}</strong><small>{measure(t.room.width,unit)} × {measure(t.room.height,unit)} {unit} · {t.objects.length} items</small></button>)}</div></Modal>
}
