import express from 'express';
import { authMidlleware } from '../../Middlewares/authMidlleware.js';
import { isAdmin } from '../../Middlewares/isRole.js';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from '../../Controllers/admin/categoryController.js';

const router = express.Router();

// Routes publiques
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);

// Routes admin protégées
router.post('/', [authMidlleware, isAdmin], createCategory);
router.put('/:id', [authMidlleware, isAdmin], updateCategory);
router.delete('/:id', [authMidlleware, isAdmin], deleteCategory);

export default router;
