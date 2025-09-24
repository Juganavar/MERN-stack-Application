const { body, query, validationResult } = require('express-validator');

// Validation middleware for adding vehicles
const validateVehicle = [
  body('name')
    .notEmpty()
    .withMessage('Vehicle name is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Vehicle name must be between 2 and 50 characters'),
  
  body('capacityKg')
    .isNumeric()
    .withMessage('Capacity must be a valid number')
    .isFloat({ min: 1, max: 50000 })
    .withMessage('Capacity must be between 1 and 50000 KG'),
  
  body('tyres')
    .isInt({ min: 2, max: 20 })
    .withMessage('Tyres must be a valid integer between 2 and 20'),
];

// Validation middleware for booking requests
const validateBooking = [
  body('vehicleId')
    .notEmpty()
    .withMessage('Vehicle ID is required')
    .isMongoId()
    .withMessage('Invalid vehicle ID format'),
  
  body('fromPincode')
    .notEmpty()
    .withMessage('From pincode is required')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('From pincode must be between 1 and 10 characters')
    .matches(/^[0-9]+$/)
    .withMessage('From pincode must contain only numbers'),
  
  body('toPincode')
    .notEmpty()
    .withMessage('To pincode is required')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('To pincode must be between 1 and 10 characters')
    .matches(/^[0-9]+$/)
    .withMessage('To pincode must contain only numbers'),
  
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid ISO 8601 date')
    .custom((value) => {
      const startTime = new Date(value);
      const now = new Date();
      if (startTime < now) {
        throw new Error('Start time cannot be in the past');
      }
      return true;
    }),
  
  body('customerId')
    .notEmpty()
    .withMessage('Customer ID is required')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Customer ID must be between 1 and 50 characters'),
];

// Validation middleware for availability search
const validateAvailabilitySearch = [
  query('capacityRequired')
    .notEmpty()
    .withMessage('Capacity required is mandatory')
    .isNumeric()
    .withMessage('Capacity required must be a valid number')
    .isFloat({ min: 1, max: 50000 })
    .withMessage('Capacity required must be between 1 and 50000 KG'),
  
  query('fromPincode')
    .notEmpty()
    .withMessage('From pincode is required')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('From pincode must be between 1 and 10 characters')
    .matches(/^[0-9]+$/)
    .withMessage('From pincode must contain only numbers'),
  
  query('toPincode')
    .notEmpty()
    .withMessage('To pincode is required')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('To pincode must be between 1 and 10 characters')
    .matches(/^[0-9]+$/)
    .withMessage('To pincode must contain only numbers'),
  
  query('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .isISO8601()
    .withMessage('Start time must be a valid ISO 8601 date')
    .custom((value) => {
      const startTime = new Date(value);
      const now = new Date();
      if (startTime < now) {
        throw new Error('Start time cannot be in the past');
      }
      return true;
    }),
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Custom validation for pincode difference
const validatePincodeDifference = (req, res, next) => {
  const { fromPincode, toPincode } = req.body || req.query;
  
  if (fromPincode && toPincode && fromPincode === toPincode) {
    return res.status(400).json({
      message: 'From pincode and To pincode cannot be the same'
    });
  }
  
  next();
};

module.exports = {
  validateVehicle,
  validateBooking,
  validateAvailabilitySearch,
  handleValidationErrors,
  validatePincodeDifference
};