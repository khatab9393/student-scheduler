import type { ClassItem } from "../components/ClassList"

export interface ParsedCourse {
  code: string
  group: string
  instructor: string
}

const titleCase = (s: string) =>
  s.split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")

// "AII108 A ABDELBARI" -> { code: "AII108", group: "A", instructor: "Abdelbari" }
export function parseCourse(cls: ClassItem): ParsedCourse {
  const name = (cls.name || "").trim()
  const m = name.match(/^([A-Za-zÇĞİÖŞÜçğıöşü]{2,6})\s*(\d{2,4})\s*(.*)$/)
  if (!m) return { code: name, group: cls.group || "", instructor: "" }
  let rest = m[3].trim()
  let letter = ""
  const tagged = rest.match(/\bgroup\s+([A-Za-z0-9])\b/i) || rest.match(/\(([A-Za-z0-9])\)/)
  if (tagged) {
    letter = tagged[1].toUpperCase()
    rest = rest.replace(tagged[0], "").trim()
  } else {
    const lead = rest.match(/^([A-Z])(?:\s+|$)(.*)$/)
    if (lead) {
      letter = lead[1]
      rest = lead[2].trim()
    }
  }
  return {
    code: `${m[1]}${m[2]}`.toUpperCase(),
    group: cls.group || letter,
    instructor: titleCase(rest),
  }
}
