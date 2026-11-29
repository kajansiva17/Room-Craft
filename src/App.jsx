import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import Editor from './components/Editor.jsx'
import { ProjectSetup, TemplateSelector, Welcome } from './components/Projects.jsx'
import { ExportDialog, HelpDialog, ImportDialog } from './components/Dialogs.jsx'
import { IconButton, Modal } from './components/ui.jsx'
import { makeProject } from './data/templates.js'
import { catalogMap } from './data/catalog.js'
import { clamp, commitHistory, createHistory, loadStore, redoHistory, saveStore, snapRotation, uid, undoHistory } from './utils/core.js'
import { isStructural, place } from './utils/placement.js'
import { readProject } from './utils/projectFiles.js'

const defaults={theme:'light',unit:'m',gridVisible:true,snapEnabled:true}
const empty=()=>({version:1,projects:[],lastProjectId:null,settings:defaults})
function initialize() {
  const raw=loadStore()
  const projects=raw.projects.flatMap(p=>{
    const checked=readProject(p)
    return checked.valid && typeof p.id==='string' && typeof p.updatedAt==='string' ? [checked.project] : []
  })
  const {theme,unit,gridVisible,snapEnabled}=raw.settings||{}
  return {...raw,projects,settings:{theme:theme==='dark'?'dark':'light',unit:unit==='ft'?'ft':'m',gridVisible:gridVisible!==false,snapEnabled:snapEnabled!==false},
    warning:raw.warning||(projects.length<raw.projects.length?'Some saved projects could not be read.':'')}
}
const upsert=(data,project)=>({...data,lastProjectId:project.id,projects:[project,...data.projects.filter(p=>p.id!==project.id)]})
const timestamp=()=>new Date().toISOString()

