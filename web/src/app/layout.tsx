import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Pig Butchering 2.0 - Defense Fabric Dashboard',
  description: 'AI Security Defense Fabric monitoring and control',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">{children}</body>
    </html>
  )
}

