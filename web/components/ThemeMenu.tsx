import { useEffect, useRef, useState } from "react"
import { setTheme, getTheme } from "../lib/theme"

export default function ThemeMenu(){
  const [open,setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(()=>{
    function onDocClick(e: MouseEvent){
      if(!wrapRef.current) return
      if(!wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDocClick)
    return ()=>document.removeEventListener("mousedown", onDocClick)
  },[])

  return (
    <div ref={wrapRef} style={wrap}>
      <button
        onClick={()=>setOpen(v=>!v)}
        style={iconButton}
        aria-label="Theme"
        title="Theme"
      >
        {getTheme() === "light" ? "☀" : getTheme() === "dark" ? "🌙" : "◐"}
      </button>

      {open && (
        <div style={menu}>
          <button style={menuItem} onClick={()=>{ setTheme("light"); setOpen(false) }}>
            ☀ Light
          </button>

          <button style={menuItem} onClick={()=>{ setTheme("dim"); setOpen(false) }}>
            ◐ Dim
          </button>

          <button style={menuItem} onClick={()=>{ setTheme("dark"); setOpen(false) }}>
            🌙 Dark
          </button>
        </div>
      )}
    </div>
  )
}

const wrap:React.CSSProperties={
  position:"relative"
}

const iconButton:React.CSSProperties={
  width:42,
  height:42,
  borderRadius:12,
  border:"1px solid var(--border-color)",
  background:"var(--surface-2)",
  color:"var(--text-main)",
  cursor:"pointer",
  fontSize:18
}

const menu:React.CSSProperties={
  position:"absolute",
  top:50,
  right:0,
  width:170,
  padding:8,
  borderRadius:14,
  border:"1px solid var(--border-color)",
  background:"var(--surface-1)",
  boxShadow:"0 16px 40px rgba(0,0,0,.35)",
  display:"grid",
  gap:6
}

const menuItem:React.CSSProperties={
  textAlign:"left",
  padding:"10px 12px",
  borderRadius:10,
  border:"none",
  background:"transparent",
  color:"var(--text-main)",
  cursor:"pointer",
  fontSize:15
}
