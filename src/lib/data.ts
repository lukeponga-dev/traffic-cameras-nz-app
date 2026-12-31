import { cache } from 'react';
import type { Camera } from './types';
import { NZTA_CAMERA_FEED, parseCameraFeed } from './camera-feed';
import fallback from './camera-snapshot.json';
import legacy from '../../LiveCamerasNZTA_Public_View_-6147078836172911308.json';

// Keep saved legacy IDs navigable without representing retired cameras as active.
function unavailableLegacyCameras(current: Camera[]): Camera[] {
  const ids = new Set(current.map(c => c.id));
  return legacy.features.flatMap(feature => {
    const { properties: c, geometry } = feature;
    const [longitude, latitude] = geometry.coordinates;
    const id = String(c.id);
    if (ids.has(id) || !c.name || !c.region?.name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    return [{
      id, name: c.name, region: c.region.name, latitude, longitude,
      direction: c.direction || 'N/A', status: 'Unavailable' as const,
      imageUrl: '', description: c.description || undefined, highway: c.highway || undefined,
    }];
  });
}

// Revalidate the catalogue every five minutes; the committed provider snapshot
// keeps the map usable during outages, but its status is explicitly stale.
export const getCameraCatalogue = cache(async () => {
  try {
    const response = await fetch(NZTA_CAMERA_FEED, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('NZTA HTTP ' + response.status);
    return { cameras: parseCameraFeed(await response.json()), stale: false };
  } catch (error) {
    console.warn('Using fallback camera catalogue', error instanceof Error ? error.message : 'unknown error');
    return { cameras: parseCameraFeed(fallback).map(c => ({ ...c, status: 'Status unverified' as const })), stale: true };
  }
});

export async function getFavoriteCatalogue() {
  const catalogue = await getCameraCatalogue();
  return { ...catalogue, cameras: [...catalogue.cameras, ...unavailableLegacyCameras(catalogue.cameras)] };
}

export async function getCameraById(id: string): Promise<Camera | undefined> {
  const { cameras } = await getFavoriteCatalogue();
  return cameras.find(camera => camera.id === id);
}
