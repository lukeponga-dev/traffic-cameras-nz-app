import type { Camera } from './types';

// NZTA documents REST v4 as its current traffic and travel interface.
export const NZTA_CAMERA_FEED = 'https://trafficnz.info/service/traffic/rest/4/cameras/all';

export function cameraImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value, 'https://trafficnz.info');
    if (url.protocol !== 'https:' || !['trafficnz.info', 'www.trafficnz.info'].includes(url.hostname)
      || url.port || url.username || url.password || !/^\/camera\/\d+\.jpg$/i.test(url.pathname)) return null;
    return 'https://trafficnz.info' + url.pathname;
  } catch { return null; }
}

export function parseCameraFeed(payload: unknown): Camera[] {
  const response = (payload as {response?: {camera?: unknown}})?.response;
  if (!Array.isArray(response?.camera)) throw new Error('Invalid NZTA camera response');
  const cameras = new Map<string, Camera>();
  for (const entry of response.camera) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, name, region, latitude, longitude, direction, offline, underMaintenance, imageUrl, description, highway, group } = entry;
    if (!/^\d+$/.test(String(id)) || typeof name !== 'string' || !name.trim()
      || typeof region?.name !== 'string' || !Number.isFinite(latitude) || !Number.isFinite(longitude)
      || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
    const isUnavailable = offline === true || offline === 'true' || underMaintenance === true || underMaintenance === 'true';
    const url = cameraImageUrl(imageUrl);
    cameras.set(String(id), {
      id: String(id), name: name.trim(), region: region.name, latitude, longitude,
      direction: typeof direction === 'string' ? direction : 'N/A',
      status: isUnavailable ? 'Under Maintenance' : url ? 'Active' : 'Unavailable',
      imageUrl: url ?? '',
      description: typeof description === 'string' ? description : undefined,
      highway: typeof highway === 'string' ? highway : undefined,
      group: typeof group === 'string' ? group : undefined,
    });
  }
  if (!cameras.size) throw new Error('Empty NZTA camera catalogue');
  return [...cameras.values()];
}
