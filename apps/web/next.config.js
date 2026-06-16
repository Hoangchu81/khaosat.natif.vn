/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@khaosat/shared'],
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
