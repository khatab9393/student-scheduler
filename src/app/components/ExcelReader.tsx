"use client"

import React, { useRef, useState } from "react"
import ExcelJS from "exceljs"
import { useTimetableStore } from "../store/useTimetableStore"
import { parsePdf } from "./parsePdfTimetable"
import { useLanguage } from "../i18n/LanguageContext"
import type { TranslationKey } from "../i18n/translations"

export type TimetableEntry = {
  Room: string
  Day: string
  Time: string
  CourseInfo: string
  name?: string
  location?: string
  day?: string
  timeStart?: string
  timeEnd?: string
  // Only populated by the PDF path — the student group this entry belongs to
  // (e.g. "1AAS"). The Excel export has no equivalent, since it's organized
  // by room instead of by group.
  group?: string
}

type ExcelUploadProps = {
  onUpload?: (data: TimetableEntry[]) => void
}

const ExcelReader: React.FC<ExcelUploadProps> = ({ onUpload }) => {
  const { t } = useLanguage()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [timetableData, setTimetableData] = useState<TimetableEntry[]>([])
  // Stored as a translation key so the message follows the language switch
  const [message, setMessage] = useState<TranslationKey | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [hasUploaded, setHasUploaded] = useState(false)
  const dragCounter = useRef(0)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await processFile(file)
    // reset so selecting the same file again still fires onChange
    e.target.value = ""
  }

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current++
    if (e.dataTransfer.items?.length) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current--
    if (dragCounter.current <= 0) {
      dragCounter.current = 0
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current = 0
    setIsDragging(false)

    const file = e.dataTransfer.files?.[0]
    if (!file) return

    const isSupported =
      /\.(xlsx|xls|pdf)$/i.test(file.name) ||
      file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.type === "application/vnd.ms-excel" ||
      file.type === "application/pdf"

    if (!isSupported) {
      setMessage("msgInvalidFile")
      return
    }

    await processFile(file)
  }

  // Dispatches to the right parser by file type. Both parsers produce the
  // same TimetableEntry[] shape, so everything below this point (store
  // update, onUpload callback, UI) doesn't need to know which one ran.
  const processFile = async (file: File) => {
    const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf"

    if (isPdf) {
      try {
        const processedData = await parsePdf(file)
        finishUpload(processedData)
      } catch (error) {
        console.error("PDF parse error:", error)
        setMessage("msgPdfFail")
      }
      return
    }

    await processExcelFile(file)
  }

  const finishUpload = (processedData: TimetableEntry[]) => {
    setTimetableData(processedData)
    useTimetableStore.getState().setTimetable(processedData)
    setMessage("msgUploadOk")
    setHasUploaded(true)

    if (onUpload) {
      onUpload(processedData)
    }
  }

  const processExcelFile = async (file: File) => {
    try {
      const workbook = new ExcelJS.Workbook()
      const buffer = await file.arrayBuffer()
      await workbook.xlsx.load(buffer)

      const worksheet = workbook.worksheets[0]

      const lastColumn = worksheet.columnCount
      const lastRow = worksheet.rowCount

      const data: TimetableEntry[] = []

      for (let col = 5; col <= lastColumn; col++) { // skip columns B, C, D
        const dayCell = worksheet.getRow(2).getCell(col)
        const timeCell = worksheet.getRow(3).getCell(col)
        const dayRaw = String(dayCell.value || "").trim()
        const timeRaw = String(timeCell.value || "").trim()

        for (let row = 4; row <= lastRow; row++) {
          const roomCell = worksheet.getRow(row).getCell(1)
          const courseCell = worksheet.getRow(row).getCell(col)

          const room = String(roomCell.value || "").trim()
          const courseId = String(courseCell.value || "").trim()

          if (!courseId) continue // skip empty

          data.push({
            Room: room,
            Day: dayRaw,
            Time: timeRaw,
            CourseInfo: courseId,
          })
        }
      }

      // Now clean and transform data:
      const processedData = data.map((entry) => {
        // Name is full CourseInfo string without splitting
        const nameRaw = entry.CourseInfo.trim() || "Unknown"

        // Location is set exactly as Room
        const locationRaw = entry.Room || "Unknown Location"

        // Extract day inside parentheses or fallback
        const dayMatch = entry.Day.match(/\(([^)]+)\)/)
        const day = dayMatch ? dayMatch[1].trim() : entry.Day.trim()

        // Split time into start and end
        const [timeStartRaw, timeEndRaw] = entry.Time.split("-").map(t => t.trim())
        const timeStart = timeStartRaw || "00:00"
        const timeEnd = timeEndRaw || "00:00"

        return {
          ...entry,
          name: nameRaw,
          location: locationRaw,
          day,
          timeStart,
          timeEnd,
        }
      })

      finishUpload(processedData)
    } catch (error) {
      console.error("Excel parse error:", error)
      setMessage("msgExcelFail")
    }
  }

  const handleExport = () => {
    const json = JSON.stringify(timetableData, null, 2)
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "timetable.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div id="upload" className="space-y-3">
      <input ref={inputRef} type="file" accept=".xlsx, .xls, .pdf" onChange={handleFile} className="hidden" />

      {!hasUploaded ? (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          className={`cursor-pointer flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed px-6 py-8 transition-colors ${
            isDragging ? "border-purple-600 bg-purple-100" : "border-purple-300 bg-purple-50 hover:bg-purple-100/70"
          }`}
        >
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#4c1d95" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mb-2">
            <path d="M7 18a4 4 0 01-.5-7.97A5.5 5.5 0 0117 8.5a4.5 4.5 0 01.5 9H16"/><path d="M12 21v-9M8.5 15L12 11.5 15.5 15"/>
          </svg>
          <p className="text-base font-bold text-purple-950">{isDragging ? t("dropHere") : t("uploadFile")}</p>
          <p className="text-xs text-purple-900/70 mt-1">{t("uploadHint")}</p>
          <p className="text-[11px] text-purple-900/50 mt-1">{t("fileTypes")}</p>
        </div>
      ) : (
        <button
          onClick={() => setHasUploaded(false)}
          className="w-full text-sm font-semibold text-purple-700 bg-white border border-purple-100 rounded-2xl py-3 hover:bg-purple-50"
        >
          {t("uploadDifferent")}
        </button>
      )}

      {message && <p className="text-sm text-center text-purple-950">{t(message)}</p>}
    </div>
  )
}

export default ExcelReader
