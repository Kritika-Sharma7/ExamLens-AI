import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ExamLens AI - AI-Powered Learning Platform',
  description: 'Transform lecture slides and past-year questions into structured insights and visual learning tools with AI.',
  keywords: ['learning', 'AI', 'exam preparation', 'mock tests', 'study platform'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'rgb(30 41 59)',
              color: 'rgb(248 250 252)',
              border: '1px solid rgb(51 65 85)',
            },
            success: {
              iconTheme: {
                primary: 'rgb(34 197 94)',
                secondary: 'rgb(30 41 59)',
              },
            },
            error: {
              iconTheme: {
                primary: 'rgb(239 68 68)',
                secondary: 'rgb(30 41 59)',
              },
            },
          }}
        />
      </body>
    </html>
  )
}
