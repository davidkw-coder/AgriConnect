const prisma = require('../config/prisma');
const { mapProduct, productInclude, publicProductWhere } = require('./marketplaceModel');

async function listSavedProducts(buyerId) {
  const rows = await prisma.saved_products.findMany({
    where: { buyer_id: Number(buyerId) },
    include: {
      products: { include: productInclude },
    },
    orderBy: { saved_at: 'desc' },
  });
  return rows.map((row) => ({
    product: mapProduct(row.products),
    savedAt: row.saved_at,
  }));
}

async function saveProduct(buyerId, productId) {
  const product = await prisma.products.findFirst({
    where: { product_id: Number(productId), ...publicProductWhere({}) },
    select: { product_id: true },
  });
  if (!product) return false;
  await prisma.saved_products.upsert({
    where: { buyer_id_product_id: { buyer_id: Number(buyerId), product_id: product.product_id } },
    create: { buyer_id: Number(buyerId), product_id: product.product_id },
    update: {},
  });
  return true;
}

async function removeSavedProduct(buyerId, productId) {
  await prisma.saved_products.deleteMany({
    where: { buyer_id: Number(buyerId), product_id: Number(productId) },
  });
}

module.exports = { listSavedProducts, saveProduct, removeSavedProduct };
