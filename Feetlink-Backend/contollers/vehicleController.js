const { validationResult } = require('express-validator');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { calculateRideDuration } = require('../utils/helpers');

// POST /api/vehicles - Add a new vehicle (single or bulk)
const addVehicle = async (req, res) => {
  try {
    // Check if it's a bulk request (array) or single vehicle request
    const isBulkRequest = Array.isArray(req.body);
    
    if (isBulkRequest) {
      // Handle bulk insert
      return await handleBulkVehicleInsert(req, res);
    } else {
      // Handle single vehicle insert with validation
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: 'Validation failed',
          errors: errors.array().map(err => err.msg)
        });
      }

      const { name, capacityKg, tyres } = req.body;

      // Create new vehicle
      const vehicle = new Vehicle({
        name: name.trim(),
        capacityKg: parseInt(capacityKg),
        tyres: parseInt(tyres)
      });

      const savedVehicle = await vehicle.save();

      res.status(201).json({
        message: 'Vehicle added successfully!',
        data: savedVehicle
      });
    }
  } catch (error) {
    console.error('Add vehicle error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Validation failed',
        errors
      });
    }

    res.status(500).json({
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// Handle bulk vehicle insert
const handleBulkVehicleInsert = async (req, res) => {
  try {
    const vehicles = req.body;
    
    if (!Array.isArray(vehicles) || vehicles.length === 0) {
      return res.status(400).json({
        message: 'Request body must be a non-empty array of vehicles'
      });
    }

    // Validate each vehicle in the array
    const validationErrors = [];
    const validatedVehicles = [];

    for (let i = 0; i < vehicles.length; i++) {
      const vehicle = vehicles[i];
      const vehicleErrors = [];

      // Validate name
      if (!vehicle.name || typeof vehicle.name !== 'string' || vehicle.name.trim().length < 2 || vehicle.name.trim().length > 50) {
        vehicleErrors.push(`Vehicle ${i + 1}: Name must be between 2 and 50 characters`);
      }

      // Validate capacityKg
      if (!vehicle.capacityKg || isNaN(vehicle.capacityKg) || vehicle.capacityKg < 1 || vehicle.capacityKg > 50000) {
        vehicleErrors.push(`Vehicle ${i + 1}: Capacity must be between 1 and 50000 KG`);
      }

      // Validate tyres
      if (!vehicle.tyres || !Number.isInteger(Number(vehicle.tyres)) || vehicle.tyres < 2 || vehicle.tyres > 20) {
        vehicleErrors.push(`Vehicle ${i + 1}: Tyres must be an integer between 2 and 20`);
      }

      if (vehicleErrors.length > 0) {
        validationErrors.push(...vehicleErrors);
      } else {
        validatedVehicles.push({
          name: vehicle.name.trim(),
          capacityKg: parseInt(vehicle.capacityKg),
          tyres: parseInt(vehicle.tyres)
        });
      }
    }

    // If there are validation errors, return them
    if (validationErrors.length > 0) {
      return res.status(400).json({
        message: 'Bulk validation failed',
        errors: validationErrors
      });
    }

    // Insert all vehicles
    const savedVehicles = await Vehicle.insertMany(validatedVehicles);

    res.status(201).json({
      message: `${savedVehicles.length} vehicles added successfully!`,
      data: savedVehicles,
      summary: {
        totalInserted: savedVehicles.length,
        totalRequested: vehicles.length
      }
    });

  } catch (error) {
    console.error('Bulk vehicle insert error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Database validation failed',
        errors
      });
    }

    res.status(500).json({
      message: 'Internal server error during bulk insert',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// GET /api/vehicles - Get all vehicles
const getAllVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find().sort({ createdAt: -1 });
    
    res.status(200).json({
      message: 'Vehicles retrieved successfully',
      data: vehicles
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({
      message: 'Failed to retrieve vehicles',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

// GET /api/vehicles/available - Find available vehicles
const getAvailableVehicles = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array().map(err => err.msg)
      });
    }

    const { capacityRequired, fromPincode, toPincode, startTime } = req.query;

    // Validate pincode difference
    if (fromPincode === toPincode) {
      return res.status(400).json({
        message: 'From pincode and To pincode cannot be the same'
      });
    }

    // Calculate estimated ride duration
    let estimatedRideDurationHours;
    try {
      estimatedRideDurationHours = calculateRideDuration(fromPincode, toPincode);
    } catch (error) {
      return res.status(400).json({
        message: 'Invalid pincode format'
      });
    }

    // Calculate end time
    const startDate = new Date(startTime);
    const endDate = new Date(startDate.getTime() + (estimatedRideDurationHours * 60 * 60 * 1000));

    // Find vehicles with sufficient capacity
    const suitableVehicles = await Vehicle.find({
      capacityKg: { $gte: parseInt(capacityRequired) }
    });

    if (suitableVehicles.length === 0) {
      return res.status(200).json({
        message: 'No vehicles found with required capacity',
        data: []
      });
    }

    // Get vehicle IDs
    const vehicleIds = suitableVehicles.map(v => v._id);

    // Find conflicting bookings for these vehicles in the time window
    const conflictingBookings = await Booking.find({
      vehicleId: { $in: vehicleIds },
      $or: [
        // Existing booking starts during our time window
        {
          startTime: { $gte: startDate, $lt: endDate }
        },
        // Existing booking ends during our time window
        {
          endTime: { $gt: startDate, $lte: endDate }
        },
        // Existing booking completely encompasses our time window
        {
          startTime: { $lte: startDate },
          endTime: { $gte: endDate }
        }
      ]
    });

    // Get IDs of vehicles that are booked during the requested time
    const bookedVehicleIds = conflictingBookings.map(booking => booking.vehicleId.toString());

    // Filter out booked vehicles
    const availableVehicles = suitableVehicles.filter(vehicle => 
      !bookedVehicleIds.includes(vehicle._id.toString())
    );

    // Add estimated ride duration to each vehicle
    const vehiclesWithDuration = availableVehicles.map(vehicle => ({
      ...vehicle.toObject(),
      estimatedRideDurationHours
    }));

    res.status(200).json({
      message: `Found ${availableVehicles.length} available vehicles`,
      data: vehiclesWithDuration
    });

  } catch (error) {
    console.error('Get available vehicles error:', error);
    res.status(500).json({
      message: 'Failed to search available vehicles',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

module.exports = {
  addVehicle,
  getAllVehicles,
  getAvailableVehicles
};