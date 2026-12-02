"use client"

import LanguageToggle from "../i18n/LanguageToggle"
import { useLanguage } from "../i18n/LanguageContext"

export default function Header() {
  const { t } = useLanguage()

  return (
    <header className="bg-gradient-to-r from-purple-950 via-purple-900 to-purple-700 text-white py-6 shadow-md overflow-hidden">
      <div className="flex flex-col items-center px-4">
        {/* Language switch (top right) */}
        <div className="self-end mb-3">
          <LanguageToggle />
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-center tracking-tight">
          {t("headerTitle")}
        </h1>
      </div>
    </header>
  )
}
