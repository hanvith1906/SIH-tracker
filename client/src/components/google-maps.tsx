import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    google: any;
    initGoogleMaps: () => void;
  }
}

interface BusMarker {
  busId: string;
  name: string;
  color: string;
  latitude: number;
  longitude: number;
  isTracking: boolean;
}

interface GoogleMapsProps {
  buses: BusMarker[];
  selectedBusId?: string;
  onBusSelect?: (busId: string) => void;
}

const GOOGLE_MAPS_API_KEY = 'AIzaSyAfWEmMz9iceDRAly59KVY_QJwVA8RPGPI';

export function GoogleMaps({ buses, selectedBusId, onBusSelect }: GoogleMapsProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const markersRef = useRef<Map<string, any>>(new Map());

  useEffect(() => {
    // Load Google Maps API
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&callback=initGoogleMaps`;
      script.async = true;
      script.defer = true;

      window.initGoogleMaps = () => {
        setIsLoaded(true);
      };

      document.head.appendChild(script);
    } else {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && mapRef.current && !map) {
      const googleMap = new window.google.maps.Map(mapRef.current, {
        center: { lat: 13.0827, lng: 77.5877 }, // Bangalore coordinates
        zoom: 13,
        styles: [
          {
            featureType: "poi",
            stylers: [{ visibility: "off" }]
          }
        ]
      });
      setMap(googleMap);
    }
  }, [isLoaded, map]);

  useEffect(() => {
    if (map && buses) {
      // Clear existing markers
      markersRef.current.forEach(marker => marker.setMap(null));
      markersRef.current.clear();

      // Add new markers
      buses.forEach(bus => {
        if (bus.latitude && bus.longitude && bus.isTracking) {
          const marker = new window.google.maps.Marker({
            position: { lat: bus.latitude, lng: bus.longitude },
            map: map,
            title: `${bus.name} - ${bus.isTracking ? 'Active' : 'Not tracking'}`,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              fillColor: bus.color,
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
              scale: 10,
            }
          });

          const infoWindow = new window.google.maps.InfoWindow({
            content: `
              <div class="p-2">
                <h3 class="font-semibold">${bus.name}</h3>
                <p class="text-sm text-gray-600">Status: ${bus.isTracking ? 'Active' : 'Not tracking'}</p>
              </div>
            `
          });

          marker.addListener('click', () => {
            if (onBusSelect) {
              onBusSelect(bus.busId);
            }
            infoWindow.open(map, marker);
          });

          markersRef.current.set(bus.busId, marker);

          // Highlight selected bus
          if (selectedBusId === bus.busId) {
            marker.setIcon({
              path: window.google.maps.SymbolPath.CIRCLE,
              fillColor: bus.color,
              fillOpacity: 1,
              strokeColor: '#000000',
              strokeWeight: 4,
              scale: 12,
            });
            map.panTo({ lat: bus.latitude, lng: bus.longitude });
          }
        }
      });
    }
  }, [map, buses, selectedBusId, onBusSelect]);

  if (!isLoaded) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <i className="fas fa-map-marked-alt text-primary-foreground text-2xl"></i>
          </div>
          <h3 className="text-xl font-semibold mb-2">Loading Google Maps</h3>
          <p className="text-muted-foreground">Please wait...</p>
        </div>
      </div>
    );
  }

  return <div ref={mapRef} className="w-full h-full" data-testid="google-map" />;
}
