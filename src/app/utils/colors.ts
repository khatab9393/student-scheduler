// Pastel card colour + left-accent colour per course. Plain hex so html-to-image can capture it.
const PALETTE = [
  { bg: "#fbcfe8", border: "#ec4899" }, // pink
  { bg: "#ddd6fe", border: "#7c3aed" }, // violet
  { bg: "#d9f99d", border: "#65a30d" }, // lime
  { bg: "#bae6fd", border: "#0284c7" }, // sky
  { bg: "#fde68a", border: "#d97706" }, // amber
  { bg: "#a7f3d0", border: "#059669" }, // emerald
  { bg: "#fed7aa", border: "#ea580c" }, // orange
  { bg: "#fecdd3", border: "#e11d48" }, // rose
]

// Same course code => same colour (e.g. "AII108 A ABDELBARI" and "AII108" match).
export function courseCode(name: string): string {
  return (name || "").trim().split(/\s+/)[0] || name
}

export function courseColor(name: string) {
  const code = courseCode(name).toUpperCase()
  let h = 0
  for (let i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}
