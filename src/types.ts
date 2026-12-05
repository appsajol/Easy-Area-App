export interface Point {
  x: number;
  y: number;
  lat?: number;
  lng?: number;
}

export interface MeasurementLayer {
  id: string;
  name: string;
  points: { lat: number; lng: number }[];
  area: number;
}

export interface Measurement {
  id: string;
  points: { lat: number; lng: number }[];
  layers?: MeasurementLayer[];
  title: string;
  area: number;
  perimeter: number;
  unit: string;
  perimeterUnit: string;
  timestamp: number;
  mode: 'map' | 'image';
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  pixelsPerFoot?: number;
  mapCenter?: { lat: number; lng: number };
  mapZoom?: number;
}

export type AppMode = 'map' | 'image' | 'saved' | 'converter' | 'settings' | 'geometric';

export interface AreaUnit {
  id: string;
  name: string;
  symbol: string;
  factor: number; // to Sq Meters
  category: 'standard' | 'indian';
  region?: string;
}

export interface DistanceUnit {
  id: string;
  name: string;
  symbol: string;
  factor: number; // to Meters
}

export interface UploadedMap {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
  timestamp: number;
  userId: string;
  isDefault?: boolean;
}
