/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  pageExtensions: ["page.tsx", "api.ts"],
  turbopack: {
    rules: {
      // SVG を React コンポーネントとして import する（例: import Logo from "public/logo.svg"）
      "*.svg": {
        loaders: [{ loader: "@svgr/webpack", options: { icon: true } }],
        as: "*.js",
      },
    },
  },
};

module.exports = nextConfig;
