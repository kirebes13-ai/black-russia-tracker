import type { Metadata, Viewport } from 'next'
import './globals.css'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'black-russia-tracker'
const basePath = process.env.GITHUB_PAGES === 'true' ? `/${repositoryName}` : ''

export const metadata: Metadata = {
  title: 'BR Profit — учёт заработка',
  description: 'Личный учёт смен и перепродаж в Black Russia',
  manifest: `${basePath}/manifest.json`,
  appleWebApp: { capable: true, title: 'BR Profit', statusBarStyle: 'default' },
  icons: { icon: `${basePath}/icon.svg`, apple: `${basePath}/icon.svg` },
}

export const viewport: Viewport = { themeColor: '#f4f6fa', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>
}
