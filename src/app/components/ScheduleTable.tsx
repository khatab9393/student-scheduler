"use client"

import React from "react"
import type { ClassItem } from "./ClassList"
import { useDrop } from "react-dnd"
import { ItemTypes } from "../utils/DragTypes"
import { DraggableClassCell } from "./DraggableClassCell"
import { isClashing } from "../utils/clashDetector"
import { useLanguage } from "../i18n/LanguageContext"
import { normalizeDay } from "../utils/days"

const schedule = [
  "08:30", "09:30", "10:30", "11:30", "12:30",
  "13:30", "14:30", "15:30", "16:30", "17:30",
]
const days = ["MON", "TUE", "WED", "THU", "FRI"]
const dayMap: Record<string, string> = {
  Monday: "MON", Tuesday: "TUE", Wednesday: "WED", Thursday: "THU", Friday: "FRI",
}
const reverseDayMap = Object.fromEntries(Object.entries(dayMap).map(([k, v]) => [v, k]))
const ROW_H = 64 // px per one-hour row
const GRID = "grid grid-cols-[42px_repeat(5,minmax(0,1fr))] sm:grid-cols-[64px_repeat(5,minmax(0,1fr))]"

function normalizeTime(time: string): string {
  const [hour = "", minute = ""] = (time || "").split(":")
  return `${hour.padStart(2, "0")}:${minute.slice(0, 2).padStart(2, "0")}`
}
const toMin = (t: string) => {
  const [h, m] = normalizeTime(t).split(":").map(Number)
  return h * 60 + m
}
// A class belongs to the row of the last slot that starts at or before it.
function slotFor(timeStart: string): string | null {
  const t = normalizeTime(timeStart)
  if (!/^\d{2}:\d{2}$/.test(t)) return null
  let found = schedule[0]
  for (const slot of schedule) if (slot <= t) found = slot
  return found
}
function calculateEndTime(start: string): string {
  const [hour, minute] = start.split(":").map(Number)
  return `${String(hour + 1).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

interface CellProps {
  day: string
  time: string
  items: ClassItem[]
  allClasses: ClassItem[]
  onMoveClass: (from: ClassItem, to: ClassItem) => void
}

function Cell({ day, time, items, allClasses, onMoveClass }: CellProps) {
  const { t } = useLanguage()
  const clash = items.some((a, i) => items.some((b, j) => j > i && isClashing(a, [b]).length > 0))

  const [{ isOver }, dropRef] = useDrop(
    () => ({
      accept: ItemTypes.CLASS,
      drop: (dragged: ClassItem) => {
        const newClass: ClassItem = {
          ...dragged,
          day: reverseDayMap[day],
          timeStart: time,
          timeEnd: calculateEndTime(time),
        }
        if (dragged.name === newClass.name && dragged.day === newClass.day && dragged.timeStart === newClass.timeStart) return
        const conflicts = isClashing(newClass, allClasses, dragged)
        if (conflicts.length > 0) {
          window.dispatchEvent(
            new CustomEvent("schedule-warning", {
              detail: t("clashWith", {
                list: conflicts.map((c) => t("clashItem", { name: c.name, start: c.timeStart, end: c.timeEnd })).join(", "),
              }),
            })
          )
        }
        onMoveClass(dragged, newClass)
      },
      collect: (monitor) => ({ isOver: monitor.isOver() }),
    }),
    [allClasses, day, time, onMoveClass, t]
  )

  return (
    <div
      ref={(el) => { dropRef(el) }}
      style={{ height: ROW_H }}
      className={`relative border-b border-r border-purple-100 transition-colors ${isOver ? "bg-purple-100" : clash ? "bg-red-50" : "bg-white"}`}
    >
      {items.map((cls, i) => {
        const dur = Math.max(toMin(cls.timeEnd) - toMin(cls.timeStart), 30)
        const top = ((toMin(cls.timeStart) - toMin(time)) / 60) * ROW_H
        return (
          <DraggableClassCell
            key={`${cls.name}-${cls.day}-${cls.timeStart}-${i}`}
            cls={cls}
            clash={clash}
            compact={items.length > 1}
            style={{
              top: top + 2,
              height: (dur / 60) * ROW_H - 4,
              left: `calc(${(i * 100) / items.length}% + 2px)`,
              width: `calc(${100 / items.length}% - 4px)`,
            }}
          />
        )
      })}
    </div>
  )
}

interface ScheduleTableProps {
  classes: ClassItem[]
  onMoveClass: (from: ClassItem, to: ClassItem) => void
}

export default function ScheduleTable({ classes, onMoveClass }: ScheduleTableProps) {
  const { t, dayShort } = useLanguage()

  return (
    <div className="overflow-hidden rounded-xl border border-purple-100">
      <div className={`${GRID} bg-purple-950 text-white text-[11px] sm:text-sm font-bold`}>
        <div className="py-3 text-center text-[10px] sm:text-sm">{t("timeCol")}</div>
        {days.map((d) => (
          <div key={d} className="py-3 text-center border-l border-purple-800/60">{dayShort(d)}</div>
        ))}
      </div>
      {schedule.map((time) => (
        <div key={time} className={GRID}>
          <div style={{ height: ROW_H }} className="flex items-center justify-center border-b border-r border-purple-100 bg-purple-50/60 text-[10px] sm:text-sm font-semibold text-purple-950">
            {time}
          </div>
          {days.map((day) => (
            <Cell
              key={`${day}|${time}`}
              day={day}
              time={time}
              allClasses={classes}
              onMoveClass={onMoveClass}
              items={classes.filter((c) => dayMap[normalizeDay(c.day)] === day && slotFor(c.timeStart) === time)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
