const prisma = require('../config/prisma');

const productInclude = {
  categories: { select: { category_name: true } },
  product_images: { select: { image_url: true }, orderBy: { image_id: 'asc' }, take: 1 },
  villages: { select: { village_name: true, cells: { select: { sectors: { select: { districts: { select: { district_name: true } } } } } } } },
  farmer_profiles: {
    select: {
      farmer_id: true,
      users: { select: { user_id: true, full_name: true, email: true, account_status: true } },
    },
  },
};

function mapProduct(product) {
  const farmer = product.farmer_profiles.users;
  return {
    id: product.product_id,
    name: product.product_name,
    description: product.description,
    categoryId: product.category_id,
    category: product.categories.category_name,
    price: product.price,
    currency: 'RWF',
    unitOfMeasurement: product.unit_of_measurement,
    availableQuantity: product.available_quantity,
    availabilityStatus: product.availability_status,
    archived: product.archived_at !== null,
    archivedAt: product.archived_at,
    createdAt: product.created_at,
    updatedAt: product.updated_at,
    district: product.villages.cells.sectors.districts.district_name,
    generalLocation: product.villages.village_name,
    farmer: { id: farmer.user_id, farmerId: product.farmer_profiles.farmer_id, fullName: farmer.full_name, email: farmer.email, status: farmer.account_status },
    imageUrl: product.product_images[0]?.image_url ?? null,
  };
}

async function listProducts({ status, limit, offset }) {
  const where = status === 'archived'
    ? { archived_at: { not: null }, is_draft: false }
    : {
      is_draft: false,
      ...(status === 'available' ? { archived_at: null, availability_status: 'available', available_quantity: { gt: 0 } } : {}),
      ...(status === 'unavailable' ? { archived_at: null, availability_status: 'unavailable' } : {}),
    };
  const [total, rows] = await Promise.all([
    prisma.products.count({ where }),
    prisma.products.findMany({ where, include: productInclude, orderBy: { created_at: 'desc' }, take: limit, skip: offset }),
  ]);
  return { products: rows.map(mapProduct), total, limit, offset };
}

const reportInclude = {
  products: {
    select: {
      product_id: true,
      product_name: true,
      availability_status: true,
      archived_at: true,
      farmer_profiles: { select: { users: { select: { user_id: true, full_name: true, email: true } } } },
      product_images: { select: { image_url: true }, orderBy: { image_id: 'asc' }, take: 1 },
    },
  },
  users: { select: { user_id: true, full_name: true, email: true } },
};

function mapReport(report) {
  const product = report.products;
  const farmer = product.farmer_profiles.users;
  return {
    id: report.report_id,
    productId: report.product_id,
    product: {
      name: product.product_name,
      availabilityStatus: product.availability_status,
      archived: product.archived_at !== null,
      imageUrl: product.product_images[0]?.image_url ?? null,
      farmer: { id: farmer.user_id, fullName: farmer.full_name, email: farmer.email },
    },
    reporter: { id: report.users.user_id, fullName: report.users.full_name, email: report.users.email },
    reason: report.reason,
    description: report.description,
    status: report.report_status,
    createdAt: report.created_at,
  };
}

async function listReports({ status, limit, offset }) {
  const where = status ? { report_status: status } : {};
  const [total, rows] = await Promise.all([
    prisma.listing_reports.count({ where }),
    prisma.listing_reports.findMany({ where, include: reportInclude, orderBy: { created_at: 'desc' }, take: limit, skip: offset }),
  ]);
  return { reports: rows.map(mapReport), total, limit, offset };
}

async function updateReportStatus(reportId, status) {
  const report = await prisma.listing_reports.findUnique({ where: { report_id: reportId }, select: { report_id: true } });
  if (!report) return null;
  await prisma.listing_reports.update({ where: { report_id: reportId }, data: { report_status: status } });
  return prisma.listing_reports.findUnique({ where: { report_id: reportId }, include: reportInclude }).then(mapReport);
}

async function moderateProduct({ productId, adminId, action, reason }) {
  await prisma.$transaction(async (tx) => {
    const product = await tx.products.findUnique({
      where: { product_id: productId },
      select: { product_id: true, archived_at: true, available_quantity: true },
    });
    if (!product) throw Object.assign(new Error('Product not found'), { status: 404 });
    if (action === 'disable' && product.archived_at) {
      throw Object.assign(new Error('Product is already archived'), { status: 409 });
    }
    if (action === 'restore' && !product.archived_at) {
      throw Object.assign(new Error('Product is not archived'), { status: 409 });
    }

    await tx.products.update({
      where: { product_id: productId },
      data: action === 'disable'
        ? { archived_at: new Date(), availability_status: 'unavailable' }
        : { archived_at: null, availability_status: Number(product.available_quantity) > 0 ? 'available' : 'unavailable' },
    });
    await tx.moderation_actions.create({
      data: {
        admin_id: adminId,
        product_id: productId,
        action_type: action === 'disable' ? 'LISTING_DISABLED' : 'LISTING_RESTORED',
        reason: reason || null,
      },
    });
  }, { isolationLevel: 'Serializable' });

  const product = await prisma.products.findUnique({ where: { product_id: productId }, include: productInclude });
  return mapProduct(product);
}

async function getStats() {
  const [totalUsers, farmers, buyers, admins, activeUsers, suspendedUsers, inactiveUsers,
    totalProducts, availableProducts, unavailableProducts, archivedProducts,
    totalInquiries, pendingInquiries, totalReports, pendingReports] = await Promise.all([
    prisma.users.count(),
    prisma.users.count({ where: { roles: { role_name: 'farmer' } } }),
    prisma.users.count({ where: { roles: { role_name: 'buyer' } } }),
    prisma.users.count({ where: { roles: { role_name: 'admin' } } }),
    prisma.users.count({ where: { account_status: 'active' } }),
    prisma.users.count({ where: { account_status: 'suspended' } }),
    prisma.users.count({ where: { account_status: 'inactive' } }),
    prisma.products.count(),
    prisma.products.count({ where: { archived_at: null, availability_status: 'available', available_quantity: { gt: 0 } } }),
    prisma.products.count({ where: { archived_at: null, availability_status: 'unavailable' } }),
    prisma.products.count({ where: { archived_at: { not: null } } }),
    prisma.inquiries.count(),
    prisma.inquiries.count({ where: { inquiry_status: 'pending' } }),
    prisma.listing_reports.count(),
    prisma.listing_reports.count({ where: { report_status: 'pending' } }),
  ]);
  return {
    users: { total: totalUsers, farmers, buyers, admins, active: activeUsers, suspended: suspendedUsers, inactive: inactiveUsers },
    products: { total: totalProducts, available: availableProducts, unavailable: unavailableProducts, archived: archivedProducts },
    inquiries: { total: totalInquiries, pending: pendingInquiries },
    reports: { total: totalReports, pending: pendingReports },
  };
}

module.exports = { listProducts, listReports, updateReportStatus, moderateProduct, getStats };
