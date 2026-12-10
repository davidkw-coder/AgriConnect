const assert = require('node:assert/strict');
const { describe, test } = require('node:test');
const prisma = require('../config/prisma');
const categories = require('../models/categoryModel');

describe('admin category management', { concurrency: false }, () => {
  test('public category listing selects only active categories', async () => {
    const original = prisma.categories.findMany;
    prisma.categories.findMany = async ({ where }) => {
      assert.deepEqual(where, { settings: { is_active: true } });
      return [{
        category_id: 3,
        category_name: 'Vegetables',
        description: 'Fresh vegetables',
        settings: {
          slug: 'vegetables',
          is_active: true,
          parent_category_id: null,
          created_at: new Date('2026-01-01T00:00:00.000Z'),
        },
        products: [{ product_name: 'Tomatoes' }],
        _count: { products: 4 },
      }];
    };
    try {
      assert.deepEqual(await categories.listCategories({ activeOnly: true }), [{
        id: 3,
        name: 'Vegetables',
        slug: 'vegetables',
        description: 'Fresh vegetables',
        productSummary: 'Tomatoes',
        productCount: 4,
        active: true,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        parentCategoryId: null,
      }]);
    } finally {
      prisma.categories.findMany = original;
    }
  });

  test('creating a category persists its visibility and parent metadata', async () => {
    const original = prisma.$transaction;
    prisma.$transaction = async operation => operation({
      categories: {
        create: async ({ data }) => {
          assert.deepEqual(data.settings.create, {
            slug: 'fresh-vegetables',
            is_active: true,
            parent_category_id: null,
          });
          return {
            category_id: 9,
            category_name: 'Fresh Vegetables',
            description: 'Local harvests',
            settings: {
              slug: 'fresh-vegetables',
              is_active: true,
              parent_category_id: null,
              created_at: new Date('2026-01-01T00:00:00.000Z'),
            },
            products: [],
            _count: { products: 0 },
          };
        },
      },
    });
    try {
      const created = await categories.createCategory({
        name: 'Fresh Vegetables',
        slug: 'fresh-vegetables',
        description: 'Local harvests',
        active: true,
        parentCategoryId: null,
      });
      assert.equal(created.id, 9);
      assert.equal(created.slug, 'fresh-vegetables');
      assert.equal(created.productCount, 0);
    } finally {
      prisma.$transaction = original;
    }
  });

  test('a category cannot be nested under its own descendant', async () => {
    const original = prisma.$transaction;
    let updated = false;
    prisma.$transaction = async operation => operation({
      categories: {
        findUnique: async ({ where }) => {
          if (where.category_id === 1) return { category_id: 1 };
          if (where.category_id === 2) return { category_id: 2, settings: { parent_category_id: 3 } };
          if (where.category_id === 3) return { settings: { parent_category_id: 1 } };
          return null;
        },
        update: async () => { updated = true; },
      },
    });
    try {
      await assert.rejects(
        categories.updateCategory(1, {
          name: 'Vegetables',
          slug: 'vegetables',
          description: '',
          active: true,
          parentCategoryId: 2,
        }),
        error => error.status === 400,
      );
      assert.equal(updated, false);
    } finally {
      prisma.$transaction = original;
    }
  });

  test('a category with listings cannot be deleted', async () => {
    const original = prisma.$transaction;
    let deleted = false;
    prisma.$transaction = async operation => operation({
      categories: {
        findUnique: async () => ({ category_id: 3 }),
        delete: async () => { deleted = true; },
      },
      products: { count: async () => 4 },
    });
    try {
      assert.deepEqual(await categories.deleteCategory(3), {
        error: 'Categories with listings cannot be deleted. Hide the category instead.',
        productCount: 4,
      });
      assert.equal(deleted, false);
    } finally {
      prisma.$transaction = original;
    }
  });
});
