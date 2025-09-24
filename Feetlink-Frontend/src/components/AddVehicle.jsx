import React, { useState, useEffect } from 'react';
import { addVehicle } from '../services/api';
import LoadingSpinner from './LoadingSpinner';

const AddVehicle = ({ onVehicleAdded, showVehicles, vehiclesLoading, vehicles }) => {
  const [formData, setFormData] = useState({
    name: '',
    capacityKg: '',
    tyres: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Auto-hide success message after 3 seconds
  useEffect(() => {
    if (message.type === 'success' && message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000);

      return () => clearTimeout(timer); // Cleanup on unmount or message change
    }
  }, [message.type, message.text]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Validate form data before sending
      if (!formData.name.trim()) {
        throw new Error('Vehicle name is required');
      }
      if (!formData.capacityKg || formData.capacityKg <= 0) {
        throw new Error('Valid capacity is required');
      }
      if (!formData.tyres || formData.tyres < 2) {
        throw new Error('Number of tyres must be at least 2');
      }

      const response = await addVehicle({
        name: formData.name.trim(),
        capacityKg: parseInt(formData.capacityKg),
        tyres: parseInt(formData.tyres)
      });

      // Handle both response formats
      const successMessage = response.data?.message || 'Vehicle added successfully!';
      setMessage({ type: 'success', text: successMessage });
      setFormData({ name: '', capacityKg: '', tyres: '' });
      
      // Call parent function to refresh vehicle list
      if (onVehicleAdded) {
        onVehicleAdded();
      }
    } catch (error) {
      console.error('Add vehicle error:', error);
      
      let errorMessage = 'Failed to add vehicle';
      
      if (error.response?.data) {
        // Handle backend validation errors
        if (error.response.data.errors && Array.isArray(error.response.data.errors)) {
          errorMessage = error.response.data.errors.join(', ');
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message;
        }
      } else if (error.message) {
        // Handle frontend validation errors
        errorMessage = error.message;
      }
      
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  };

  return (
    <div className="add-vehicle">
      <h2>Add New Vehicle</h2>
      
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="vehicle-form">
        <div className="form-group">
          <label htmlFor="name">Vehicle Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., Heavy Truck A1"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="capacityKg">Capacity (KG):</label>
          <input
            type="number"
            id="capacityKg"
            name="capacityKg"
            value={formData.capacityKg}
            onChange={handleChange}
            placeholder="e.g., 5000"
            min="1"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tyres">Number of Tyres:</label>
          <input
            type="number"
            id="tyres"
            name="tyres"
            value={formData.tyres}
            onChange={handleChange}
            placeholder="e.g., 10"
            min="2"
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? <LoadingSpinner /> : 'Add Vehicle'}
        </button>
      </form>

      {/* Vehicle List Display (only when showVehicles is true) */}
      
    </div>
  );
};

export default AddVehicle;