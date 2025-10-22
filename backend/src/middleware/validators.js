const { check } = require('express-validator');

// Validation for user registration
exports.registerValidator = [
  check('username')
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3, max: 30 }).withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
    
  check('email')
    .isEmail().withMessage('Please include a valid email'),
    
  check('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/[0-9]/).withMessage('Password must contain at least one number')
    .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
];

// Validation for user login
exports.loginValidator = [
  check('email')
    .isEmail().withMessage('Please include a valid email'),
    
  check('password')
    .exists().withMessage('Password is required')
];

// Validation for URL shortening
exports.urlShortenValidator = [
  check('longUrl')
    .isURL().withMessage('Please include a valid URL')
    .notEmpty().withMessage('URL is required'),
    
  check('customAlias')
    .optional()
    .isLength({ min: 3, max: 20 }).withMessage('Custom alias must be between 3 and 20 characters')
    .matches(/^[a-zA-Z0-9_-]+$/).withMessage('Custom alias can only contain letters, numbers, hyphens, and underscores')
];
