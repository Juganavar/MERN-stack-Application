import React, { useState, useEffect } from 'react';
import { searchAvailableVehicles, createBooking } from '../services/api';
import LoadingSpinner from './LoadingSpinner';

const SearchAndBook = ({ showVehicles, vehiclesLoading, vehicles }) => {
  const [searchData, setSearchData] = useState({
    capacityRequired: '',
    fromPincode: '',
    toPincode: '',
    startTime: ''
  });
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Auto-dismiss success messages after 3 seconds
  useEffect(() => {
    if (message.type === 'success' && message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000); // 3 seconds

      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleChange = (e) => {
    setSearchData({
      ...searchData,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async (e) => {
  e.preventDefault();
  setLoading(true);
  setMessage({ type: '', text: '' });
  setAvailableVehicles([]);

  const capacity = parseInt(searchData.capacityRequired);
  const fromPincode = searchData.fromPincode.trim();
  const toPincode = searchData.toPincode.trim();
  const startTimeISO = new Date(searchData.startTime).toISOString();

  // Validation before sending request
  if (isNaN(capacity) || capacity <= 0) {
    setMessage({ type: 'error', text: 'Please enter a valid capacity' });
    setLoading(false);
    return;
  }

  if (!/^\d{6}$/.test(fromPincode) || !/^\d{6}$/.test(toPincode)) {
    setMessage({ type: 'error', text: 'Please enter valid 6-digit pin codes' });
    setLoading(false);
    return;
  }

  if (fromPincode === toPincode) {
    setMessage({ type: 'error', text: 'From and To pincodes cannot be the same' });
    setLoading(false);
    return;
  }

  try {
    const response = await searchAvailableVehicles({
      capacityRequired: capacity,
      fromPincode,
      toPincode,
      startTime: startTimeISO
    });

    setAvailableVehicles(response.data);

    if (response.data.length === 0) {
      setMessage({ type: 'info', text: 'No vehicles available for the selected criteria.' });
    }
  } catch (error) {
    setMessage({ 
      type: 'error', 
      text: error.response?.data?.message || 'Failed to search vehicles' 
    });
  } finally {
    setLoading(false);
  }
};


  const handleBooking = async (vehicleId) => {
    setBookingLoading(vehicleId);
    setMessage({ type: '', text: '' });

    try {
      const bookingData = {
        vehicleId,
        fromPincode: searchData.fromPincode,
        toPincode: searchData.toPincode,
        startTime: searchData.startTime,
        customerId: 'CUSTOMER_001' // Hardcoded for simplicity
      };

      const response = await createBooking(bookingData);
      setMessage({ type: 'success', text: 'Vehicle booked successfully!' });
      
      // Remove booked vehicle from the list
      setAvailableVehicles(availableVehicles.filter(v => v._id !== vehicleId));
    } catch (error) {
      if (error.response?.status === 409) {
        setMessage({ 
          type: 'error', 
          text: 'Vehicle became unavailable. Please search again for current availability.' 
        });
      } else if (error.response?.status === 404) {
        setMessage({ 
          type: 'error', 
          text: 'Vehicle not found. Please refresh and try again.' 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: error.response?.data?.message || 'Failed to book vehicle' 
        });
      }
    } finally {
      setBookingLoading(null);
    }
  };

  const formatDateTime = (dateTimeString) => {
    const date = new Date(dateTimeString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  };

  return (
    <div className="search-and-book">
      <h2>Search & Book Vehicles</h2>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSearch} className="search-form">
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="capacityRequired">Capacity Required (KG):</label>
            <input
              type="number"
              id="capacityRequired"
              name="capacityRequired"
              value={searchData.capacityRequired}
              onChange={handleChange}
              placeholder="e.g., 500"
              min="1"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="fromPincode">From Pincode:</label>
            <input
              type="text"
              id="fromPincode"
              name="fromPincode"
              value={searchData.fromPincode}
              onChange={handleChange}
              placeholder="e.g., 560001"
              pattern="[0-9]{6}"
              title="Please enter a 6-digit pincode"
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="toPincode">To Pincode:</label>
            <input
              type="text"
              id="toPincode"
              name="toPincode"
              value={searchData.toPincode}
              onChange={handleChange}
              placeholder="e.g., 560002"
              pattern="[0-9]{6}"
              title="Please enter a 6-digit pincode"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="startTime">Start Date & Time:</label>
            <input
              type="datetime-local"
              id="startTime"
              name="startTime"
              value={searchData.startTime}
              onChange={handleChange}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
          </div>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? <LoadingSpinner /> : 'Search Availability'}
        </button>
      </form>

      {/* Search Results */}
      {availableVehicles.length > 0 && (
        <div className="search-results">
          <h3>Available Vehicles ({availableVehicles.length} found)</h3>
          <div className="vehicles-grid">
            {availableVehicles.map((vehicle) => (
              <div key={vehicle._id} className="vehicle-card available-vehicle">
                <div className="vehicle-header">
                  <h4>{vehicle.name}</h4>
                  <span className="availability-badge">Available</span>
                </div>
                <div className="vehicle-details">
                  <p><strong>Capacity:</strong> {vehicle.capacityKg.toLocaleString()} KG</p>
                  <p><strong>Tyres:</strong> {vehicle.tyres}</p>
                  <p><strong>Estimated Ride Duration:</strong> {vehicle.estimatedRideDurationHours} hours</p>
                </div>
                <div className="booking-info">
                  <p><strong>Route:</strong> {searchData.fromPincode} → {searchData.toPincode}</p>
                  <p><strong>Start Time:</strong> {formatDateTime(searchData.startTime)}</p>
                </div>
                <button 
                  className="book-button"
                  onClick={() => handleBooking(vehicle._id)}
                  disabled={bookingLoading === vehicle._id}
                >
                  {bookingLoading === vehicle._id ? <LoadingSpinner /> : 'Book Now'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fleet Vehicles Display (when showVehicles is true) */}
      
    </div>
  );
};

export default SearchAndBook;