import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Vehicle APIs
export const addVehicle = (vehicleData) => {
  return api.post('/vehicles', vehicleData);
};

export const getAllVehicles = () => {
  return api.get('/vehicles').then(response => ({
    ...response,
    data: response.data.data || response.data // Handle both { data: [...] } and direct array
  }));
};

export const searchAvailableVehicles = (searchParams) => {
  return api.get('/vehicles/available', { params: searchParams }).then(response => ({
    ...response,
    data: response.data.data || response.data // Handle both formats
  }));
};

// Booking APIs
export const createBooking = (bookingData) => {
  return api.post('/bookings', bookingData);
};

export const getAllBookings = () => {
  return api.get('/bookings').then(response => ({
    ...response,
    data: response.data.data || response.data
  }));
};

export const getBookingById = (bookingId) => {
  return api.get(`/bookings/${bookingId}`).then(response => ({
    ...response,
    data: response.data.data || response.data
  }));
};

export const cancelBooking = (bookingId) => {
  return api.delete(`/bookings/${bookingId}`);
};

// Request interceptor for logging (optional)
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;