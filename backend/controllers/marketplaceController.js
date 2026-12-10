const marketplace = require('../models/marketplaceModel');
const savedProducts = require('../models/savedProductModel');

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function parseId(value, label) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw Object.assign(new Error(`${label} must be a positive integer`), { status: 400 });
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw Object.assign(new Error(`${label} must be a positive integer`), { status: 400 });
  return id;
}

function pageParams(query) {
  const rawLimit = query.limit === undefined ? '20' : query.limit;
  const rawOffset = query.offset === undefined ? '0' : query.offset;
  if (typeof rawLimit !== 'string' || !/^\d+$/.test(rawLimit)) throw invalidQuery('limit must be an integer from 1 to 100');
  if (typeof rawOffset !== 'string' || !/^\d+$/.test(rawOffset)) throw invalidQuery('offset must be a non-negative integer');
  const limit = Number(rawLimit);
  const offset = Number(rawOffset);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw invalidQuery('limit must be an integer from 1 to 100');
  if (!Number.isSafeInteger(offset)) throw invalidQuery('offset must be a non-negative integer');
  return {
    limit,
    offset,
  };
}

function invalidQuery(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function optionalText(value, name, maxLength) {
  if (value === undefined) return null;
  if (typeof value !== 'string') throw invalidQuery(`${name} must be a single text value`);
  const normalized = value.trim();
  if (normalized.length > maxLength) throw invalidQuery(`${name} must be at most ${maxLength} characters`);
  return normalized || null;
}

function optionalPrice(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value)) {
    throw invalidQuery(`${name} must be a non-negative amount with at most 2 decimal places in RWF`);
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount > 9999999999.99) {
    throw invalidQuery(`${name} exceeds the supported price range`);
  }
  return amount;
}

const listProducts = asyncHandler(async (req, res) => {
  const categoryId = req.query.categoryId === undefined ? null : parseId(req.query.categoryId, 'categoryId');
  const search = optionalText(req.query.search, 'search', 150);
  const district = optionalText(req.query.district, 'district', 100);
  const minPrice = optionalPrice(req.query.minPrice, 'minPrice');
  const maxPrice = optionalPrice(req.query.maxPrice, 'maxPrice');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw invalidQuery('minPrice cannot be greater than maxPrice');
  }
  const data = await marketplace.listProducts({
    search,
    categoryId,
    district,
    minPrice,
    maxPrice,
    ...pageParams(req.query),
  });
  return res.json({ success: true, data });
});

const listCategories = asyncHandler(async (req, res) => {
  const categories = await marketplace.listCategories();
  return res.json({ success: true, data: { categories } });
});

const getProduct = asyncHandler(async (req, res) => {
  const product = await marketplace.getProduct(parseId(req.params.productId, 'productId'));
  if (!product) return res.status(404).json({ success: false, message: 'Available product not found' });
  return res.json({ success: true, data: { product } });
});

const createInquiry = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, 'productId');
  const quantity = Number(req.body?.requestedQuantity);
  if (!Number.isFinite(quantity) || quantity <= 0 || !/^\d+(?:\.\d{1,2})?$/.test(String(req.body?.requestedQuantity))) {
    return res.status(400).json({ success: false, message: 'requestedQuantity must be greater than zero with at most 2 decimal places' });
  }
  if (quantity > 9999999999.99) {
    return res.status(400).json({ success: false, message: 'requestedQuantity exceeds the supported range' });
  }
  if (req.body?.message !== undefined && (typeof req.body.message !== 'string' || req.body.message.length > 5000)) {
    return res.status(400).json({ success: false, message: 'message must be at most 5000 characters' });
  }
  const result = await marketplace.createInquiry(req.user.id, productId, quantity, req.body.message?.trim());
  if (result.error) return res.status(result.status).json({ success: false, message: result.error });
  return res.status(201).json({ success: true, message: 'Inquiry submitted successfully', data: { inquiryId: result.id, status: 'pending' } });
});

const listInquiries = asyncHandler(async (req, res) => {
  const accepted = { pending: 'pending', accepted: 'accepted', declined: 'rejected', rejected: 'rejected', closed: 'closed' };
  const requested = req.query.status ? String(req.query.status).toLowerCase() : null;
  if (requested && !accepted[requested]) return res.status(400).json({ success: false, message: 'Invalid inquiry status' });
  const data = await marketplace.listBuyerInquiries(req.user.id, { status: requested ? accepted[requested] : null, ...pageParams(req.query) });
  return res.json({ success: true, data });
});

const getInquiry = asyncHandler(async (req, res) => {
  const inquiry = await marketplace.getBuyerInquiry(req.user.id, parseId(req.params.inquiryId, 'inquiryId'));
  if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
  return res.json({ success: true, data: { inquiry } });
});

const closeInquiry = asyncHandler(async (req, res) => {
  const inquiry = await marketplace.closeBuyerInquiry(
    req.user.id,
    parseId(req.params.inquiryId, 'inquiryId'),
  );
  if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found' });
  return res.json({ success: true, message: 'Inquiry closed', data: { inquiry } });
});

const listSavedProducts = asyncHandler(async (req, res) => {
  const products = await savedProducts.listSavedProducts(req.user.id);
  return res.json({ success: true, data: { products } });
});

const saveProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, 'productId');
  const saved = await savedProducts.saveProduct(req.user.id, productId);
  if (!saved) return res.status(404).json({ success: false, message: 'Available product not found' });
  return res.status(200).json({ success: true, message: 'Product saved' });
});

const removeSavedProduct = asyncHandler(async (req, res) => {
  const productId = parseId(req.params.productId, 'productId');
  await savedProducts.removeSavedProduct(req.user.id, productId);
  return res.json({ success: true, message: 'Product removed from saved products' });
});

module.exports = {
  listProducts,
  listCategories,
  getProduct,
  createInquiry,
  closeInquiry,
  listInquiries,
  getInquiry,
  listSavedProducts,
  saveProduct,
  removeSavedProduct,
};
