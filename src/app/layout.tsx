import type { Metadata, Viewport } from 'next'
import './globals.css'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'black-russia-tracker'
const basePath = process.env.GITHUB_PAGES === 'true' ? `/${repositoryName}` : ''

export const metadata: Metadata = {
  title: 'BR Profit — учёт заработка',
  description: 'Личный учёт смен и перепродаж в Black Russia',
  manifest: `${basePath}/manifest.json`,
  appleWebApp: { capable: true, title: 'BR Profit', statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: `${basePath}/icon.svg`, type: 'image/svg+xml' }, { url: `${basePath}/icon-512.png`, sizes: '512x512', type: 'image/png' }], apple: [{ url: `${basePath}/apple-touch-icon.png`, sizes: '180x180', type: 'image/png' }] },
}

export const viewport: Viewport = { themeColor: '#07090F', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>
}
