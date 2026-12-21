/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep the default Next.js output for Vercel.
  // No need for standalone output here.

  typescript: {
    ignoreBuildErrors: false,
  },

  pageExtensions: ["tsx", "ts", "jsx", "js"],
}

export default nextConfig