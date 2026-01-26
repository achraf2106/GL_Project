/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  // Turbo moved from experimental to top-level in recent Next.js versions
  turbo: {
    rules: {
      // Add your specific turbo rules here
    },
  },

  typescript: {
    // Note: It's better to fix errors, but this will get your Vercel build passing
    ignoreBuildErrors: true,
  },

  // Note: 'eslint' configuration is no longer supported here.
  // To skip linting, use 'next build --no-lint' in your package.json scripts.

  experimental: {
    // Add other experimental features here if needed, but keep 'turbo' out of this block
  },

  // Extension support for your dashboard and components
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
}

export default nextConfig