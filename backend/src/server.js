import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import connectDB from './Config/db.js';

import auth      from './Routes/admin/auth.js';
import category  from './Routes/admin/category.js';
import component from './Routes/admin/component.js';

import cart    from './Routes/client/cart.js';
import order   from './Routes/client/orders.js';
import pcBuild from './Routes/client/pcBuild.js';
import chatbot from './Routes/client/chatbot.js';

dotenv.config();

// ─── Connexion MongoDB ─────────────────────────────────────────────────────────
await connectDB();

const app = express();

// ─── CORS ──────────────────────────────────────────────────────────────────────
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'http://localhost:5173',
      'https://buildmaster-fawn.vercel.app',
    ].map((url) => url?.replace(/\/$/, ''));

    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
      callback(null, true);
    } else {
      console.warn(`[CORS] Origine rejetée: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ─── Routes ────────────────────────────────────────────────────────────────────
app.get('/', (req, res) => res.send('✅ BuildMaster API (MongoDB) is running'));

app.use('/api',            auth);
app.use('/api/component',  component);
app.use('/api/category',   category);
app.use('/api/cart',       cart);
app.use('/api/orders',     order);
app.use('/api/pcBuild',    pcBuild);
app.use('/api/chat',       chatbot);

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('UNHANDLED ERROR:', err);
  res.status(500).json({ msg: 'Erreur interne du serveur' });
});

// ─── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
