import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ProjectSetup, TemplateSelector } from '../src/components/Projects.jsx'
import { Library } from '../src/components/Panels.jsx'

it('rejects an invalid room before submitting a valid custom project',()=>{
  const create=vi.fn()
  render(<ProjectSetup close={vi.fn()} create={create} preferredUnit="m"/>)
  fireEvent.change(screen.getByLabelText('Width (m)'),{target:{value:'-1'}})
  fireEvent.click(screen.getByRole('button',{name:'Create design'}))
  expect(screen.getByRole('alert')).toHaveTextContent('Project name is required')
  expect(create).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Project name'),{target:{value:'Reading room'}})
  fireEvent.change(screen.getByLabelText('Width (m)'),{target:{value:'4.5'}})
  fireEvent.click(screen.getByRole('button',{name:'Create design'}))
  expect(create).toHaveBeenCalledOnce()
  expect(create).toHaveBeenCalledWith(expect.objectContaining({name:'Reading room',width:4.5,gridSize:.25}))
})

it('creates a furnished template in the preferred unit',()=>{
  const create=vi.fn()
  render(<TemplateSelector close={vi.fn()} create={create} unit="ft"/>)
  fireEvent.click(screen.getByRole('button',{name:/Compact Bedroom/}))
  expect(create).toHaveBeenCalledWith(expect.objectContaining({width:4,unit:'ft',objects:expect.arrayContaining([expect.objectContaining({type:'double-bed'})])}))
})

it('searches the library, adds by click and supplies the type on drag',()=>{
  const add=vi.fn(), setData=vi.fn()
  render(<Library unit="m" add={add}/>)
  fireEvent.change(screen.getByRole('textbox',{name:'Search furniture'}),{target:{value:'wide window'}})
  const window=screen.getByRole('button',{name:'Add Wide window'})
  fireEvent.click(window)
  fireEvent.dragStart(window,{dataTransfer:{setData}})
  expect(add).toHaveBeenCalledWith('wide-window')
  expect(setData).toHaveBeenCalledWith('application/roomcraft','wide-window')
  fireEvent.change(screen.getByRole('textbox',{name:'Search furniture'}),{target:{value:'no item'}})
  expect(screen.getByText('No items match your search.')).toBeVisible()
})
