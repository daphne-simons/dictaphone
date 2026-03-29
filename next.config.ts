/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    fluid: true, // Enables Vercel Fluid Compute — extends function timeout to 60s on Hobby
  },
};

module.exports = nextConfig;