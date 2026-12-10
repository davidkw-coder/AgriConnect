const categoryModel = require('../models/categoryModel');

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function parseId(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw Object.assign(new Error('categoryId must be a positive integer'), { status: 400 });
  }
  return Number(value);
}

function validateCategory(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Category details are required'), { status: 400 });
  }
  const data = {};
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 100) {
      throw Object.assign(new Error('name must be between 2 and 100 characters'), { status: 400 });
    }
    data.name = body.name.trim();
  }
  if (!partial || body.slug !== undefined) {
    if (typeof body.slug !== 'string' || body.slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug)) {
      throw Object.assign(new Error('slug must contain lowercase letters, numbers, and hyphens'), { status: 400 });
    }
    data.slug = body.slug;
  }
  if (!partial || body.description !== undefined) {
    if (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 5000)) {
      throw Object.assign(new Error('description must be at most 5000 characters'), { status: 400 });
    }
    data.description = typeof body.description === 'string' ? body.description.trim() : '';
  }
  if (!partial || body.parentCategoryId !== undefined) {
    const value = body.parentCategoryId;
    if (value === '' || value === null || value === undefined) {
      data.parentCategoryId = null;
    } else {
      const parsed = typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : value;
      if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        throw Object.assign(new Error('parentCategoryId must be a positive integer or empty'), { status: 400 });
      }
      data.parentCategoryId = parsed;
    }
  }
  if (!partial || body.active !== undefined) {
    if (typeof body.active !== 'boolean') throw Object.assign(new Error('active must be a boolean'), { status: 400 });
    data.active = body.active;
  }
  return data;
}

const list = asyncHandler(async (req, res) => {
  const categories = await categoryModel.listCategories();
  return res.json({ success: true, data: { categories, uncategorizedCount: 0 } });
});

const create = asyncHandler(async (req, res) => {
  const category = await categoryModel.createCategory(validateCategory(req.body));
  return res.status(201).json({ success: true, message: 'Category created', data: { category } });
});

const update = asyncHandler(async (req, res) => {
  const category = await categoryModel.updateCategory(parseId(req.params.categoryId), validateCategory(req.body));
  if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
  return res.json({ success: true, message: 'Category updated', data: { category } });
});

const setVisibility = asyncHandler(async (req, res) => {
  if (typeof req.body?.active !== 'boolean') {
    return res.status(400).json({ success: false, message: 'active must be a boolean' });
  }
  const updated = await categoryModel.setCategoryActive(parseId(req.params.categoryId), req.body.active);
  if (!updated) return res.status(404).json({ success: false, message: 'Category not found' });
  return res.json({ success: true, message: 'Category visibility updated' });
});

const remove = asyncHandler(async (req, res) => {
  const result = await categoryModel.deleteCategory(parseId(req.params.categoryId));
  if (!result) return res.status(404).json({ success: false, message: 'Category not found' });
  if (result.error) {
    return res.status(409).json({ success: false, message: result.error, data: { productCount: result.productCount } });
  }
  return res.json({ success: true, message: 'Category deleted' });
});

module.exports = { list, create, update, setVisibility, remove };
