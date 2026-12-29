import { env } from '../config/env.js';

/**
 * Builds an absolute URL for a server path. Uses PUBLIC_BASE_URL when configured,
 * otherwise derives it from the incoming request (works behind proxies thanks to `trust proxy`).
 */
export function publicUrl(req, pathname) {
  const base = env.publicBaseUrl ?? `${req.protocol}://${req.get('host')}`;
  return `${base}${pathname}`;
}
