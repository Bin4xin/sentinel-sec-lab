/**
 * 站点 basePath。
 *
 * 由 next.config.ts 的 `env.NEXT_PUBLIC_BASE_PATH` 在构建期内联，
 * 因此组件无需硬编码 "/sentinel-sec-lab"，
 * 更换部署路径时只需修改 next.config.ts 一处。
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** 拼接站点内的绝对资源路径（自动带上 basePath 前缀） */
export function withBasePath(path: string): string {
  if (!path.startsWith("/")) path = `/${path}`;
  return `${BASE_PATH}${path}`;
}
