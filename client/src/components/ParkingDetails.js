import React, { useState } from 'react';
import './ParkingDetails.css';

function ParkingDetails({ parking, onClose, onReservationSuccess }) {
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [reservationData, setReservationData] = useState({
    name: '',
    email: '',
    phone: '',
    startTime: '',
    endTime: ''
  });
  const [isReserving, setIsReserving] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const [reservationSuccess, setReservationSuccess] = useState(false);

  if (!parking) return null;

  const availabilityPercentage = parking.total_spaces > 0 
    ? ((parking.free_count / parking.total_spaces) * 100).toFixed(0)
    : 0;

  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    setIsReserving(true);
    setReservationError('');
    setReservationSuccess(false);

    try {
      const response = await fetch(`http://localhost:3001/api/parking-lots/${parking.id}/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reservationData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al realizar la reserva');
      }

      setReservationSuccess(true);
      setReservationData({
        name: '',
        email: '',
        phone: '',
        startTime: '',
        endTime: ''
      });

      // Update parking lot data
      if (onReservationSuccess) {
        onReservationSuccess(data.parkingLot);
      }

      // Hide form after 3 seconds
      setTimeout(() => {
        setShowReservationForm(false);
        setReservationSuccess(false);
      }, 3000);
    } catch (error) {
      setReservationError(error.message);
    } finally {
      setIsReserving(false);
    }
  };

  // Calculate default times (now and 2 hours from now)
  const getDefaultStartTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30); // Round up to next 30 minutes
    return now.toISOString().slice(0, 16);
  };

  const getDefaultEndTime = () => {
    const in2Hours = new Date();
    in2Hours.setHours(in2Hours.getHours() + 2);
    in2Hours.setMinutes(Math.ceil(in2Hours.getMinutes() / 30) * 30);
    return in2Hours.toISOString().slice(0, 16);
  };

  return (
    <div className="parking-details">
      <div className="parking-details-header">
        <h2>{parking.name}</h2>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>
      
      <div className="parking-details-content">
        <div className="detail-section">
          <h3>Ubicación</h3>
          <p className="address">{parking.address}</p>
        </div>
        
        <div className="detail-section">
          <h3>Disponibilidad</h3>
          <div className="availability-chart">
            <div className="availability-bar">
              <div 
                className="availability-fill free"
                style={{ width: `${(parking.free_count / parking.total_spaces) * 100}%` }}
              ></div>
              <div 
                className="availability-fill reserved"
                style={{ width: `${(parking.reserved_count / parking.total_spaces) * 100}%` }}
              ></div>
              <div 
                className="availability-fill occupied"
                style={{ width: `${(parking.occupied_count / parking.total_spaces) * 100}%` }}
              ></div>
            </div>
            <div className="availability-stats">
              <div className="stat-item">
                <span className="stat-label">Libres:</span>
                <span className="stat-value free">{parking.free_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Reservados:</span>
                <span className="stat-value reserved">{parking.reserved_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Ocupados:</span>
                <span className="stat-value occupied">{parking.occupied_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total:</span>
                <span className="stat-value">{parking.total_spaces}</span>
              </div>
            </div>
            <div className="availability-percentage">
              {availabilityPercentage}% disponible
            </div>
          </div>
        </div>
        
        <div className="detail-section">
          <h3>Información</h3>
          <div className="info-item">
            <span className="info-label">Horario:</span>
            <span className="info-value">{parking.opening_hours}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Tarifa por hora:</span>
            <span className="info-value price">${parking.hourly_rate.toLocaleString('es-CL')}</span>
          </div>
        </div>
        
        {parking.spaces && parking.spaces.length > 0 && (
          <div className="detail-section">
            <h3>Espacios Individuales</h3>
            <div className="spaces-grid">
              {parking.spaces.map((space) => (
                <div 
                  key={space.id} 
                  className={`space-item ${space.status.toLowerCase()}`}
                >
                  <span className="space-number">{space.space_number}</span>
                  <span className="space-status">{space.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="detail-section">
          {!showReservationForm ? (
            <button 
              className="reserve-btn"
              onClick={() => {
                setShowReservationForm(true);
                if (!reservationData.startTime) {
                  setReservationData(prev => ({
                    ...prev,
                    startTime: getDefaultStartTime(),
                    endTime: getDefaultEndTime()
                  }));
                }
              }}
              disabled={parking.free_count === 0}
            >
              {parking.free_count === 0 ? 'Sin espacios disponibles' : 'Reservar Estacionamiento'}
            </button>
          ) : (
            <div className="reservation-form">
              <h3>Reservar Estacionamiento</h3>
              
              {reservationSuccess && (
                <div className="success-message">
                  ✅ Reserva realizada exitosamente
                </div>
              )}

              {reservationError && (
                <div className="error-message-reservation">
                  {reservationError}
                </div>
              )}

              <form onSubmit={handleReservationSubmit}>
                <div className="form-group">
                  <label>Nombre completo:</label>
                  <input
                    type="text"
                    value={reservationData.name}
                    onChange={(e) => setReservationData({ ...reservationData, name: e.target.value })}
                    required
                    placeholder="Juan Pérez"
                  />
                </div>

                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email"
                    value={reservationData.email}
                    onChange={(e) => setReservationData({ ...reservationData, email: e.target.value })}
                    required
                    placeholder="juan@ejemplo.com"
                  />
                </div>

                <div className="form-group">
                  <label>Teléfono (opcional):</label>
                  <input
                    type="tel"
                    value={reservationData.phone}
                    onChange={(e) => setReservationData({ ...reservationData, phone: e.target.value })}
                    placeholder="+56 9 1234 5678"
                  />
                </div>

                <div className="form-group">
                  <label>Fecha y hora de inicio:</label>
                  <input
                    type="datetime-local"
                    value={reservationData.startTime}
                    onChange={(e) => setReservationData({ ...reservationData, startTime: e.target.value })}
                    required
                    min={new Date().toISOString().slice(0, 16)}
                  />
                </div>

                <div className="form-group">
                  <label>Fecha y hora de fin:</label>
                  <input
                    type="datetime-local"
                    value={reservationData.endTime}
                    onChange={(e) => setReservationData({ ...reservationData, endTime: e.target.value })}
                    required
                    min={reservationData.startTime || new Date().toISOString().slice(0, 16)}
                  />
                </div>

                <div className="form-actions">
                  <button 
                    type="submit" 
                    className="submit-reserve-btn"
                    disabled={isReserving || parking.free_count === 0}
                  >
                    {isReserving ? 'Reservando...' : 'Confirmar Reserva'}
                  </button>
                  <button 
                    type="button" 
                    className="cancel-reserve-btn"
                    onClick={() => {
                      setShowReservationForm(false);
                      setReservationError('');
                      setReservationSuccess(false);
                    }}
                    disabled={isReserving}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ParkingDetails;
