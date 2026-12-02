"use client"

import React from "react"
import type { ClassItem } from "./ClassList"
import { useLanguage } from "../i18n/LanguageContext"
import { courseColor } from "../utils/colors"
import { parseCourse } from "../utils/parseCourse"
import { normalizeDay } from "../utils/days"

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const toMin = (t: string) => {
  const [h, m] = (t || "0:0").split(":").map(Number)
  return h * 60 + (m || 0)
}
const fmtHours = (min: number) => `${Math.round((min / 60) * 10) / 10}`

export default function ClassesView({ classes, onGoSchedule }: { classes: ClassItem[]; onGoSchedule: () => void }) {
  const { t, day: dayName } = useLanguage()

  const byCourse = classes.reduce<Record<string, ClassItem[]>>((acc, c) => {
    ;(acc[c.name] ||= []).push(c)
    return acc
  }, {})
  const courses = Object.entries(byCourse)
  const totalMin = classes.reduce((sum, c) => sum + Math.max(toMin(c.timeEnd) - toMin(c.timeStart), 0), 0)

  if (courses.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center bg-white border border-purple-100 rounded-2xl shadow-sm p-10">
        <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3L2 8l10 5 10-5-10-5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>
        </div>
        <h2 className="text-lg font-bold text-purple-950">{t("noCoursesYet")}</h2>
        <p className="text-sm text-purple-900/70 mt-1 mb-5">{t("noCoursesHint")}</p>
        <button onClick={onGoSchedule} className="rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-semibold px-5 py-2.5">
          {t("backToSchedule")}
        </button>
      </div>
    )
  }

  const stats = [
    { label: t("statCourses"), value: courses.length },
    { label: t("statSessions"), value: classes.length },
    { label: t("statHours"), value: fmtHours(totalMin) },
  ]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-purple-950">{t("classesTitle")}</h2>
        <p className="text-sm text-purple-900/70">{t("classesSubtitle")}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-purple-100 rounded-2xl shadow-sm px-4 py-3">
            <div className="text-2xl font-extrabold text-purple-950">{s.value}</div>
            <div className="text-xs font-medium text-purple-900/60">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {courses.map(([name, sessions]) => {
          const c = courseColor(name)
          const p = parseCourse(sessions[0])
          const sorted = [...sessions].sort(
            (a, b) =>
              DAY_ORDER.indexOf(normalizeDay(a.day)) - DAY_ORDER.indexOf(normalizeDay(b.day)) ||
              toMin(a.timeStart) - toMin(b.timeStart)
          )
          const initials = p.instructor.split(" ").slice(0, 2).map((w) => w.charAt(0)).join("")
          return (
            <article key={name} className="bg-white border border-purple-100 rounded-2xl shadow-sm overflow-hidden">
              <div style={{ height: 6, backgroundColor: c.border }} />
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-extrabold text-purple-950 leading-tight">{p.code}</h3>
                    {p.group && (
                      <span className="inline-block mt-1 text-[11px] font-semibold rounded-full px-2.5 py-0.5" style={{ backgroundColor: c.bg, color: "#1e1b4b" }}>
                        {t("groupLabel")} {p.group}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-purple-900/60 whitespace-nowrap">{sessions.length} / {t("perWeek")}</span>
                </div>

                {p.instructor && (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: c.bg, color: "#1e1b4b" }}>
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] uppercase tracking-wide text-purple-900/50 font-semibold">{t("instructorLabel")}</div>
                      <div className="text-sm font-semibold text-purple-950 truncate">{p.instructor}</div>
                    </div>
                  </div>
                )}

                <ul className="divide-y divide-purple-100 border-t border-purple-100">
                  {sorted.map((s, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="font-semibold text-purple-950 w-24 shrink-0">{dayName(normalizeDay(s.day))}</span>
                      <span className="text-purple-900/80 tabular-nums">{s.timeStart} – {s.timeEnd}</span>
                      <span className="text-xs text-purple-900/60 truncate text-right">{s.location}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
