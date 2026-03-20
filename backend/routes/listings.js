// backend/routes/listings.js
const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const ctrl = require('../controllers/listingController');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ success: false, errors: errors.array() });
  }
  next();
};

// GET /api/listings/stats
router.get('/stats', ctrl.stats);

// GET /api/listings/seller/:sellerId
router.get('/seller/:sellerId', ctrl.myListings);

// GET /api/listings
router.get('/', [
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
], validate, ctrl.list);

// GET /api/listings/:id
router.get('/:id', [param('id').isInt({ min: 1 })], validate, ctrl.show);

// POST /api/listings
router.post('/', [
  body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 chars'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10–1000 chars'),
  body('price').isFloat({ min: 1 }).withMessage('Price must be > 0'),
  body('category').isIn(['electronics','furniture','clothing','vehicles','books','sports','other']),
  body('condition').isIn(['new','like_new','good','fair','poor']),
  body('city').trim().isLength({ min: 2, max: 60 }),
  body('seller_id').trim().notEmpty(),
  body('seller_name').trim().isLength({ min: 2, max: 80 }),
  body('seller_phone').optional().isMobilePhone('any'),
  body('image_url').optional().isURL(),
], validate, ctrl.create);

// PUT /api/listings/:id
router.put('/:id', [
  param('id').isInt({ min: 1 }),
  body('price').optional().isFloat({ min: 1 }),
  body('status').optional().isIn(['available', 'sold']),
  body('category').optional().isIn(['electronics','furniture','clothing','vehicles','books','sports','other']),
  body('condition').optional().isIn(['new','like_new','good','fair','poor']),
  body('image_url').optional().isURL(),
], validate, ctrl.update);

// DELETE /api/listings/:id
router.delete('/:id', [param('id').isInt({ min: 1 })], validate, ctrl.remove);

module.exports = router;
