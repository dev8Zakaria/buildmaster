import express from 'express';
import { authMidlleware } from '../../Middlewares/authMidlleware.js';
import { isCustomer } from '../../Middlewares/isRole.js';
import {
  getCart,
  addToCart,
  buyNow,
  checkout,
  updateCartItemQty,
  removeCartItem,
} from '../../Controllers/client/cartController.js';
import { transferBuildToOrder } from '../../Controllers/client/addBuildToCart.js';

const router = express.Router();
const protect = [authMidlleware, isCustomer];

router.get('/', protect, getCart);
router.post('/add', protect, addToCart);
router.post('/buy-now', protect, buyNow);
router.post('/checkout', protect, checkout);
router.patch('/item/:itemId', protect, updateCartItemQty);
router.delete('/item/:itemId', protect, removeCartItem);
router.post('/transfer-build/:buildId', protect, transferBuildToOrder);

export default router;
