"use client"

import React from "react"
import { toPng } from "html-to-image"
import { useLanguage } from "../i18n/LanguageContext"

interface DownloadScheduleProps {
  targetId: string
  filename?: string
}

export default function DownloadSchedule({
  targetId,
  filename = "schedule.png",
}: DownloadScheduleProps) {
  const { t } = useLanguage()
  const handleDownload = async () => {
    const element = document.getElementById(targetId)
    if (!element) {
      alert(t("dlNotFound"))
      return
    }

    // Temporarily remove scrollbars
    const originalOverflow = element.style.overflow
    const originalWidth = element.style.width

    element.style.overflow = "hidden"
    element.style.width = element.scrollWidth + "px" // prevent horizontal scroll

    try {
      const dataUrl = await toPng(element, {
        backgroundColor: "#ffffff",
        cacheBust: true,
      })

      // iOS Safari (and most mobile in-app browsers) ignore the `download`
      // attribute on anchor tags entirely for data: URLs — tapping the link
      // just tries to navigate instead of saving anything. The reliable
      // cross-device fix is to detect that case and open the image in a new
      // tab instead, so the user can long-press it and choose "Save Image."
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
      const isMobile = isIOS || /Android/i.test(navigator.userAgent)

      if (isMobile) {
        const newTab = window.open()
        if (newTab) {
          newTab.document.write(
            `<html><head><title>${filename}</title></head><body style="margin:0;background:#000;display:flex;align-items:center;justify-content:center;min-height:100vh;">` +
            `<img src="${dataUrl}" style="max-width:100%;height:auto;" alt="${filename}" />` +
            `<p style="position:fixed;bottom:12px;left:0;right:0;text-align:center;color:#fff;font-family:sans-serif;font-size:14px;">${t("dlHold")}</p>` +
            `</body></html>`
          )
        } else {
          alert(t("dlPopup"))
        }
      } else {
        const link = document.createElement("a")
        link.href = dataUrl
        link.download = filename
        link.click()
      }
    } catch (error) {
      console.error("Failed to capture image:", error)
      alert(t("dlError"))
    } finally {
      // Restore styles
      element.style.overflow = originalOverflow
      element.style.width = originalWidth
    }
  }

  return (
    <button
      onClick={handleDownload}
      title={t("downloadSchedule")}
      aria-label={t("downloadSchedule")}
      className="h-11 w-11 flex items-center justify-center rounded-xl bg-white border border-purple-100 text-purple-900 shadow-sm hover:bg-purple-50 transition"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>
    </button>
  )
}