export default function App() {
  const [store,setStore]=useState(initialize)
  const [history,setHistory]=useState(null), [selection,select]=useState(null), [modal,show]=useState(null)
  const [toast,notify]=useState(''), [status,setStatus]=useState('Saved'), [warning,setWarning]=useState(store.warning)
  const clipboard=useRef(null), pending=useRef(null), current=useRef(null)
  const project=history?.present
  const {settings}=store
  current.current={store,project}
  const close=()=>show(null)
  const save=useCallback((data,feedback=false)=>{
    const ok=saveStore(data)
    setStatus(ok?'Saved':'Save failed')
    setWarning(ok?'':'RoomCraft could not save to browser storage. Export a JSON backup to keep your changes.')
    if (feedback&&ok) notify('Project saved')
    return ok
  },[])
  function saveNow(feedback=false) {
    clearTimeout(pending.current)
    const {store,project}=current.current
    const data=project?upsert(store,project):store
    setStore(data)
    save(data,feedback)
  }
  useEffect(()=>{
    if(!project) return
    if(store.projects.find(p=>p.id===project.id)===project) return
    setStatus('Unsaved changes')
    pending.current=setTimeout(()=>{
      setStatus('Saving')
      const data=upsert(current.current.store,project)
      setStore(data)
      save(data)
    },550)
    return ()=>clearTimeout(pending.current)
  },[project,store.projects,save])
  useEffect(()=>{
    const flush=()=>{const {store,project}=current.current;if(project)saveStore(upsert(store,project))}
    const onHide=()=>{if(document.visibilityState==='hidden')flush()}
    window.addEventListener('pagehide',flush)
    document.addEventListener('visibilitychange',onHide)
    return ()=>{window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',onHide)}
  },[])
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>notify(''),2600)
    return ()=>clearTimeout(timer)
  },[toast])
  useEffect(()=>{document.documentElement.dataset.theme=settings.theme},[settings.theme])
  function changeSettings(patch) {
    const data={...(project?upsert(store,project):store),settings:{...settings,...patch}}
    setStore(data);save(data)
  }
  const theme=<IconButton icon={settings.theme==='light'?Moon:Sun} label={settings.theme==='light'?'Switch to dark theme':'Switch to light theme'} onClick={()=>changeSettings({theme:settings.theme==='light'?'dark':'light'})}/>
  function open(next) {
    clearTimeout(pending.current)
    const previous=project?upsert(store,project):store
    const data=upsert({...previous,settings:{...previous.settings,unit:next.room.unit}},next)
    setStore(data);setHistory(createHistory(next));select(null);close();save(data)
  }
  function duplicateProject(source) {
    const now=timestamp()
    const copy={...source,id:uid('project'),name:source.name.slice(0,89)+' copy',createdAt:now,updatedAt:now,
      objects:source.objects.map(o=>({...o,id:uid('obj')}))}
    const data={...store,projects:[copy,...store.projects]}
    setStore(data);save(data);notify('Project duplicated')
  }
  const create=options=>{open(makeProject(options));notify('Design created')}
  const selected=project?.objects.find(o=>o.id===selection)
  function edit(change) {
    setHistory(h=>{
      const next=change(h.present)
      return next===h.present?h:commitHistory(h,{...next,updatedAt:timestamp()})
    })
  }
  function addCopy(object) {
    if (!object||project.objects.length>=500) return
    const next=place({...object,id:uid('obj'),x:object.x+project.room.gridSize,y:object.y+project.room.gridSize,locked:false},project.room,settings.snapEnabled,[],true)
    edit(p=>({...p,objects:[...p.objects,next]}));select(next.id);notify(object.name+' copied')
  }
  const actions={
    save:()=>saveNow(true), undo:()=>setHistory(undoHistory), redo:()=>setHistory(redoHistory),
    rename:name=>edit(p=>({...p,name})),
    add(type,position) {
      const item=Object.hasOwn(catalogMap,type)&&catalogMap[type]
      if(!item||project.objects.length>=500)return
      const {width,height}=item
      const {room}=project
      const object=place({id:uid('obj'),type,name:item.name,width,height,color:item.color,rotation:0,opacity:1,locked:false,swing:'right',
        x:(position?.x??room.width/2)-width/2,y:(position?.y??room.height/2)-height/2},room,settings.snapEnabled)
      edit(p=>({...p,objects:[...p.objects,object]}));select(object.id);notify(item.name+' added')
    },
    update(id,patch) {
      edit(p=>{
        const object=p.objects.find(o=>o.id===id)
        if (!object) return p
        const next={...object,...patch}
        const transform=['width','height','x','y','rotation','wall'].some(k=>Object.hasOwn(patch,k))
        if(object.locked&&transform) return p
        if(Object.hasOwn(patch,'rotation'))next.rotation=snapRotation(next.rotation,settings.snapEnabled)
        if(object.proportions&&Object.hasOwn(patch,'width')!==Object.hasOwn(patch,'height')&&!isStructural(object)){
          if(Object.hasOwn(patch,'width'))next.height=object.height*next.width/object.width
          else next.width=object.width*next.height/object.height
        }
        const moved=Object.hasOwn(patch,'x')||Object.hasOwn(patch,'y')
        const resolved=transform?place(next,p.room,moved&&settings.snapEnabled,p.objects.filter(o=>o.id!==id&&!isStructural(o)),Object.hasOwn(patch,'wall')||!moved):next
        return JSON.stringify(resolved)===JSON.stringify(object)?p:{...p,objects:p.objects.map(o=>o.id===id?resolved:o)}
      })
    },
    room(patch) {
      if (patch.unit) changeSettings({unit:patch.unit})
      edit(p=>{
        const room={...p.room,...patch}
        room.width=clamp(room.width,2,20);room.height=clamp(room.height,2,20);room.wallThickness=clamp(room.wallThickness,.05,.5)
        const resize=room.width!==p.room.width||room.height!==p.room.height
        return {...p,room,objects:resize?p.objects.map(o=>place(o,room,false,[],true)):p.objects}
      })
    },
    copy(){if(selected){clipboard.current=selected;notify(selected.name+' copied to clipboard')}},
    paste(){addCopy(clipboard.current)},
    duplicate(object){addCopy(object||selected)},
    remove(){if(selected){edit(p=>({...p,objects:p.objects.filter(o=>o.id!==selected.id)}));select(null);notify(selected.name+' removed')}},
    layer(action){
      if(!selected)return
      edit(p=>{
        const from=p.objects.findIndex(o=>o.id===selected.id)
        const to=clamp({forward:from+1,backward:from-1,front:p.objects.length-1,back:0}[action],0,p.objects.length-1)
        if(from===to)return p
        const objects=[...p.objects];objects.splice(to,0,...objects.splice(from,1))
        return {...p,objects}
      })
    }
  }
  function importProject(source,replace) {
    if(replace){show({kind:'replace',source});return}
    open({...source,id:uid('project'),createdAt:timestamp(),updatedAt:timestamp()});notify('Project imported')
  }
  const confirm=typeof modal==='object'&&modal
  function confirmAction() {
    if(modal==='clear'){edit(p=>({...p,objects:[]}));select(null)}
    if(modal==='reset'){clearTimeout(pending.current);const data=empty();setStore(data);setHistory(null);select(null);clipboard.current=null;save(data)}
    if(confirm?.kind==='delete'){
      const id=confirm.project.id
      const data={...store,projects:store.projects.filter(p=>p.id!==id),lastProjectId:store.lastProjectId===id?null:store.lastProjectId}
      setStore(data);save(data);notify('Project deleted')
    }
    if(confirm?.kind==='replace'){open({...confirm.source,id:project.id,createdAt:project.createdAt,updatedAt:timestamp()});notify('Design replaced')}
    close()
  }
  return <>
    {project ? <Editor key={project.id} project={project} settings={settings} changeSettings={changeSettings} theme={theme} status={status} home={()=>{saveNow();setHistory(null);select(null)}} show={show} actions={actions} selection={selection} select={select} canUndo={history.past.length>0} canRedo={history.future.length>0} modal={modal}/>
      : <Welcome store={store} open={open} duplicate={duplicateProject} remove={p=>show({kind:'delete',project:p})} theme={theme} show={show}/>}
    {warning&&<div className="warning" role="alert">{warning} <button onClick={()=>setWarning('')}>Dismiss</button></div>}
    {toast&&<div className="toast" role="status">{toast}</div>}
    {modal==='new'&&<ProjectSetup close={close} create={create} preferredUnit={settings.unit}/>}
    {modal==='templates'&&<TemplateSelector close={close} create={create} unit={settings.unit}/>}
    {modal==='import'&&<ImportDialog close={close} active={!!project} accept={importProject}/>}
    {modal==='export'&&<ExportDialog project={project} close={close} notify={notify} gridVisible={settings.gridVisible}/>}
    {modal==='help'&&<HelpDialog close={close}/>}
    {(confirm||modal==='clear'||modal==='reset')&&<Modal key="confirm" title={modal==='clear'?'Clear the room?':modal==='reset'?'Reset local data?':confirm.kind==='delete'?'Delete project?':'Replace this design?'} close={close}>
      <p>{modal==='clear'?'This removes all objects from the room. You can undo this action.':modal==='reset'?'This deletes all projects and preferences saved in this browser. Export backups first.':confirm.kind==='delete'?'“'+confirm.project.name+'” will be removed from this browser.':'The imported file will replace “'+project.name+'”.'}</p>
      <footer><button onClick={close}>Cancel</button><button className="danger" onClick={confirmAction}>{modal==='clear'?'Clear room':modal==='reset'?'Reset data':confirm.kind==='delete'?'Delete project':'Replace design'}</button></footer>
    </Modal>}
  </>
}
