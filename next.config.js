/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/auth',
        destination: 'http://localhost:3001/api/v1/auth'
      },
      {
        source: '/api/v1/verify', 
        destination: 'http://localhost:3001/api/v1/verify'
      }
    ];
  }
}

module.exports = nextConfig
