import React, { useState } from 'react';
import './SearchBar.css';

function SearchBar({ searchQuery, onSearchChange, onShowList, showList, resultCount, filters, onFiltersChange }) {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div className="search-bar-container">
      <div className="search-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Buscar estacionamiento..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button 
              className="clear-search"
              onClick={() => onSearchChange('')}
            >
              ✕
            </button>
          )}
        </div>
        
        <div className="search-actions">
          <button 
            className={`list-toggle-btn ${showList ? 'active' : ''}`}
            onClick={onShowList}
            title="Ver lista"
          >
            <span>📋</span>
            {resultCount > 0 && <span className="result-count">{resultCount}</span>}
          </button>
          
          <button 
            className={`filter-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
            title="Filtros"
          >
            <span>⚙️</span>
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filter-group">
            <label>Ordenar por:</label>
            <select 
              value={filters.sortBy}
              onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value })}
              className="filter-select"
            >
              <option value="distance">Distancia</option>
              <option value="price">Precio</option>
              <option value="availability">Disponibilidad</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Precio máximo (por hora):</label>
            <input
              type="number"
              className="filter-input"
              placeholder="Sin límite"
              value={filters.maxPrice || ''}
              onChange={(e) => onFiltersChange({ 
                ...filters, 
                maxPrice: e.target.value ? parseFloat(e.target.value) : null 
              })}
            />
          </div>

          <div className="filter-group">
            <label>Disponibilidad mínima (%):</label>
            <input
              type="number"
              className="filter-input"
              min="0"
              max="100"
              placeholder="0%"
              value={filters.minAvailability || ''}
              onChange={(e) => onFiltersChange({ 
                ...filters, 
                minAvailability: e.target.value ? parseInt(e.target.value) : 0 
              })}
            />
          </div>

          <button 
            className="clear-filters-btn"
            onClick={() => {
              onFiltersChange({
                maxPrice: null,
                minAvailability: 0,
                sortBy: 'distance'
              });
              setShowFilters(false);
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}

export default SearchBar;
