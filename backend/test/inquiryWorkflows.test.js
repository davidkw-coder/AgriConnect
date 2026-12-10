const assert = require('node:assert/strict');
const { describe, test } = require('node:test');
const prisma = require('../config/prisma');
const inquiryMessages = require('../models/inquiryMessageModel');
const marketplace = require('../models/marketplaceModel');
const savedProducts = require('../models/savedProductModel');

describe('buyer and farmer inquiry workflows', { concurrency: false }, () => {
  test('buyer message reads are scoped to the buyer and inquiry', async () => {
    const original = prisma.inquiries.findFirst;
    prisma.inquiries.findFirst = async ({ where }) => {
      assert.deepEqual(where, { inquiry_id: 14, buyer_id: 8 });
      return null;
    };
    try {
      assert.equal(await inquiryMessages.listMessages(8, 'BUYER', 14), null);
    } finally {
      prisma.inquiries.findFirst = original;
    }
  });

  test('farmer message reads are scoped to products owned by that farmer', async () => {
    const original = prisma.inquiries.findFirst;
    prisma.inquiries.findFirst = async ({ where }) => {
      assert.deepEqual(where, {
        inquiry_id: 14,
        products: { farmer_profiles: { user_id: 21 } },
      });
      return null;
    };
    try {
      assert.equal(await inquiryMessages.listMessages(21, 'FARMER', 14), null);
    } finally {
      prisma.inquiries.findFirst = original;
    }
  });

  test('closed inquiries reject new messages', async () => {
    const original = prisma.$transaction;
    let created = false;
    prisma.$transaction = async operation => operation({
      inquiries: {
        findFirst: async () => ({ inquiry_id: 14, inquiry_status: 'closed' }),
      },
      inquiry_messages: {
        create: async () => { created = true; },
      },
    });
    try {
      assert.deepEqual(await inquiryMessages.sendMessage(8, 'BUYER', 14, 'Hello'), {
        error: 'This inquiry is closed and no longer accepts messages',
      });
      assert.equal(created, false);
    } finally {
      prisma.$transaction = original;
    }
  });

  test("buyers cannot close another buyer's inquiry", async () => {
    const original = prisma.$transaction;
    prisma.$transaction = async operation => operation({
      inquiries: {
        findFirst: async ({ where }) => {
          assert.deepEqual(where, { inquiry_id: 14, buyer_id: 8 });
          return null;
        },
      },
    });
    try {
      assert.equal(await marketplace.closeBuyerInquiry(8, 14), null);
    } finally {
      prisma.$transaction = original;
    }
  });

  test('new inquiries persist the buyer message in the conversation thread', async () => {
    const original = prisma.$transaction;
    const createdMessages = [];
    prisma.$transaction = async operation => operation({
      products: {
        findFirst: async () => ({ product_id: 3, available_quantity: 10 }),
      },
      inquiries: {
        create: async () => ({ inquiry_id: 14 }),
      },
      inquiry_messages: {
        create: async ({ data }) => createdMessages.push(data),
      },
    });
    try {
      assert.deepEqual(await marketplace.createInquiry(8, 3, 2, 'Is pickup available?'), { id: 14 });
      assert.deepEqual(createdMessages, [{
        inquiry_id: 14,
        sender_id: 8,
        message_body: 'Is pickup available?',
      }]);
    } finally {
      prisma.$transaction = original;
    }
  });

  test('unpublished drafts are excluded from public marketplace searches and saves', async () => {
    assert.equal(marketplace.publicProductWhere({}).is_draft, false);
    const original = prisma.products.findFirst;
    prisma.products.findFirst = async ({ where }) => {
      assert.equal(where.is_draft, false);
      return null;
    };
    try {
      assert.equal(await savedProducts.saveProduct(8, 14), false);
    } finally {
      prisma.products.findFirst = original;
    }
  });
});
