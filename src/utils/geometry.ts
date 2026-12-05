import { Point } from '../types';

/**
 * Calculates the area of a polygon using the Shoelace formula (Euclidean)
 * Use for images or small local map areas
 */
export function calculateArea(points: Point[]): number {
  if (points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * Calculates perimeter of a set of points
 */
export function calculatePerimeter(points: Point[], closed = true): number {
  if (points.length < 2) return 0;
  let perimeter = 0;
  const len = closed ? points.length : points.length - 1;
  for (let i = 0; i < len; i++) {
    const next = (i + 1) % points.length;
    const dx = points[next].x - points[i].x;
    const dy = points[next].y - points[i].y;
    perimeter += Math.sqrt(dx * dx + dy * dy);
  }
  return perimeter;
}

/**
 * For Maps: Calculates distance between two LatLngs using Haversine formula
 */
export function haversineDistance(p1: { lat: number; lng: number }, p2: { lat: number; lng: number }): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (p1.lat * Math.PI) / 180;
  const φ2 = (p2.lat * Math.PI) / 180;
  const Δφ = ((p2.lat - p1.lat) * Math.PI) / 180;
  const Δλ = ((p2.lng - p1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

/**
 * Spherical area of a polygon on Earth's surface
 */
export function calculateSphericalArea(points: { lat: number; lng: number }[]): number {
  if (points.length < 3) return 0;
  const radius = 6378137; // Earth's mean radius in meters
  let area = 0;

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    area += (p2.lng - p1.lng) * (2 + Math.sin(p1.lat * Math.PI / 180) + Math.sin(p2.lat * Math.PI / 180));
  }

  area = area * radius * radius / 2 * Math.PI / 180;
  return Math.abs(area);
}
