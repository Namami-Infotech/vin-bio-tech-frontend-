/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    backendURL: process.env.backendURL,
  },
};

export default nextConfig;
