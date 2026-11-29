import { describe, expect, it } from 'vitest'
import { catalog, catalogMap } from '../src/data/catalog.js'
import { makeProject, templates } from '../src/data/templates.js'
import { alignmentGuides, commitHistory, constrainObject, createHistory, feetToMetres, fitPlan, loadStore, metresToFeet, redoHistory, roomToScreen, saveStore, screenToRoom, snap, snapRotation, STORAGE_KEY, uid, undoHistory, validateProject } from '../src/utils/core.js'
import { place } from '../src/utils/placement.js'
import { readProject } from '../src/utils/projectFiles.js'

const project = () => makeProject({name:'Test room'})
const item = type => ({...catalogMap[type],id:uid('obj'),x:1,y:1,rotation:0,opacity:1,locked:false,swing:'right'})
describe('Geometry',()=>{
  it('converts between screen and room with scaled panning',()=>{
    const point={x:3.25,y:2}, origin={x:80,y:-40}
    const screen=roomToScreen(point,120,origin)
    expect(screen).toEqual({x:470,y:200})
    expect(screenToRoom(screen,120,origin)).toEqual(point)
  })
  it('round trips feet and metres',()=>expect(feetToMetres(metresToFeet(6))).toBeCloseTo(6))
  it('fits the plan and measurement labels inside both desktop and mobile viewports',()=>{
    const room=makeProject({name:'Room',width:6,height:4.5}).room
    for(const viewport of [{width:934,height:803},{width:390,height:670}]){
      const fit=fitPlan(viewport,room,100), origin=fit.center(1)
      expect(origin.x-59*fit.scale).toBeGreaterThan(0)
      expect(origin.y-60*fit.scale).toBeGreaterThan(0)
      expect(origin.x+610*fit.scale).toBeLessThan(viewport.width)
      expect(origin.y+460*fit.scale).toBeLessThan(viewport.height)
    }
  })
  it('snaps grid and rotation without altering unsnapped rotation',()=>{
    expect(snap(1.39,.25)).toBe(1.5)
    expect(snapRotation(22)).toBe(15)
    expect(snapRotation(22,false)).toBe(22)
  })
  it('constrains furniture at the room edges',()=>{
    const room=project().room
    expect(constrainObject({x:-9,y:20,width:2,height:2},room)).toMatchObject({x:0,y:2})
    const sofa=place({...item('sofa-3'),x:-2,y:-3,rotation:90},room)
    expect(sofa.x+sofa.width/2-sofa.height/2).toBeCloseTo(0)
    expect(sofa.y+sofa.height/2-sofa.width/2).toBeCloseTo(0)
  })
  it('aligns near centres and edges',()=>{
    const a={...item('armchair'),x:1.05,y:1.05}, b=item('armchair')
    expect(alignmentGuides(a,[a,b])).toContainEqual({axis:'x',value:1})
    expect(place(a,project().room,true,[b])).toMatchObject({x:1,y:1})
  })
  it('anchors doors and windows to the nearest wall and maintains the opening within it',()=>{
    const room=project().room
    expect(place({...item('door'),x:4.9,y:2},room)).toMatchObject({x:5,wall:1,rotation:90})
    expect(place({...item('wide-window'),x:4.9,y:0},room)).toMatchObject({x:3,y:0,wall:0})
    expect(place({...item('window'),wall:3},room,false,[],true)).toMatchObject({x:0,wall:3,rotation:270})
  })
})
describe('History',()=>{
  it('undoes, redoes, and clears redo after an edit',()=>{
    let h=commitHistory(createHistory('room'),'sofa')
    expect(h.present).toBe('sofa')
    h=undoHistory(h)
    expect(h.present).toBe('room')
    expect(redoHistory(h).present).toBe('sofa')
    expect(commitHistory(h,'bed').future).toEqual([])
  })
  it('retains at most the requested number of prior versions',()=>{
    let h=createHistory(0,3)
    for(let n=1;n<10;n++)h=commitHistory(h,n)
    expect(h.past).toEqual([6,7,8])
  })
})
describe('Projects',()=>{
  it('validates required project names and both room bounds',()=>{
    expect(validateProject(project()).valid).toBe(true)
    expect(validateProject({...project(),name:' ',room:{width:0,height:21}}).errors).toHaveLength(3)
  })
  it('recovers from unavailable and corrupted storage',()=>{
    expect(loadStore({getItem:()=>'{invalid'})).toMatchObject({projects:[],warning:expect.any(String)})
    expect(loadStore({getItem:()=>JSON.stringify({version:0})}).projects).toEqual([])
    expect(saveStore({}, {setItem(){throw new Error('quota')}})).toBe(false)
  })
  it('round trips versioned projects',()=>{
    const p=project()
    expect(saveStore({projects:[p],lastProjectId:p.id,settings:{theme:'dark'}})).toBe(true)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).version).toBe(1)
    expect(loadStore().projects).toEqual([p])
    expect(readProject({version:1,project:p}).valid).toBe(true)
  })
  it('rejects future versions, null objects, unknown types and malformed coordinates',()=>{
    const p=project()
    expect(readProject({version:2,project:p}).valid).toBe(false)
    for(const object of [null,{type:'unknown'},{...item('door'),width:'wide'}]) {
      expect(readProject({version:1,project:{...p,objects:[object]}}).valid).toBe(false)
    }
  })
  it('generates distinct project and object IDs and supports every template',()=>{
    expect(new Set(Array.from({length:500},()=>uid())).size).toBe(500)
    expect(catalog.length).toBeGreaterThanOrEqual(25)
    expect(templates).toHaveLength(6)
    for(const t of templates) {
      const first=makeProject({...t,...t.room}), second=makeProject({...t,...t.room})
      expect(readProject(first).valid).toBe(true)
      expect(first.id).not.toBe(second.id)
      if(first.objects.length) expect(first.objects[0].id).not.toBe(second.objects[0].id)
    }
  })
})
