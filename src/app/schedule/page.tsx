"use client"
import AIAssistant from "../components/AIAssistant"
import React, { useState, useRef, useEffect } from "react"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"

import ScheduleTable from "../components/ScheduleTable"
import SearchBar from "../components/SearchBar"
import ClassList, { ClassItem } from "../components/ClassList"
import { filterByName } from "../utils/FilterClasses"
import { isClashing } from "../utils/clashDetector"
import ExcelReader, { TimetableEntry } from "../components/ExcelReader"
import DownloadSchedule from "../components/DownloadSchedule"
import { useLanguage } from "../i18n/LanguageContext"
import { convertToClassItems } from "../utils/convertEntries"
import AppShell, { ShellView } from "../components/AppShell"
import ClassesView from "../components/ClassesView"

export default function SchedulePage() {
  const { t, day: dayName } = useLanguage()
  const [view, setView] = useState<ShellView>("schedule")
  const [replacing, setReplacing] = useState(false)
  const clashMsg = (cls: ClassItem, conflict: ClassItem) =>
    t("clashConflict", {
      name: cls.name,
      day: dayName(cls.day),
      time: cls.timeStart,
      other: conflict.name,
      start: conflict.timeStart,
      end: conflict.timeEnd,
    })
  const [allClasses, setAllClasses] = useState<ClassItem[]>([])
  const [uploadedData, setUploadedData] = useState<TimetableEntry[]>([])
  const [warning, setWarning] = useState<string | null>(null)
  const warningTimeout = useRef<NodeJS.Timeout | null>(null)

  const clearWarning = () => {
    setWarning(null)
    if (warningTimeout.current) {
      clearTimeout(warningTimeout.current)
      warningTimeout.current = null
    }
  }

  const showWarning = (message: string) => {
    clearWarning()
    setWarning(message)
    warningTimeout.current = setTimeout(() => setWarning(null), 10000)
  }

  const handleAddClass = (newClasses: ClassItem[]) => {
    const added: ClassItem[] = []
    const clashMessages: string[] = []

    newClasses.forEach((cls) => {
      const isDuplicate = allClasses.some(
        (existing) =>
          existing.name === cls.name &&
          existing.day === cls.day &&
          existing.timeStart === cls.timeStart
      )
      if (!isDuplicate) {
        const clashes = isClashing(cls, allClasses)
        if (clashes.length > 0) {
          clashes.forEach((conflict) => {
            clashMessages.push(
              clashMsg(cls, conflict)
            )
          })
        }
        added.push(cls)
      }
    })

    if (clashMessages.length > 0) showWarning(clashMessages.join("; "))
    setAllClasses((prev) => [...prev, ...added])
  }

  const handleAddSingleClass = (cls: ClassItem) => {
    const isDuplicate = allClasses.some(
      (existing) =>
        existing.name === cls.name &&
        existing.day === cls.day &&
        existing.timeStart === cls.timeStart
    )
    if (!isDuplicate) {
      const clashes = isClashing(cls, allClasses)
      if (clashes.length > 0) {
        showWarning(clashes.map(
          (conflict) => clashMsg(cls, conflict)
        ).join("; "))
      }
      setAllClasses((prev) => [...prev, cls])
    }
  }

  const handleRemoveClass = (clsToRemove: ClassItem) => {
    clearWarning()
    setAllClasses((prev) =>
      prev.filter(
        (cls) =>
          !(cls.name === clsToRemove.name &&
            cls.day === clsToRemove.day &&
            cls.timeStart === clsToRemove.timeStart)
      )
    )
  }

  const handleRemoveCourse = (courseName: string) => {
    clearWarning()
    setAllClasses((prev) => prev.filter((cls) => cls.name !== courseName))
  }

  const handleUpdateClass = (original: ClassItem, updated: ClassItem) => {
    clearWarning()
    setAllClasses((prev) =>
      prev.map((cls) =>
        cls.name === original.name &&
        cls.day === original.day &&
        cls.timeStart === original.timeStart
          ? updated : cls
      )
    )
  }

  const handleMoveClass = (from: ClassItem, to: ClassItem) => {
    const same = from.name === to.name && from.day === to.day && from.timeStart === to.timeStart
    if (same) return
    const clashes = isClashing(to, allClasses, from)
    if (clashes.length > 0) {
      showWarning(clashes.map(
        (conflict) => clashMsg(to, conflict)
      ).join("; "))
    }
    clearWarning()
    setAllClasses((prev) => prev.map((cls) => (cls === from ? to : cls)))
  }

  useEffect(() => {
    const handler = (e: any) => showWarning(e.detail)
    window.addEventListener("schedule-warning", handler)
    return () => window.removeEventListener("schedule-warning", handler)
  }, [])

  const toolBtn = "h-11 w-11 flex items-center justify-center rounded-xl bg-white border border-purple-100 text-purple-900 shadow-sm hover:bg-purple-50 transition"

  // Step 1: nothing uploaded yet (or the user asked to replace the file) -> upload screen only
  if (uploadedData.length === 0 || replacing) {
    return (
      <AppShell showNav={false}>
        <div className="max-w-xl mx-auto pt-6 sm:pt-12 space-y-6 text-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-purple-950">{t("uploadStageTitle")}</h2>
            <p className="text-sm text-purple-900/70 mt-2">{t("uploadStageSub")}</p>
          </div>
          <ExcelReader
            onUpload={(data) => {
              setUploadedData(data)
              setReplacing(false)
              setView("schedule")
            }}
          />
          {replacing && (
            <button onClick={() => setReplacing(false)} className="text-sm font-semibold text-purple-700 hover:underline">
              {t("cancel")}
            </button>
          )}
        </div>
      </AppShell>
    )
  }

  // Step 2: the app
  return (
    <AppShell view={view} onNavigate={setView}>
      {view === "classes" ? (
        <ClassesView classes={allClasses} onGoSchedule={() => setView("schedule")} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
          <section id="schedule" className="min-w-0 space-y-4">
            <div className="flex items-center gap-2">
              <DownloadSchedule targetId="schedule-capture" />
              <button
                className={toolBtn}
                title={t("addCourseTip")}
                aria-label={t("addCourseTip")}
                onClick={() => {
                  document.getElementById("classes")?.scrollIntoView({ behavior: "smooth" })
                  window.dispatchEvent(new Event("open-add-course"))
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>
              </button>
              <button className={toolBtn} title={t("printSchedule")} aria-label={t("printSchedule")} onClick={() => window.print()}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/></svg>
              </button>
              <button className={toolBtn} title={t("uploadDifferent")} aria-label={t("uploadDifferent")} onClick={() => setReplacing(true)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 20h14"/></svg>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-2 sm:p-4">
              <h2 className="text-lg font-bold text-purple-950 mb-4">{t("weeklyTimetable")}</h2>
              <div id="schedule-capture" className="overflow-x-auto rounded-xl bg-white">
                <DndProvider backend={HTML5Backend}>
                  <ScheduleTable classes={allClasses} onMoveClass={handleMoveClass} />
                </DndProvider>
              </div>
            </div>
          </section>

          <div id="classes" className="min-w-0 space-y-4 scroll-mt-4">
            {warning && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 cursor-pointer" onClick={clearWarning}>
                {warning}
              </div>
            )}
            <SearchBar
              onAdd={handleAddClass}
              filterFunction={(query) => filterByName(query, convertToClassItems(uploadedData))}
            />
            <ClassList
              classes={allClasses}
              onRemove={handleRemoveClass}
              onRemoveCourse={handleRemoveCourse}
              onUpdate={handleUpdateClass}
              onAdd={handleAddSingleClass}
            />
          </div>
        </div>
      )}

      <AIAssistant
        onAddClasses={handleAddClass}
        onRemoveClass={handleRemoveClass}
        onRemoveCourse={handleRemoveCourse}
        uploadedData={uploadedData}
        currentClasses={allClasses}
      />
    </AppShell>
  )
}
