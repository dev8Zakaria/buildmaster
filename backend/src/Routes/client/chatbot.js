import express from 'express';
import { handleChatMessage } from '../../Controllers/client/chatbotController.js';

const router = express.Router();

router.post('/', handleChatMessage);

export default router;
