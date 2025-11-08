import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './AdminPanel.css';

const API_BASE = 'http://localhost:3001/api';

function AdminPanel({ adminToken, onLogin, onLogout, onSpaceUpdate }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!adminToken);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parkingLots, setParkingLots] = useState([]);
  const [selectedLot, setSelectedLot] = useState(null);
  const [expandedLot, setExpandedLot] = useState(null);

  useEffect(() => {
    if (isLoggedIn && adminToken) {
      fetchParkingLots();
    }
  }, [isLoggedIn, adminToken]);

  const fetchParkingLots = async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/parking-lots`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });
      setParkingLots(response.data);
    } catch (error) {
      console.error('Error fetching parking lots:', error);
      setError('Error al cargar estacionamientos');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        username,
        password
      });

      if (response.data.success && response.data.token) {
        setIsLoggedIn(true);
        onLogin(response.data.token);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setParkingLots([]);
    setSelectedLot(null);
    setExpandedLot(null);
    onLogout();
  };

  const handleSpaceStatusChange = async (spaceId, newStatus) => {
    try {
      const response = await axios.post(
        `${API_BASE}/admin/spaces/${spaceId}/status`,
        { status: newStatus },
        {
          headers: {
            'Authorization': `Bearer ${adminToken}`
          }
        }
      );

      if (response.data.success) {
        // Update local state
        const updatedLots = parkingLots.map(lot => {
          if (lot.id === response.data.parkingLot.id) {
            const updatedSpaces = lot.spaces.map(space =>
              space.id === spaceId 
                ? { ...space, status: newStatus }
                : space
            );
            return {
              ...lot,
              spaces: updatedSpaces,
              ...response.data.parkingLot
            };
          }
          return lot;
        });
        
        setParkingLots(updatedLots);
        
        // Notify parent component
        onSpaceUpdate(response.data.parkingLot.id, {
          free_count: response.data.parkingLot.free_count,
          reserved_count: response.data.parkingLot.reserved_count,
          occupied_count: response.data.parkingLot.occupied_count
        });
      }
    } catch (error) {
      console.error('Error updating space status:', error);
      setError(error.response?.data?.error || 'Error al actualizar estado');
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="admin-panel">
        <div className="admin-panel-header">
          <h2>Panel de Administración</h2>
        </div>
        <div className="admin-panel-content">
          <form onSubmit={handleLogin} className="login-form">
            <h3>Iniciar Sesión</h3>
            {error && <div className="error-message">{error}</div>}
            <div className="form-group">
              <label>Usuario:</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="admin"
              />
            </div>
            <div className="form-group">
              <label>Contraseña:</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="admin123"
              />
            </div>
            <button type="submit" disabled={loading} className="login-btn">
              {loading ? 'Iniciando...' : 'Iniciar Sesión'}
            </button>
            <div className="login-hint">
              <small>Usuario: admin / Contraseña: admin123</small>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h2>Panel de Administración</h2>
        <button onClick={handleLogout} className="logout-btn">Cerrar Sesión</button>
      </div>
      <div className="admin-panel-content">
        {error && <div className="error-message">{error}</div>}
        <div className="admin-lots-list">
          <h3>Estacionamientos</h3>
          {parkingLots.map(lot => (
            <div key={lot.id} className="admin-lot-item">
              <div 
                className="admin-lot-header"
                onClick={() => setExpandedLot(expandedLot === lot.id ? null : lot.id)}
              >
                <div>
                  <strong>{lot.name}</strong>
                  <span className="lot-availability">
                    Libres: {lot.free_count} | 
                    Reservados: {lot.reserved_count} | 
                    Ocupados: {lot.occupied_count}
                  </span>
                </div>
                <span className="expand-icon">
                  {expandedLot === lot.id ? '▼' : '▶'}
                </span>
              </div>
              
              {expandedLot === lot.id && lot.spaces && (
                <div className="admin-spaces-list">
                  {lot.spaces.map(space => (
                    <div key={space.id} className="admin-space-item">
                      <span className="space-info">
                        {space.space_number} - {space.status}
                      </span>
                      <div className="space-actions">
                        <button
                          className={`status-btn free ${space.status === 'FREE' ? 'active' : ''}`}
                          onClick={() => handleSpaceStatusChange(space.id, 'FREE')}
                        >
                          Libre
                        </button>
                        <button
                          className={`status-btn reserved ${space.status === 'RESERVED' ? 'active' : ''}`}
                          onClick={() => handleSpaceStatusChange(space.id, 'RESERVED')}
                        >
                          Reservado
                        </button>
                        <button
                          className={`status-btn occupied ${space.status === 'OCCUPIED' ? 'active' : ''}`}
                          onClick={() => handleSpaceStatusChange(space.id, 'OCCUPIED')}
                        >
                          Ocupado
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;
