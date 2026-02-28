/** @type {import('next').NextConfig} */
const supabaseRemotePatterns = (() => {
  try {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
      : null
    if (!u) return []
    return [
      {
        protocol: u.protocol.replace(':', ''),
        hostname: u.hostname,
        pathname: '/storage/v1/object/public/**',
      },
    ]
  } catch {
    return []
  }
})()

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: supabaseRemotePatterns,
  },
}

module.exports = nextConfig
