import express from 'express';
import { upload } from '../../Middlewares/cloudinary.js';
import { authMidlleware } from '../../Middlewares/authMidlleware.js';
import { isAdmin } from '../../Middlewares/isRole.js';
import {
  createComponent,
  getAllComponents,
  getComponentById,
  getComponentsByCategory,
  getRecentComponents,
  updateComponent,
  deleteComponent,
} from '../../Controllers/admin/componentController.js';

const router = express.Router();

// Routes publiques
router.get('/recent', getRecentComponents);
router.get('/', getAllComponents);
router.get('/category/:categoryId', getComponentsByCategory);
router.get('/:id', getComponentById);

// Routes admin protégées
router.post('/', [authMidlleware, isAdmin, upload.single('image')], createComponent);
router.put('/:id', [authMidlleware, isAdmin, upload.single('image')], updateComponent);
router.delete('/:id', [authMidlleware, isAdmin], deleteComponent);

export default router;
