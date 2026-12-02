"use client"

import React, { useRef, useEffect, CSSProperties } from "react"
import { useDrag } from "react-dnd"
import { ClassItem } from "./ClassList"
import { ItemTypes } from "../utils/DragTypes"
import { courseColor, courseCode } from "../utils/colors"

interface Props {
  cls: ClassItem
  style?: CSSProperties
  clash?: boolean
  compact?: boolean
}

export function DraggableClassCell({ cls, style, clash, compact }: Props) {
  const innerRef = useRef<HTMLDivElement | null>(null)

  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.CLASS,
    item: cls,
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  }))

  useEffect(() => {
    if (innerRef.current) drag(innerRef.current)
  }, [drag])

  const c = courseColor(cls.name)

  return (
    <div
      ref={innerRef}
      title={`${cls.name} · ${cls.timeStart}–${cls.timeEnd}`}
      style={{
        opacity: isDragging ? 0.5 : 1,
        backgroundColor: c.bg,
        borderLeft: `3px solid ${c.border}`,
        color: "#1e1b4b",
        outline: clash ? "2px solid #ef4444" : undefined,
        ...style,
      }}
      className="absolute z-10 overflow-hidden rounded-md sm:rounded-lg px-1 sm:px-2 py-1 text-[10px] sm:text-xs cursor-move shadow-sm"
    >
      <div className="flex items-center gap-1 font-bold leading-tight">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={c.border} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="hidden sm:block shrink-0">
          <path d="M2 4h7a3 3 0 013 3v13a2 2 0 00-2-2H2zM22 4h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z" />
        </svg>
        <span className="truncate">{courseCode(cls.name)}</span>
      </div>
      {!compact && <div className="hidden sm:block text-[10px] leading-tight truncate">{cls.location}</div>}
      {!compact && <div className="text-[9px] sm:text-[10px] leading-tight break-words">{cls.timeStart}–{cls.timeEnd}</div>}
    </div>
  )
}
