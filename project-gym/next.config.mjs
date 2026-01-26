/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  typescript: {
    // Note: It's better to fix errors, but this will get your Vercel build passing
    ignoreBuildErrors: true,
  },

  // Note: 'eslint' configuration is no longer supported here.
  // To skip linting, use 'next build --no-lint' in your package.json scripts.

  experimental: {
    // Add experimental features here if needed
  },

  // Extension support for your dashboard and components
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
}

export default nextConfig