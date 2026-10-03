'use client';

import { useEffect, useRef } from 'react';
import maplibregl, { Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

type LatLng = { lat: number; lng: number };

interface LocationMapProps {
  center: LatLng;
  marker?: LatLng | null;
  zoom?: number;
  onPick?: (point: LatLng) => void;
}

const DEFAULT_STYLE =
  process.env.NEXT_PUBLIC_MAP_TILES_URL ?? 'https://tiles.openfreemap.org/styles/liberty';

export function LocationMap({ center, marker, zoom = 12, onPick }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: DEFAULT_STYLE,
      center: [center.lng, center.lat],
      zoom,
      attributionControl: false,
    });
    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution:
          process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ??
          '© OpenStreetMap contributors · Tiles by OpenFreeMap',
      }),
    );

    map.on('click', (e) => {
      const point = { lat: e.lngLat.lat, lng: e.lngLat.lng };
      onPickRef.current?.(point);
    });

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ center: [center.lng, center.lat], zoom, duration: 600 });
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!marker) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: '#0a7f3f' })
        .setLngLat([marker.lng, marker.lat])
        .addTo(map);
    } else {
      markerRef.current.setLngLat([marker.lng, marker.lat]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marker?.lat, marker?.lng]);

  return <div ref={containerRef} className="h-full w-full" />;
}
