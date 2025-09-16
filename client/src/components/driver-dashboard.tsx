import { useState, useEffect } from 'react';
import { websocketManager } from '@/lib/websocket';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface DriverDashboardProps {
  driver: {
    id: string;
    name: string;
    busId: string;
    route: string;
  };
  token: string;
  onLogout: () => void;
}

export function DriverDashboard({ driver, token, onLogout }: DriverDashboardProps) {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<GeolocationCoordinates | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Connect to WebSocket with authentication
    websocketManager.connect(token);

    const handleAuthenticated = (data: any) => {
      console.log('Driver authenticated for bus:', data.busId);
    };

    const handleAuthError = (data: any) => {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: data.message,
      });
    };

    websocketManager.on('authenticated', handleAuthenticated);
    websocketManager.on('auth_error', handleAuthError);

    return () => {
      websocketManager.off('authenticated', handleAuthenticated);
      websocketManager.off('auth_error', handleAuthError);
    };
  }, [token, toast]);

  const startTracking = () => {
    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: "Geolocation Error",
        description: "Geolocation is not supported by this browser.",
      });
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 1000,
    };

    const successCallback = (position: GeolocationPosition) => {
      const { latitude, longitude } = position.coords;
      setCurrentLocation(position.coords);
      setLastUpdate(new Date());
      
      // Send location to WebSocket
      websocketManager.startTracking(latitude, longitude);
    };

    const errorCallback = (error: GeolocationPositionError) => {
      console.error('Geolocation error:', error);
      toast({
        variant: "destructive",
        title: "Location Error",
        description: "Failed to get current location. Please check your permissions.",
      });
    };

    const id = navigator.geolocation.watchPosition(successCallback, errorCallback, options);
    setWatchId(id);
    setIsTracking(true);

    toast({
      title: "Tracking Started",
      description: "Your bus location is now being tracked.",
    });
  };

  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    
    setIsTracking(false);
    websocketManager.stopTracking();
    
    toast({
      title: "Tracking Stopped",
      description: "Your bus is no longer being tracked.",
    });
  };

  const refreshLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: "destructive",
        title: "Geolocation Error",
        description: "Geolocation is not supported by this browser.",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation(position.coords);
        setLastUpdate(new Date());
        
        if (isTracking) {
          websocketManager.startTracking(position.coords.latitude, position.coords.longitude);
        }
        
        toast({
          title: "Location Updated",
          description: "Current location has been refreshed.",
        });
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast({
          variant: "destructive",
          title: "Location Error",
          description: "Failed to get current location.",
        });
      }
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <div className="max-w-4xl mx-auto p-6">
        
        {/* Driver Info Card */}
        <Card className="border border-border p-6 mb-6" data-testid="card-driver-info">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                <i className="fas fa-user text-primary-foreground"></i>
              </div>
              <div>
                <h2 className="text-xl font-semibold" data-testid="text-driver-name">{driver.name}</h2>
                <p className="text-muted-foreground">
                  Bus ID: <span data-testid="text-bus-id">{driver.busId.toUpperCase()}</span> • Route: <span data-testid="text-route">{driver.route}</span>
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={onLogout}
              data-testid="button-logout"
            >
              <i className="fas fa-sign-out-alt mr-2"></i>Logout
            </Button>
          </div>
        </Card>

        {/* Tracking Controls */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          
          {/* Tracking Status */}
          <Card data-testid="card-tracking-status">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Tracking Status</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Current Status:</span>
                  <span 
                    className={`px-3 py-1 text-sm rounded-full ${
                      isTracking 
                        ? 'bg-accent text-accent-foreground' 
                        : 'bg-muted text-muted-foreground'
                    }`}
                    data-testid="status-tracking"
                  >
                    {isTracking ? 'Active' : 'Stopped'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Last Update:</span>
                  <span data-testid="text-last-update">
                    {lastUpdate ? lastUpdate.toLocaleTimeString() : 'Never'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Accuracy:</span>
                  <span data-testid="text-accuracy">
                    {currentLocation ? `±${currentLocation.accuracy?.toFixed(0)} meters` : 'N/A'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Controls */}
          <Card data-testid="card-controls">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Controls</h3>
              <div className="space-y-4">
                {!isTracking ? (
                  <Button 
                    onClick={startTracking}
                    className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                    data-testid="button-start-tracking"
                  >
                    <i className="fas fa-play mr-2"></i>Start Tracking
                  </Button>
                ) : (
                  <Button 
                    onClick={stopTracking}
                    className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    data-testid="button-stop-tracking"
                  >
                    <i className="fas fa-stop mr-2"></i>Stop Tracking
                  </Button>
                )}
                <Button 
                  variant="outline"
                  onClick={refreshLocation}
                  className="w-full"
                  data-testid="button-refresh-location"
                >
                  <i className="fas fa-sync-alt mr-2"></i>Refresh Location
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Location Info */}
        <Card data-testid="card-location-info">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Location Information</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-2">Current Coordinates</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Latitude:</span>
                    <span data-testid="text-current-lat">
                      {currentLocation ? `${currentLocation.latitude.toFixed(6)}° N` : 'Not available'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Longitude:</span>
                    <span data-testid="text-current-lng">
                      {currentLocation ? `${currentLocation.longitude.toFixed(6)}° E` : 'Not available'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Altitude:</span>
                    <span data-testid="text-altitude">
                      {currentLocation?.altitude ? `${currentLocation.altitude.toFixed(0)} meters` : 'Not available'}
                    </span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Additional Info</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Speed:</span>
                    <span data-testid="text-speed">
                      {currentLocation?.speed ? `${(currentLocation.speed * 3.6).toFixed(1)} km/h` : 'Not available'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Heading:</span>
                    <span data-testid="text-heading">
                      {currentLocation?.heading ? `${currentLocation.heading.toFixed(0)}°` : 'Not available'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <span className={isTracking ? 'text-accent' : 'text-muted-foreground'} data-testid="text-gps-status">
                      {isTracking ? 'GPS Active' : 'GPS Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
