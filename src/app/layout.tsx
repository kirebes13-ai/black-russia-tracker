import type { Metadata, Viewport } from 'next'
import './globals.css'
export const metadata: Metadata = { title: 'BR Profit — учёт заработка', description: 'Личный учёт смен и перепродаж в Black Russia', manifest: '/manifest.json', appleWebApp: { capable: true, title: 'BR Profit', statusBarStyle: 'default' }, icons: { icon: '/icon.svg', apple: '/icon.svg' } }
export const viewport: Viewport = { themeColor: '#f4f6fa', width: 'device-width', initialScale: 1, viewportFit: 'cover' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ru"><body>{children}</body></html> }
