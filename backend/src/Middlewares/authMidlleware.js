import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { User } from '../Config/models.js';

dotenv.config();

export const authMidlleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader) {
      return res.status(401).json({ msg: 'Token manquant' });
    }

    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.ACCES_TOKEN_SECRET);

    const user = await User.findOne({ email: payload.userInfo.userEmail }).select('-password');
    if (!user) {
      return res.status(403).json({ msg: "L'utilisateur de ce token n'existe plus" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ msg: 'Token invalide ou expiré' });
  }
};
