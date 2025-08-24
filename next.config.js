/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/auth/:path*',
        destination: 'http://localhost:3001/api/v1/auth/:path*'
      },
      {
        source: '/api/v1/verify', 
        destination: 'http://localhost:3001/api/v1/verify'
      },
      {
        source: '/api/v1/services/:path*',
        destination: 'http://localhost:3001/api/v1/services/:path*'
      }
    ];
  }
}

module.exports = nextConfig
