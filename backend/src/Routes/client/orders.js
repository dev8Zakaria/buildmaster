import express from 'express';
import { authMidlleware } from '../../Middlewares/authMidlleware.js';
import { isCustomer, isAdmin } from '../../Middlewares/isRole.js';
import {
  getMyPaidOrders,
  getMyPaidOrderById,
  getAllOrdersAdmin,
  getAdminStats,
} from '../../Controllers/client/orderController.js';

const router = express.Router();

// Routes admin (avant /:id pour éviter les conflits)
router.get('/admin/all', [authMidlleware, isAdmin], getAllOrdersAdmin);
router.get('/admin/stats', [authMidlleware, isAdmin], getAdminStats);

// Routes client
router.get('/me', [authMidlleware, isCustomer], getMyPaidOrders);
router.get('/:id', [authMidlleware, isCustomer], getMyPaidOrderById);

export default router;
