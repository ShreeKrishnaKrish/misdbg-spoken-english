// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import React from 'react'
import Footer from "@/components/Footer";
import type { Metadata, Viewport } from 'next'
import './styles.css'
import { schoolForVisitor } from '@/lib/school'

const title = 'MIS Spoken English'
const description = 'Spoken English practice for students of Manas International School, Darbhanga.'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#101A35',
}

// Manas keeps its original titles; other schools get their own short code in front.
export async function generateMetadata(): Promise<Metadata> {
  const school = await schoolForVisitor().catch(() => null)
  if (!school || school.isDefault) return metadata
  const t = `${school.code} Spoken English`
  return { ...metadata, applicationName: t, title: t, description: `Spoken English practice for students of ${school.name}.`, appleWebApp: { capable: true, title: `${school.code} English`, statusBarStyle: 'default' }, openGraph: { title: t, images: ['/icons/icon-512.png'] } }
}

const metadata: Metadata = {
  applicationName: title,
  appleWebApp: { capable: true, title: 'MIS English', statusBarStyle: 'default' },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title,
  description,
  // Student app for one school: keep it out of search engines.
  robots: { index: false, follow: false },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  openGraph: { title, description, images: ['/icons/icon-512.png'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-zinc-950 antialiased">{children}<Footer /></body>
    </html>
  )
}
