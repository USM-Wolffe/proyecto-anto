import React from 'react';
import './ParkingList.css';

function ParkingList({ parkingLots, onParkingSelect, selectedParking, onClose }) {
  const getAvailabilityColor = (freeCount, totalSpaces) => {
    const percentage = (freeCount / totalSpaces) * 100;
    if (percentage >= 50) return 'high';
    if (percentage >= 20) return 'medium';
    return 'low';
  };

  const formatDistance = (distance) => {
    if (!distance) return '';
    if (distance < 1) return `${Math.round(distance * 1000)}m`;
    return `${distance.toFixed(1)}km`;
  };

  const formatPrice = (price) => {
    return `$${price.toLocaleString('es-CL')}/hr`;
  };

  return (
    <div className="parking-list-container">
      <div className="parking-list-header">
        <h2>Estacionamientos ({parkingLots.length})</h2>
        <button className="close-list-btn" onClick={onClose}>✕</button>
      </div>
      
      <div className="parking-list-content">
        {parkingLots.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron estacionamientos</p>
          </div>
        ) : (
          parkingLots.map((lot) => {
            const availabilityColor = getAvailabilityColor(lot.free_count, lot.total_spaces);
            const isSelected = selectedParking && selectedParking.id === lot.id;
            
            return (
              <div
                key={lot.id}
                className={`parking-list-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onParkingSelect(lot)}
              >
                <div className="parking-list-item-main">
                  <div className="parking-list-item-header">
                    <h3>{lot.name}</h3>
                    <div className={`availability-badge ${availabilityColor}`}>
                      {lot.free_count} disponibles
                    </div>
                  </div>
                  
                  <p className="parking-address">{lot.address}</p>
                  
                  <div className="parking-list-item-footer">
                    <div className="parking-info-row">
                      <span className="info-item">
                        <span className="info-icon">💰</span>
                        {formatPrice(lot.hourly_rate)}
                      </span>
                      {lot.distance && (
                        <span className="info-item">
                          <span className="info-icon">📍</span>
                          {formatDistance(lot.distance)}
                        </span>
                      )}
                      <span className="info-item">
                        <span className="info-icon">🕐</span>
                        {lot.opening_hours}
                      </span>
                    </div>
                    
                    <div className="parking-availability-bar">
                      <div 
                        className="availability-bar-fill free"
                        style={{ width: `${(lot.free_count / lot.total_spaces) * 100}%` }}
                      ></div>
                      <div 
                        className="availability-bar-fill reserved"
                        style={{ width: `${(lot.reserved_count / lot.total_spaces) * 100}%` }}
                      ></div>
                      <div 
                        className="availability-bar-fill occupied"
                        style={{ width: `${(lot.occupied_count / lot.total_spaces) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <div className="parking-list-item-action">
                  <button className="view-details-btn">
                    Ver →
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default ParkingList;
