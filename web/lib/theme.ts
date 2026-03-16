export function setTheme(theme:string){
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.setAttribute("data-theme", theme)
  localStorage.setItem("nb-theme", theme)
}

export function getTheme(){
  if (typeof window === "undefined") return "dim"
  return localStorage.getItem("nb-theme") || "dim"
}

export function loadTheme(){
  if (typeof document === "undefined") return
  const saved = localStorage.getItem("nb-theme") || "dim"
  document.documentElement.setAttribute("data-theme", saved)
}
