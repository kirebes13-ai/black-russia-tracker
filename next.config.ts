import type { NextConfig } from 'next'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'black-russia-tracker'
const isGitHubPagesBuild = process.env.GITHUB_PAGES === 'true'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: { unoptimized: true },
  basePath: isGitHubPagesBuild ? `/${repositoryName}` : '',
  trailingSlash: true,
}

export default nextConfig
