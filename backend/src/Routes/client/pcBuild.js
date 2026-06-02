import express from 'express';
import { authMidlleware } from '../../Middlewares/authMidlleware.js';
import { isCustomer } from '../../Middlewares/isRole.js';
import { transferBuildToOrder } from '../../Controllers/client/addBuildToCart.js';
import {
  getAllSavedBuilds,
  getSavedBuildById,
  updateSavedBuild,
  deleteSavedBuild,
} from '../../Controllers/client/SavedBuildController.js';
import {
  getComponentsForStep,
  saveCompleteBuild,
} from '../../Controllers/client/pcBuilderController.js';

const router = express.Router();

// Public : configurateur libre
router.get('/step/:categoryName', getComponentsForStep);

// Toutes les routes suivantes nécessitent auth + rôle Customer
router.use(authMidlleware);
router.use(isCustomer);

router.post('/save', saveCompleteBuild);
router.get('/', getAllSavedBuilds);
router.get('/:id', getSavedBuildById);
router.put('/:id', updateSavedBuild);
router.delete('/:id', deleteSavedBuild);
router.post('/:buildId/transfer', transferBuildToOrder);

export default router;
