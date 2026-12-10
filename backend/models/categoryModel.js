const prisma = require('../config/prisma');

const categoryInclude = {
  settings: true,
  products: {
    select: { product_name: true },
    orderBy: { created_at: 'desc' },
    take: 3,
  },
  _count: { select: { products: true } },
};

function mapCategory(category) {
  const productNames = category.products.map((product) => product.product_name);
  return {
    id: category.category_id,
    name: category.category_name,
    slug: category.settings?.slug ?? `category-${category.category_id}`,
    description: category.description ?? '',
    productSummary: productNames.length
      ? productNames.join(', ')
      : category._count.products ? `${category._count.products} listings` : 'No products yet',
    productCount: category._count.products,
    active: category.settings?.is_active ?? true,
    createdAt: category.settings?.created_at ?? null,
    parentCategoryId: category.settings?.parent_category_id ?? null,
  };
}

function normalizeDatabaseError(error) {
  if (error?.code === 'P2002') {
    throw Object.assign(new Error('A category with this name or URL slug already exists'), { status: 409 });
  }
  if (error?.code === 'P2003') {
    throw Object.assign(new Error('The selected parent category no longer exists'), { status: 409 });
  }
  throw error;
}

async function listCategories({ activeOnly = false } = {}) {
  const rows = await prisma.categories.findMany({
    where: activeOnly ? { settings: { is_active: true } } : undefined,
    include: categoryInclude,
    orderBy: { category_name: 'asc' },
  });
  return rows.map(mapCategory);
}

async function parentExists(client, parentCategoryId, categoryId) {
  if (parentCategoryId === null) return true;
  if (parentCategoryId === categoryId) {
    throw Object.assign(new Error('A category cannot be its own parent'), { status: 400 });
  }
  let parent = await client.categories.findUnique({
    where: { category_id: parentCategoryId },
    select: { category_id: true, settings: { select: { parent_category_id: true } } },
  });
  if (!parent) throw Object.assign(new Error('Parent category not found'), { status: 404 });
  let ancestorId = parent.settings?.parent_category_id;
  const visited = new Set([parentCategoryId]);
  while (ancestorId !== null && ancestorId !== undefined) {
    if (ancestorId === categoryId) {
      throw Object.assign(new Error('A category cannot be nested under one of its descendants'), { status: 400 });
    }
    if (visited.has(ancestorId)) {
      throw Object.assign(new Error('The selected parent category has an invalid hierarchy'), { status: 409 });
    }
    visited.add(ancestorId);
    parent = await client.categories.findUnique({
      where: { category_id: ancestorId },
      select: { settings: { select: { parent_category_id: true } } },
    });
    ancestorId = parent?.settings?.parent_category_id;
  }
  return true;
}

async function createCategory(data) {
  try {
    return await prisma.$transaction(async (tx) => {
      await parentExists(tx, data.parentCategoryId);
      const category = await tx.categories.create({
        data: {
          category_name: data.name,
          description: data.description || null,
          settings: {
            create: {
              slug: data.slug,
              is_active: data.active,
              parent_category_id: data.parentCategoryId,
            },
          },
        },
        include: categoryInclude,
      });
      return mapCategory(category);
    }, { isolationLevel: 'Serializable' });
  } catch (error) {
    normalizeDatabaseError(error);
  }
}

async function updateCategory(categoryId, data) {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.categories.findUnique({
        where: { category_id: categoryId },
        select: { category_id: true },
      });
      if (!existing) return null;
      await parentExists(tx, data.parentCategoryId, categoryId);
      const category = await tx.categories.update({
        where: { category_id: categoryId },
        data: {
          category_name: data.name,
          description: data.description || null,
          settings: {
            upsert: {
              create: {
                slug: data.slug,
                is_active: data.active,
                parent_category_id: data.parentCategoryId,
              },
              update: {
                slug: data.slug,
                is_active: data.active,
                parent_category_id: data.parentCategoryId,
              },
            },
          },
        },
        include: categoryInclude,
      });
      return mapCategory(category);
    }, { isolationLevel: 'Serializable' });
  } catch (error) {
    normalizeDatabaseError(error);
  }
}

async function setCategoryActive(categoryId, active) {
  const existing = await prisma.categories.findUnique({
    where: { category_id: categoryId },
    select: { category_id: true, settings: { select: { slug: true } } },
  });
  if (!existing) return null;
  await prisma.category_settings.upsert({
    where: { category_id: categoryId },
    create: { category_id: categoryId, slug: `category-${categoryId}`, is_active: active },
    update: { is_active: active },
  });
  return true;
}

async function deleteCategory(categoryId) {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.categories.findUnique({
        where: { category_id: categoryId },
        select: { category_id: true },
      });
      if (!existing) return null;
      const productCount = await tx.products.count({ where: { category_id: categoryId } });
      if (productCount > 0) {
        return { error: 'Categories with listings cannot be deleted. Hide the category instead.', productCount };
      }
      await tx.categories.delete({ where: { category_id: categoryId } });
      return { deleted: true };
    }, { isolationLevel: 'Serializable' });
  } catch (error) {
    if (error?.code === 'P2003') {
      throw Object.assign(new Error('Categories with listings cannot be deleted. Hide the category instead.'), { status: 409 });
    }
    throw error;
  }
}

module.exports = { listCategories, createCategory, updateCategory, setCategoryActive, deleteCategory };
