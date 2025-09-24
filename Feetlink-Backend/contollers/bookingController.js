const { validationResult } = require('express-validator');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { calculateRideDuration } = require('../utils/helpers'); // Fixed import path

// POST /api/bookings - Create a new booking
const createBooking = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array().map(err => err.msg)
      });
    }

    const { vehicleId, fromPincode, toPincode, startTime, customerId } = req.body;

    // Validate pincode difference
    if (fromPincode === toPincode) {
      return res.status(400).json({ 
        message: 'From pincode and To pincode cannot be the same' 
      });
    }

    // Step 1: Check if vehicle exists
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ 
        message: 'Vehicle not found' 
      });
    }

    // Step 2: Calculate estimated ride duration based on pincodes
    let estimatedRideDurationHours;
    try {
      estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
    } catch (error) {
      return res.status(400).json({
        message: 'Invalid pincode format'
      });
    }

    // Step 3: Calculate booking end time
    const startDate = new Date(startTime);
    const bookingEndTime = new Date(startDate.getTime() + (estimatedRideDurationHours * 60 * 60 * 1000));

    // Step 4: CRUCIAL - Re-verify vehicle availability to prevent race conditions
    // This checks for any overlapping bookings in the calculated time window
    const conflictingBooking = await Booking.findOne({
      vehicleId,
      $or: [
        // New booking starts during existing booking
        {
          startTime: { $gte: startDate, $lt: bookingEndTime }
        },
        // New booking ends during existing booking
        {
          endTime: { $gt: startDate, $lte: bookingEndTime }
        },
        // New booking completely encompasses existing booking
        {
          startTime: { $lte: startDate },
          endTime: { $gte: bookingEndTime }
        },
        // Existing booking completely encompasses new booking
        {
          startTime: { $gte: startDate },
          endTime: { $lte: bookingEndTime }
        }
      ]
    });

    // Step 5: If there's a conflict, return 409 Conflict
    if (conflictingBooking) {
      return res.status(409).json({
        message: 'Vehicle is already booked for the requested time slot',
        conflict: {
          existingBookingStart: conflictingBooking.startTime,
          existingBookingEnd: conflictingBooking.endTime,
          requestedStart: startDate,
          requestedEnd: bookingEndTime
        }
      });
    }

    // Step 6: Create the booking if no conflicts
    const booking = new Booking({
      vehicleId,
      fromPincode: fromPincode.trim(),
      toPincode: toPincode.trim(),
      startTime: startDate,
      endTime: bookingEndTime,
      customerId: customerId.trim(),
      estimatedRideDurationHours
    });

    // Save the booking
    const savedBooking = await booking.save();

    // Populate vehicle details for the response
    const populatedBooking = await Booking.findById(savedBooking._id)
      .populate('vehicleId');

    // Step 7: Return 201 Created with booking object
    res.status(201).json({
      message: 'Vehicle booked successfully!',
      data: populatedBooking
    });

  } catch (error) {
    console.error('Create booking error:', error);
    
    // Handle specific mongoose validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Booking validation failed',
        errors
      });
    }

    // Handle invalid ObjectId errors
    if (error.name === 'CastError' && error.path === '_id') {
      return res.status(400).json({
        message: 'Invalid vehicle ID format'
      });
    }

    res.status(500).json({
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// GET /api/bookings - Get all bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('vehicleId')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      message: 'Bookings retrieved successfully',
      data: bookings // Wrap in data object for consistency
    });
  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({ 
      message: 'Failed to retrieve bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// GET /api/bookings/:id - Get a specific booking
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const booking = await Booking.findById(id).populate('vehicleId');
    
    if (!booking) {
      return res.status(404).json({ 
        message: 'Booking not found' 
      });
    }
    
    res.status(200).json({
      message: 'Booking retrieved successfully',
      data: booking
    });
  } catch (error) {
    console.error('Get booking by ID error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        message: 'Invalid booking ID format'
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to retrieve booking',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// DELETE /api/bookings/:id - Cancel a booking
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the booking first
    const booking = await Booking.findById(id);
    
    if (!booking) {
      return res.status(404).json({ 
        message: 'Booking not found' 
      });
    }

    // Check if booking can be cancelled (only future bookings)
    const now = new Date();
    if (booking.startTime <= now) {
      return res.status(400).json({ 
        message: 'Cannot cancel past or ongoing bookings' 
      });
    }

    // Delete the booking
    await Booking.findByIdAndDelete(id);
    
    res.status(200).json({ 
      message: 'Booking cancelled successfully',
      data: booking
    });
    
  } catch (error) {
    console.error('Cancel booking error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        message: 'Invalid booking ID format'
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to cancel booking',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

module.exports = { 
  createBooking, 
  getAllBookings, 
  getBookingById, 
  cancelBooking 
};