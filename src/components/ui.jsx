import React, { useLayoutEffect, useRef } from 'react'
import { Box, X } from 'lucide-react'

export function Brand() {
  return <span className="brand"><span><Box size={21}/></span>RoomCraft</span>
}
export function IconButton({ icon: Icon, label, ...props }) {
  return <button type="button" className="icon-button" aria-label={label} title={label} {...props}><Icon size={17}/></button>
}
export function Modal({ title, close, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); close() }}>
    <header><h2 id="dialog-title">{title}</h2><IconButton icon={X} label="Close dialog" onClick={close}/></header>
    {children}
  </dialog>
}
export class ErrorBoundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <main className="recovery"><Brand/><h1>RoomCraft couldn’t open this view.</h1><p>Reload to recover your last saved design.</p><button onClick={() => location.reload()}>Reload RoomCraft</button></main> : this.props.children
  }
}
