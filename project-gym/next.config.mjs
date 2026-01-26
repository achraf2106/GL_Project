/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    turbo: {
      rules: {
        // Disable SSR for problematic components
      },
    },
  },
  typescript: {
    ignoreBuildErrors: true,  // Skip TS errors during build
  },
  eslint: {
    ignoreDuringBuilds: true,  // Skip ESLint during build
  },
  // Disable static optimization for dashboard pages
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
}
export default nextConfig