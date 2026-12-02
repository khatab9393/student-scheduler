import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { LanguageProvider } from "./i18n/LanguageContext"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Weekly Schedule App",
  description: "Manage your weekly schedule easily",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-purple-50/40 min-h-screen flex flex-col overflow-x-hidden`}
      >
        <LanguageProvider>
          {/* Main content area fills all remaining vertical space, full width */}
          <main className="flex-grow w-full">
            {children}
          </main>
        </LanguageProvider>
      </body>
    </html>
  )
}
