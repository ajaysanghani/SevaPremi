import { describe, it, expect } from 'vitest';
import { haversineKm, parseLatLng, formatDistance } from './geo-distance';

describe('haversineKm', () => {
  it('returns 0 for identical points', () => {
    const p = { lat: 12.345, lng: 77.123 };
    expect(haversineKm(p, p)).toBe(0);
  });

  it('matches a known pair: Bangalore to Mumbai (~840 km)', () => {
    // Bangalore (12.9716, 77.5946) → Mumbai (19.0760, 72.8777)
    const km = haversineKm({ lat: 12.9716, lng: 77.5946 }, { lat: 19.076, lng: 72.8777 });
    expect(km).toBeGreaterThan(835);
    expect(km).toBeLessThan(850);
  });

  it('matches a known short pair: 1 degree latitude ≈ 111 km', () => {
    const km = haversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(112);
  });

  it('is symmetric (a→b equals b→a)', () => {
    const a = { lat: 28.6139, lng: 77.209 }; // New Delhi
    const b = { lat: 13.0827, lng: 80.2707 }; // Chennai
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 6);
  });
});

describe('parseLatLng', () => {
  it('parses numeric strings (the Postgres numeric default)', () => {
    expect(parseLatLng('12.345', '77.123')).toEqual({ lat: 12.345, lng: 77.123 });
  });

  it('parses native numbers', () => {
    expect(parseLatLng(12.345, 77.123)).toEqual({ lat: 12.345, lng: 77.123 });
  });

  it('returns null when either side is null', () => {
    expect(parseLatLng(null, 77.123)).toBeNull();
    expect(parseLatLng(12.345, null)).toBeNull();
    expect(parseLatLng(null, null)).toBeNull();
  });

  it('returns null when a value is not finite', () => {
    expect(parseLatLng('abc', '77.123')).toBeNull();
    expect(parseLatLng(NaN, 0)).toBeNull();
  });

  it('returns null when coords are out of range', () => {
    expect(parseLatLng(91, 0)).toBeNull(); // lat > 90
    expect(parseLatLng(-91, 0)).toBeNull(); // lat < -90
    expect(parseLatLng(0, 181)).toBeNull(); // lng > 180
    expect(parseLatLng(0, -181)).toBeNull(); // lng < -180
  });
});

describe('formatDistance', () => {
  it('shows metres under 1 km', () => {
    expect(formatDistance(0.4)).toBe('400 m');
    expect(formatDistance(0.05)).toBe('50 m');
  });

  it('shows one decimal between 1 and 10 km', () => {
    expect(formatDistance(2.456)).toBe('2.5 km');
    expect(formatDistance(9.9)).toBe('9.9 km');
  });

  it('rounds to whole km past 10', () => {
    expect(formatDistance(12.4)).toBe('12 km');
    expect(formatDistance(12.6)).toBe('13 km');
  });
});
