"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface GeoLocation {
  lat: number;
  lng: number;
  city: string;
}

interface UseGeolocationReturn {
  location: GeoLocation;
  loading: boolean;
  error: string | null;
  requestLocation: () => void;
}

// Default location: Smithtown, NY
const DEFAULT_LOCATION: GeoLocation = {
  lat: 40.8557,
  lng: -73.2007,
  city: "Smithtown",
};

export function useGeolocation(): UseGeolocationReturn {
  // Use ref to track the actual location and only update state when values change
  const locationRef = useRef<GeoLocation>(DEFAULT_LOCATION);
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_LOCATION);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLocation = useCallback((newLoc: GeoLocation) => {
    const prev = locationRef.current;
    // Only update state if values actually changed
    if (prev.lat !== newLoc.lat || prev.lng !== newLoc.lng || prev.city !== newLoc.city) {
      locationRef.current = newLoc;
      setLocation(newLoc);
    }
  }, []);

  const requestLocation = useCallback(() => {
    // For demo: use default SF location where seed data is located.
    // In production, this would use navigator.geolocation.
    updateLocation(DEFAULT_LOCATION);
  }, [updateLocation]);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return { location, loading, error, requestLocation };
}
