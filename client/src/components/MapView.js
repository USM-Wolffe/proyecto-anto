import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import './MapView.css';

// Fix for default marker icon in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom icon based on availability
function createParkingIcon(availability) {
  const { free_count, total_spaces } = availability;
  const percentage = (free_count / total_spaces) * 100;
  
  let color = '#10B981'; // Green
  if (percentage < 20) color = '#EF4444'; // Red
  else if (percentage < 50) color = '#F59E0B'; // Yellow
  
  return L.divIcon({
    className: 'custom-parking-marker',
    html: `
      <div style="
        background: linear-gradient(135deg, ${color} 0%, ${color}dd 100%);
        width: 40px;
        height: 40px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <span style="
          transform: rotate(45deg);
          color: white;
          font-weight: 700;
          font-size: 14px;
          text-shadow: 0 1px 2px rgba(0,0,0,0.3);
        ">${free_count}</span>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
}

// User location icon
const userLocationIcon = L.divIcon({
  className: 'user-location-marker',
  html: `
    <div style="
      width: 20px;
      height: 20px;
      background: #FF6B35;
      border: 4px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    "></div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

// Component to handle map events
function MapEventHandler({ onMapMove }) {
  const map = useMapEvents({
    moveend: () => {
      const bounds = map.getBounds();
      onMapMove({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest()
      });
    },
    zoomend: () => {
      const bounds = map.getBounds();
      onMapMove({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest()
      });
    }
  });

  // Initial load
  useEffect(() => {
    const bounds = map.getBounds();
    onMapMove({
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest()
    });
  }, [map, onMapMove]);

  return null;
}

// Component to center map on user location
function CenterMapOnUser({ userLocation, defaultCenter }) {
  const map = useMap();
  
  useEffect(() => {
    if (userLocation) {
      map.setView([userLocation.lat, userLocation.lng], 15);
    }
  }, [userLocation, map]);
  
  return null;
}

function MapView({ parkingLots, onMapMove, onParkingSelect, selectedParking, userLocation }) {
  const defaultCenter = [-33.0246, -71.5518]; // Centro de Viña del Mar, Chile
  const defaultZoom = 14;

  return (
    <div className="map-view">
      <MapContainer
        center={defaultCenter}
        zoom={defaultZoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapEventHandler onMapMove={onMapMove} />
        <CenterMapOnUser userLocation={userLocation} defaultCenter={defaultCenter} />
        
        {/* User location marker */}
        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={userLocationIcon}
          >
            <Popup>Tu ubicación</Popup>
          </Marker>
        )}
        
        {/* Parking lot markers */}
        {parkingLots.map((lot) => (
          <Marker
            key={lot.id}
            position={[lot.latitude, lot.longitude]}
            icon={createParkingIcon(lot)}
            eventHandlers={{
              click: () => onParkingSelect(lot)
            }}
          >
            <Popup>
              <div className="parking-popup">
                <h3>{lot.name}</h3>
                <p className="address">{lot.address}</p>
                <div className="availability-summary">
                  <span className="free">✅ {lot.free_count} Libres</span>
                  <span className="reserved">⏰ {lot.reserved_count} Reservados</span>
                  <span className="occupied">🚫 {lot.occupied_count} Ocupados</span>
                </div>
                <p className="rate">💰 ${lot.hourly_rate.toLocaleString('es-CL')}/hora</p>
                {lot.distance && (
                  <p className="distance">📍 {lot.distance < 1 ? `${Math.round(lot.distance * 1000)}m` : `${lot.distance.toFixed(1)}km`}</p>
                )}
                <button 
                  onClick={() => onParkingSelect(lot)}
                  className="details-btn"
                >
                  Ver detalles →
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default MapView;
