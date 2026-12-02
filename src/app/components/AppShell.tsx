"use client"

import Link from "next/link"
import { ReactNode, useState } from "react"
import LanguageToggle from "../i18n/LanguageToggle"
import { useLanguage } from "../i18n/LanguageContext"

const I = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  schedule: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  classes: "M12 3L2 8l10 5 10-5-10-5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5",
}

export type ShellView = "schedule" | "classes"

interface ShellProps {
  children: ReactNode
  view?: ShellView
  onNavigate?: (v: ShellView) => void
  showNav?: boolean
}

export default function AppShell({ children, view = "schedule", onNavigate, showNav = true }: ShellProps) {
  const { t } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)

  const items = [
    { key: "home", label: t("navHome"), icon: ICONS.home, href: "/landing", target: undefined as ShellView | undefined },
    { key: "schedule", label: t("navSchedule"), icon: ICONS.schedule, target: "schedule" as ShellView },
    { key: "classes", label: t("navClasses"), icon: ICONS.classes, target: "classes" as ShellView },
  ]

  const pick = (target?: ShellView) => {
    if (target) onNavigate?.(target)
    setMenuOpen(false)
  }

  return (
    <div className={`min-h-screen ${showNav ? "lg:pl-[76px]" : ""}`}>
      {/* Sidebar (desktop only) */}
      <aside className={`${showNav ? "hidden lg:flex" : "hidden"} fixed inset-y-0 left-0 w-[76px] flex-col items-center gap-3 py-5 bg-gradient-to-b from-purple-950 to-purple-800 text-white z-30`}>
        {items.map((it) =>
          it.href ? (
            <Link key={it.key} href={it.href} title={it.label} className="h-11 w-11 rounded-xl flex items-center justify-center text-purple-200 hover:bg-white/10">
              <I d={it.icon} />
            </Link>
          ) : (
            <button key={it.key} title={it.label} onClick={() => pick(it.target)} className={`h-11 w-11 rounded-xl flex items-center justify-center hover:bg-white/10 ${it.key === view ? "bg-purple-600 text-white" : "text-purple-200"}`}>
              <I d={it.icon} />
            </button>
          )
        )}
      </aside>

      {/* Header */}
      <header className="bg-gradient-to-r from-purple-950 via-purple-900 to-purple-700 text-white px-4 sm:px-8 py-4 sm:py-5 flex items-center gap-3 sm:gap-4">
        {showNav && (
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Menu"
            className="lg:hidden h-10 w-10 shrink-0 rounded-xl bg-white/10 hover:bg-white/20 flex flex-col items-center justify-center gap-[5px]"
          >
            <span className="block h-[2px] w-5 bg-white rounded" />
            <span className="block h-[2px] w-5 bg-white rounded" />
            <span className="block h-[2px] w-5 bg-white rounded" />
          </button>
        )}
        <div className="hidden lg:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 border border-white/20"><I d={ICONS.schedule} /></div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-3xl font-extrabold tracking-tight truncate">{t("headerTitle")}</h1>
          <p className="text-[11px] sm:text-sm text-purple-200 truncate">{t("headerSubtitle")}</p>
        </div>
        <LanguageToggle />
      </header>

      <main className="px-3 sm:px-6 py-4 sm:py-6">{children}</main>

      {/* Slide-in menu (phone / tablet) */}
      {showNav && menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-purple-950/50" onClick={() => setMenuOpen(false)} />
          <nav className="absolute inset-y-0 left-0 w-64 bg-gradient-to-b from-purple-950 to-purple-800 text-white p-4 flex flex-col gap-1 shadow-2xl">
            <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="self-end h-9 w-9 rounded-lg hover:bg-white/10 text-lg mb-2">✕</button>
            {items.map((it) => {
              const cls = `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${it.key === view ? "bg-purple-600" : "hover:bg-white/10 text-purple-100"}`
              return it.href ? (
                <Link key={it.key} href={it.href} className={cls}><I d={it.icon} />{it.label}</Link>
              ) : (
                <button key={it.key} onClick={() => pick(it.target)} className={`${cls} text-left`}><I d={it.icon} />{it.label}</button>
              )
            })}
          </nav>
        </div>
      )}
    </div>
  )
}
