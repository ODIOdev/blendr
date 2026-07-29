"use client";

import { useMemo, useState } from "react";
import { MapPin, Navigation, ExternalLink, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GoogleMapsCardProps = {
  query?: string;
  lat?: number;
  lng?: number;
  title?: string;
  description?: string;
  className?: string;
  height?: number;
};

function openMapsUrl(params: {
  query: string;
  lat?: number;
  lng?: number;
}) {
  if (params.lat != null && params.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${params.lat}%2C${params.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(params.query)}`;
}

/** Reliable keyless map (OpenStreetMap). Used when no Google Embed API key. */
function osmEmbedSrc(lat: number, lng: number, zoom = 12) {
  const d = 0.08;
  const bbox = `${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
}

function googleEmbedSrc(params: {
  query: string;
  lat?: number;
  lng?: number;
  apiKey: string;
}) {
  const q = encodeURIComponent(params.query);
  if (params.lat != null && params.lng != null) {
    return `https://www.google.com/maps/embed/v1/view?key=${params.apiKey}&center=${params.lat},${params.lng}&zoom=13&maptype=roadmap`;
  }
  return `https://www.google.com/maps/embed/v1/search?key=${params.apiKey}&q=${q}&zoom=13`;
}

export function GoogleMapsCard({
  query = "beauty salon near me",
  lat: initialLat = 40.758,
  lng: initialLng = -73.9855,
  title = "Studios near you",
  description = "Explore barbers, stylists, and wellness pros on the map.",
  className,
  height = 360,
}: GoogleMapsCardProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  const [coords, setCoords] = useState({ lat: initialLat, lng: initialLng });
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const src = useMemo(() => {
    if (apiKey) {
      return googleEmbedSrc({
        query,
        lat: coords.lat,
        lng: coords.lng,
        apiKey,
      });
    }
    return osmEmbedSrc(coords.lat, coords.lng);
  }, [apiKey, query, coords.lat, coords.lng]);

  const openUrl = openMapsUrl({
    query,
    lat: coords.lat,
    lng: coords.lng,
  });

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocateError("Location is not supported in this browser.");
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocateError("Couldn’t get your location. Check browser permissions.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <article
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(7,19,38,0.04)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          {locateError ? (
            <p className="mt-2 text-xs text-danger">{locateError}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 gap-2"
            onClick={useMyLocation}
            disabled={locating}
          >
            <LocateFixed className="h-4 w-4" />
            {locating ? "Locating…" : "Near me"}
          </Button>
          <Button asChild variant="outline" className="min-h-11 gap-2">
            <a href={openUrl} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" />
              Open in Maps
              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </a>
          </Button>
        </div>
      </div>

      <div className="relative w-full bg-[#e8eef5]" style={{ height }}>
        <iframe
          title={title}
          src={src}
          className="absolute inset-0 h-full w-full border-0"
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium shadow-sm">
          <span className="h-2 w-2 rounded-full bg-[var(--highlight)]" />
          {apiKey ? "Google Maps" : "Map preview"} · Blendr Explore
        </div>
      </div>
    </article>
  );
}
