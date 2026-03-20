// backend/controllers/listingController.js
const Listing = require('../models/Listing');

function list(req, res, next) {
  try {
    const { search, category, condition, city, status, minPrice, maxPrice, sort } = req.query;
    const items = Listing.findAll({ search, category, condition, city, status, minPrice, maxPrice, sort });
    res.json({ success: true, count: items.length, data: items });
  } catch (err) { next(err); }
}

function stats(req, res, next) {
  try {
    res.json({ success: true, data: Listing.getStats() });
  } catch (err) { next(err); }
}

function show(req, res, next) {
  try {
    const item = Listing.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found' });
    Listing.incrementViews(req.params.id);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
}

function create(req, res, next) {
  try {
    const { title, description, price, category, condition, city, seller_id, seller_name, seller_phone, image_url } = req.body;
    const item = Listing.create({ title, description, price, category, condition, city, seller_id, seller_name, seller_phone, image_url });
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
}

function update(req, res, next) {
  try {
    const existing = Listing.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Listing not found' });
    const item = Listing.update(req.params.id, req.body);
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
}

function remove(req, res, next) {
  try {
    const existing = Listing.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Listing not found' });
    Listing.remove(req.params.id);
    res.json({ success: true, message: 'Listing deleted' });
  } catch (err) { next(err); }
}

function myListings(req, res, next) {
  try {
    const items = Listing.findBySeller(req.params.sellerId);
    res.json({ success: true, count: items.length, data: items });
  } catch (err) { next(err); }
}

module.exports = { list, stats, show, create, update, remove, myListings };
