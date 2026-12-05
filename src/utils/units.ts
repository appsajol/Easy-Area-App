import { AreaUnit, DistanceUnit } from '../types';

export const AREA_UNITS: AreaUnit[] = [
  { id: 'shotok', name: 'Shotok', symbol: 'shotok', factor: 40.4686, category: 'indian', region: 'Bangladesh & West Bengal (435.6 sqft)' },
  { id: 'sqm', name: 'Sq Meter', symbol: 'm²', factor: 1, category: 'standard' },
  { id: 'sqft', name: 'Sq Foot', symbol: 'ft²', factor: 0.092903, category: 'standard' },
  { id: 'sqyd', name: 'Sq Yard', symbol: 'yd²', factor: 0.836127, category: 'standard' },
  { id: 'acre', name: 'Acre', symbol: 'ac', factor: 4046.86, category: 'standard' },
  { id: 'hec', name: 'Hectare', symbol: 'ha', factor: 10000, category: 'standard' },
  { id: 'bigha_ben', name: 'Bigha', symbol: 'bigha', factor: 1337.8, category: 'indian', region: 'Assam & West Bengal (1600 sqyd)' },
  { id: 'bigha_guj', name: 'Bigha', symbol: 'bigha', factor: 1618.7, category: 'indian', region: 'Gujarat & Rajasthan (17424 sqft)' },
  { id: 'bigha_up', name: 'Bigha-Pucca', symbol: 'bigha', factor: 2529.3, category: 'indian', region: 'Bihar, UP, Punjab (3025 sqyd)' },
  { id: 'biswa_up', name: 'Biswa', symbol: 'biswa', factor: 126.46, category: 'indian', region: 'UP/Punjab (1/20 Bigha)' },
  { id: 'guntha', name: 'Guntha', symbol: 'guntha', factor: 101.17, category: 'indian', region: 'Maharashtra/Karnataka (121 sqyd)' },
  { id: 'katha', name: 'Katha', symbol: 'katha', factor: 66.89, category: 'indian', region: 'Bangladesh/West Bengal (720 sqft)' },
];

export const DISTANCE_UNITS: DistanceUnit[] = [
  { id: 'm', name: 'Meter', symbol: 'm', factor: 1 },
  { id: 'ft', name: 'Foot', symbol: 'ft', factor: 0.3048 },
  { id: 'km', name: 'Kilometer', symbol: 'km', factor: 1000 },
  { id: 'mi', name: 'Mile', symbol: 'mi', factor: 1609.34 },
];

export function convertArea(value: number, fromUnitId: string, toUnitId: string): number {
  const from = AREA_UNITS.find(u => u.id === fromUnitId);
  const to = AREA_UNITS.find(u => u.id === toUnitId);
  if (!from || !to) return value;
  // Convert to sqm then to target
  const inSqm = value * from.factor;
  return inSqm / to.factor;
}

export function convertDistance(value: number, fromUnitId: string, toUnitId: string): number {
  const from = DISTANCE_UNITS.find(u => u.id === fromUnitId);
  const to = DISTANCE_UNITS.find(u => u.id === toUnitId);
  if (!from || !to) return value;
  const inMeters = value * from.factor;
  return inMeters / to.factor;
}
