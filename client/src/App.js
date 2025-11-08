import React, { useState, useEffect, useCallback } from 'react';
import MapView from './components/MapView';
import ParkingDetails from './components/ParkingDetails';
import AdminPanel from './components/AdminPanel';
import SearchBar from './components/SearchBar';
import ParkingList from './components/ParkingList';
import './App.css';

function App() {
  const [selectedParking, setSelectedParking] = useState(null);
  const [parkingLots, setParkingLots] = useState([]);
  const [mapBounds, setMapBounds] = useState(null);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminToken, setAdminToken] = useState(localStorage.getItem('adminToken') || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showList, setShowList] = useState(false);
  const [filters, setFilters] = useState({
    maxPrice: null,
    minAvailability: 0,
    sortBy: 'distance' // distance, price, availability
  });
  const [userLocation, setUserLocation] = useState(null);

  // Fetch parking lots by bounding box
  const fetchParkingLots = useCallback(async (bbox) => {
    try {
      const response = await fetch(`http://localhost:3001/api/parking-lots?bbox=${bbox}`);
      const data = await response.json();
      
      // Calculate distance if user location is available
      const lotsWithDistance = data.map(lot => {
        if (userLocation) {
          const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            lot.latitude, lot.longitude
          );
          return { ...lot, distance };
        }
        return { ...lot, distance: null };
      });
      
      setParkingLots(lotsWithDistance);
    } catch (error) {
      console.error('Error fetching parking lots:', error);
    }
  }, [userLocation]);

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  };

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Geolocation error:', error);
        }
      );
    }
  }, []);

  // Update parking lot availability
  const updateParkingLotAvailability = useCallback((parkingLotId, availability) => {
    setParkingLots(prev => prev.map(lot => 
      lot.id === parkingLotId 
        ? { ...lot, ...availability }
        : lot
    ));
    
    // Update selected parking if it's the one that changed
    if (selectedParking && selectedParking.id === parkingLotId) {
      setSelectedParking(prev => ({ ...prev, ...availability }));
    }
  }, [selectedParking]);

  // Setup SSE connection for real-time updates
  useEffect(() => {
    const eventSource = new EventSource('http://localhost:3001/api/stream/availability');
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        updateParkingLotAvailability(data.parkingLotId, {
          free_count: data.freeCount,
          reserved_count: data.reservedCount,
          occupied_count: data.occupiedCount
        });
      } catch (error) {
        console.error('Error parsing SSE message:', error);
      }
    };
    
    eventSource.onerror = (error) => {
      console.error('SSE error:', error);
      // EventSource will automatically reconnect
    };
    
    return () => {
      eventSource.close();
    };
  }, [updateParkingLotAvailability]);

  // Handle map bounds change
  const handleMapMove = useCallback((bounds) => {
    setMapBounds(bounds);
    const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
    fetchParkingLots(bbox);
  }, [fetchParkingLots]);

  // Handle parking lot selection
  const handleParkingSelect = async (parkingLot) => {
    try {
      const response = await fetch(`http://localhost:3001/api/parking-lots/${parkingLot.id}`);
      const fullData = await response.json();
      const parkingWithDistance = {
        ...fullData,
        distance: parkingLot.distance
      };
      setSelectedParking(parkingWithDistance);
      setShowList(false);
    } catch (error) {
      console.error('Error fetching parking details:', error);
      setSelectedParking(parkingLot);
      setShowList(false);
    }
  };

  // Handle reservation success
  const handleReservationSuccess = (updatedParkingLot) => {
    updateParkingLotAvailability(updatedParkingLot.id, {
      free_count: updatedParkingLot.free_count,
      reserved_count: updatedParkingLot.reserved_count,
      occupied_count: updatedParkingLot.occupied_count
    });
    // Refresh parking details
    handleParkingSelect(updatedParkingLot);
  };

  // Handle admin login
  const handleAdminLogin = (token) => {
    setAdminToken(token);
    localStorage.setItem('adminToken', token);
    setIsAdminMode(true);
  };

  // Handle admin logout
  const handleAdminLogout = () => {
    setAdminToken(null);
    localStorage.removeItem('adminToken');
    setIsAdminMode(false);
  };

  // Filter and sort parking lots
  const filteredParkingLots = parkingLots
    .filter(lot => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return lot.name.toLowerCase().includes(query) ||
               lot.address.toLowerCase().includes(query);
      }
      return true;
    })
    .filter(lot => {
      // Price filter
      if (filters.maxPrice && lot.hourly_rate > filters.maxPrice) {
        return false;
      }
      // Availability filter
      if (filters.minAvailability > 0) {
        const availability = (lot.free_count / lot.total_spaces) * 100;
        return availability >= filters.minAvailability;
      }
      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'distance') {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      } else if (filters.sortBy === 'price') {
        return a.hourly_rate - b.hourly_rate;
      } else if (filters.sortBy === 'availability') {
        const availA = (a.free_count / a.total_spaces) * 100;
        const availB = (b.free_count / b.total_spaces) * 100;
        return availB - availA;
      }
      return 0;
    });

  return (
    <div className="App">
      {/* Header with Search */}
      <div className="app-header">
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onShowList={() => setShowList(!showList)}
          showList={showList}
          resultCount={filteredParkingLots.length}
          filters={filters}
          onFiltersChange={setFilters}
        />
      </div>

      {/* Map View */}
      <div className={`map-container ${showList ? 'with-list' : ''}`}>
        <MapView
          parkingLots={filteredParkingLots}
          onMapMove={handleMapMove}
          onParkingSelect={handleParkingSelect}
          selectedParking={selectedParking}
          userLocation={userLocation}
        />
      </div>

      {/* Parking Details Panel (Left Side) */}
      {selectedParking && !showList && (
        <ParkingDetails
          parking={selectedParking}
          onClose={() => setSelectedParking(null)}
          onReservationSuccess={handleReservationSuccess}
        />
      )}

      {/* Parking List (Bottom Sheet) */}
      {showList && (
        <ParkingList
          parkingLots={filteredParkingLots}
          onParkingSelect={handleParkingSelect}
          selectedParking={selectedParking}
          onClose={() => setShowList(false)}
        />
      )}

      {/* Admin Toggle Button */}
      <div className="admin-toggle">
        <button 
          onClick={() => setIsAdminMode(!isAdminMode)}
          className="admin-btn"
          title="Panel de administración"
        >
          {isAdminMode ? '✕' : '⚙️'}
        </button>
      </div>

      {/* Admin Panel */}
      {isAdminMode && (
        <AdminPanel
          adminToken={adminToken}
          onLogin={handleAdminLogin}
          onLogout={handleAdminLogout}
          onSpaceUpdate={(parkingLotId, availability) => {
            updateParkingLotAvailability(parkingLotId, availability);
          }}
        />
      )}
    </div>
  );
}

export default App;
