import React, { useState, useEffect } from 'react';
import { getAllBookings, cancelBooking } from '../services/api';
import LoadingSpinner from './LoadingSpinner';

const BookingManagement = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cancelingBooking, setCancelingBooking] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Auto-dismiss success/error messages after 3 seconds
  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // Fetch all bookings
  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await getAllBookings();
      
      // Handle both old format (array directly) and new format (response.data)
      const bookingsData = response.data || response;
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to load bookings. Please try again.'
      });
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // Load bookings on component mount
  useEffect(() => {
    fetchBookings();
  }, []);

  // Cancel a booking
  const handleCancelBooking = async (bookingId) => {
    setCancelingBooking(bookingId);
    setMessage({ type: '', text: '' });

    try {
      const response = await cancelBooking(bookingId);
      setMessage({
        type: 'success',
        text: response.data?.message || 'Booking cancelled successfully!'
      });
      
      // Remove cancelled booking from the list
      setBookings(bookings.filter(booking => booking._id !== bookingId));
    } catch (error) {
      let errorMessage = 'Failed to cancel booking';
      
      if (error.response?.status === 404) {
        errorMessage = 'Booking not found. It may have already been cancelled.';
        // Remove the booking from UI since it doesn't exist
        setBookings(bookings.filter(booking => booking._id !== bookingId));
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Cannot cancel this booking';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      setMessage({
        type: 'error',
        text: errorMessage
      });
    } finally {
      setCancelingBooking(null);
    }
  };

  const formatDateTime = (dateTimeString) => {
    try {
      const date = new Date(dateTimeString);
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {
        hour: '2-digit', 
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const isBookingCancellable = (booking) => {
    try {
      const now = new Date();
      const startTime = new Date(booking.startTime);
      return !isNaN(startTime.getTime()) && startTime > now; // Can only cancel future bookings
    } catch (error) {
      return false;
    }
  };

  const getBookingStatus = (booking) => {
    try {
      const now = new Date();
      const startTime = new Date(booking.startTime);
      const endTime = new Date(booking.endTime);
      
      if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
        return { status: 'unknown', color: 'gray' };
      }
      
      if (now < startTime) return { status: 'upcoming', color: 'blue' };
      if (now >= startTime && now <= endTime) return { status: 'in-progress', color: 'green' };
      return { status: 'completed', color: 'gray' };
    } catch (error) {
      return { status: 'unknown', color: 'gray' };
    }
  };

  return (
    <div className="booking-management">
      <h2>Booking Management</h2>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="booking-actions">
        <button 
          onClick={fetchBookings}
          disabled={loading}
          className="refresh-button"
        >
          {loading ? <LoadingSpinner /> : '🔄 Refresh Bookings'}
        </button>
      </div>

      {loading && !bookings.length ? (
        <div className="loading-section">
          <LoadingSpinner />
          <p>Loading bookings...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="no-bookings">
          <p>No bookings found. Start by searching and booking vehicles!</p>
        </div>
      ) : (
        <div className="bookings-list">
          <h3>All Bookings ({bookings.length})</h3>
          <div className="bookings-grid">
            {bookings.map((booking) => {
              const bookingStatus = getBookingStatus(booking);
              const canCancel = isBookingCancellable(booking);
              
              return (
                <div key={booking._id} className="booking-card">
                  <div className="booking-header">
                    <h4>Booking #{booking._id.slice(-6)}</h4>
                    <span className={`booking-status status-${bookingStatus.color}`}>
                      {bookingStatus.status.replace('-', ' ').toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="booking-details">
                    {booking.vehicleId && (
                      <div className="vehicle-info">
                        <p><strong>Vehicle:</strong> {booking.vehicleId.name || 'Unknown'}</p>
                        <p><strong>Capacity:</strong> {booking.vehicleId.capacityKg?.toLocaleString() || 'Unknown'} KG</p>
                      </div>
                    )}
                    
                    <div className="trip-info">
                      <p><strong>Route:</strong> {booking.fromPincode} → {booking.toPincode}</p>
                      <p><strong>Duration:</strong> {booking.estimatedRideDurationHours || 'Unknown'} hours</p>
                      <p><strong>Customer:</strong> {booking.customerId}</p>
                    </div>
                    
                    <div className="timing-info">
                      <p><strong>Start:</strong> {formatDateTime(booking.startTime)}</p>
                      <p><strong>End:</strong> {formatDateTime(booking.endTime)}</p>
                      {booking.createdAt && (
                        <p><strong>Booked:</strong> {formatDateTime(booking.createdAt)}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="booking-actions">
                    {canCancel ? (
                      <button 
                        className="cancel-button"
                        onClick={() => handleCancelBooking(booking._id)}
                        disabled={cancelingBooking === booking._id}
                      >
                        {cancelingBooking === booking._id ? 
                          <LoadingSpinner /> : 
                          '❌ Cancel Booking'
                        }
                      </button>
                    ) : (
                      <button className="cancel-button disabled" disabled>
                        Cannot Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingManagement;