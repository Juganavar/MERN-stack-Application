const express = require('express');
const { 
  validateVehicle, 
  validateAvailabilitySearch, 
  handleValidationErrors, 
  validatePincodeDifference 
} = require('../middleware/validation');
const { 
  addVehicle, 
  getAllVehicles, 
  getAvailableVehicles 
} = require('../contollers/vehicleController');

const router = express.Router();

// Conditional validation middleware for single vs bulk requests
const conditionalVehicleValidation = (req, res, next) => {
  // Skip express-validator validation for bulk requests (arrays)
  if (Array.isArray(req.body)) {
    return next();
  } else {
    // Apply validation for single vehicle requests
    return validateVehicle[0](req, res, () => {
      validateVehicle[1](req, res, () => {
        validateVehicle[2](req, res, () => {
          handleValidationErrors(req, res, next);
        });
      });
    });
  }
};

// POST /api/vehicles - Add a new vehicle (single or bulk)
router.post(
  '/',
  conditionalVehicleValidation,
  addVehicle
);

// GET /api/vehicles - Get all vehicles
router.get('/', getAllVehicles);

// GET /api/vehicles/available - Find available vehicles
router.get(
  '/available',
  validateAvailabilitySearch,
  handleValidationErrors,
  validatePincodeDifference,
  getAvailableVehicles
);

module.exports = router;