const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getAllBookings,
  getBookingById,
  cancelBooking
} = require('../contollers/bookingController');

const router = express.Router();

// POST /api/bookings - Create a new booking
router.post(
  '/',
  [
    body('vehicleId').notEmpty().withMessage('Vehicle ID is required'),
    body('fromPincode').notEmpty().withMessage('From pincode is required'),
    body('toPincode').notEmpty().withMessage('To pincode is required'),
    body('startTime').isISO8601().withMessage('Valid start time is required'),
    body('customerId').notEmpty().withMessage('Customer ID is required')
  ],
  createBooking
);

// GET /api/bookings - Get all bookings
router.get('/', getAllBookings);

// GET /api/bookings/:id - Get a specific booking
router.get('/:id', getBookingById);

// DELETE /api/bookings/:id - Cancel a booking
router.delete('/:id', cancelBooking);

module.exports = router;
