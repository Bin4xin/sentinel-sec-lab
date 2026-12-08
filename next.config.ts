import type { NextConfig } from "next";

const basePath = "/sentinel-sec-lab";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath,
  images: { unoptimized: true },
  trailingSlash: true,
  // 构建期内联 basePath，组件通过 process.env.NEXT_PUBLIC_BASE_PATH 读取，
  // 避免在业务代码中硬编码部署路径。
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
