import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { FiMapPin } from 'react-icons/fi';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [19.076, 72.877]; // Mumbai
const DEFAULT_ZOOM = 13;

function LocationMarker({ position, setPosition, setAddressFromCoords }) {
  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
      // Reverse geocode
      if (setAddressFromCoords) {
        setAddressFromCoords(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return position ? <Marker position={position} /> : null;
}

const AddressMapPicker = ({ 
  value, 
  onChange, 
  label = 'Select Location on Map',
  height = '300px'
}) => {
  const [position, setPosition] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const mapRef = useRef(null);

  useEffect(() => {
    if (value?.coordinates?.coordinates) {
      setPosition([
        value.coordinates.coordinates[1],
        value.coordinates.coordinates[0]
      ]);
    }
  }, [value]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const handleSelectResult = (result) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setPosition([lat, lng]);
    setSearchResults([]);
    
    onChange({
      street: result.display_name.split(',')[0] || '',
      city: result.display_name.split(',').slice(-2)[0] || '',
      state: '',
      zipCode: '',
      coordinates: {
        type: 'Point',
        coordinates: [lng, lat]
      }
    });
  };

  const handleMapClick = (lat, lng) => {
    setPosition([lat, lng]);
    onChange((prev) => ({
      ...prev,
      coordinates: {
        type: 'Point',
        coordinates: [lng, lat]
      }
    }));
  };

  return (
    <div className="address-map-picker">
      <div className="input-group mb-md">
        <label>{label}</label>
        <form onSubmit={handleSearch} className="flex gap-sm">
          <input
            type="text"
            className="input"
            placeholder="Search for a location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        </form>
      </div>

      {searchResults.length > 0 && (
        <div className="search-results" style={{
          position: 'absolute',
          zIndex: 1000,
          background: 'white',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          maxHeight: '200px',
          overflow: 'auto',
          marginTop: '-8px'
        }}>
          {searchResults.map((result, i) => (
            <div
              key={i}
              onClick={() => handleSelectResult(result)}
              style={{
                padding: '12px',
                cursor: 'pointer',
                borderBottom: i < searchResults.length - 1 ? '1px solid var(--border-light)' : 'none'
              }}
              className="search-result-item"
            >
              {result.display_name}
            </div>
          ))}
        </div>
      )}

      <div style={{ height, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
        <MapContainer
          center={position || DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker 
            position={position} 
            setPosition={setPosition}
            setAddressFromCoords={null}
          />
        </MapContainer>
      </div>

      {position && (
        <p className="text-sm text-muted mt-sm">
          <FiMapPin style={{ display: 'inline', marginRight: '4px' }} />
          Selected: {position[0].toFixed(4)}, {position[1].toFixed(4)}
        </p>
      )}
    </div>
  );
};

export default AddressMapPicker;