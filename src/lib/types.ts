export type Camera = {
  id: string;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  direction: string;
  status: 'Active' | 'Under Maintenance' | 'Unavailable' | 'Status unverified';
  imageUrl: string;
  description?: string;
  group?: string;
  highway?: string;
};
