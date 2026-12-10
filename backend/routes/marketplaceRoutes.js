const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorizeRoles = require('../middleware/authorizeRoles');
const marketplace = require('../controllers/marketplaceController');
const inquiryMessages = require('../controllers/inquiryMessageController');
const productReports = require('../controllers/productReportController');

const router = express.Router();
router.get('/categories', marketplace.listCategories);
router.get('/products', marketplace.listProducts);
router.get('/products/:productId', marketplace.getProduct);
router.post('/products/:productId/reports', authenticate, productReports.submit);
router.use(authenticate, authorizeRoles('BUYER'));
router.get('/saved-products', marketplace.listSavedProducts);
router.put('/saved-products/:productId', marketplace.saveProduct);
router.delete('/saved-products/:productId', marketplace.removeSavedProduct);
router.post('/products/:productId/inquiries', marketplace.createInquiry);
router.get('/inquiries', marketplace.listInquiries);
router.patch('/inquiries/:inquiryId/close', marketplace.closeInquiry);
router.get('/inquiries/:inquiryId/messages', inquiryMessages.list);
router.post('/inquiries/:inquiryId/messages', inquiryMessages.send);
router.get('/inquiries/:inquiryId', marketplace.getInquiry);

module.exports = router;
