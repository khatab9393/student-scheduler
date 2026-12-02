"use client"

import React, { useState } from "react"
import type { ClassItem } from "./ClassList"
import type { GroupedClass } from "../utils/FilterClasses"
import { useLanguage } from "../i18n/LanguageContext"

interface SearchBarProps {
  onAdd: (classes: ClassItem[]) => void
  filterFunction: (query: string) => GroupedClass[]
}

export default function SearchBar({ onAdd, filterFunction }: SearchBarProps) {
  const { t } = useLanguage()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<GroupedClass[]>([])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)

    if (value.trim().length === 0) {
      setResults([])
      return
    }

    const matches = filterFunction(value)
    console.log("Search matches:", matches)  // Debug: check location in results
    setResults(matches)
  }

  const handleSelect = (group: GroupedClass) => {
    onAdd(group.items)
    setResults([])
  }

  return (
    <div className="relative">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-900/70" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input
        type="text"
        value={query}
        onChange={handleChange}
        placeholder={t("searchPlaceholder")}
        className="w-full pl-10 pr-4 py-2.5 bg-white border border-purple-100 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
      />

      {results.length > 0 && (
        <div className="absolute z-10 w-full bg-white border border-purple-100 mt-1 rounded-xl shadow-md max-h-60 overflow-y-auto">
          {results.map((group, index) => (
            <div
              key={index}
              onClick={() => handleSelect(group)}
              className="cursor-pointer px-4 py-2 text-sm hover:bg-purple-50 border-b border-gray-100"
            >
              <div className="font-medium">{group.name}</div>
              <div className="text-xs text-gray-500">{t("matches", { n: group.items.length })}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}