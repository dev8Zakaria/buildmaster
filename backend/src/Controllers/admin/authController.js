import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { User } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

dotenv.config();

export const signup = async (req, res) => {
  try {
    const { email, firstName, lastName, password } = req.body;

    const validRoles = ['Admin', 'Customer'];
    let userRole = req.body.role || 'Customer';
    userRole = userRole.charAt(0).toUpperCase() + userRole.slice(1).toLowerCase();

    if (!validRoles.includes(userRole)) {
      return res.status(400).json({ msg: `Rôle invalide. Rôles autorisés : ${validRoles.join(', ')}` });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: 'Cet email est déjà utilisé' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      firstName,
      lastName,
      password: hashedPassword,
      role: userRole,
    });

    const userObj = toJSON(user);
    delete userObj.password;

    return res.status(201).json(userObj);
  } catch (error) {
    console.error('SIGNUP ERROR:', error);
    return res.status(500).json({ msg: 'Erreur serveur lors de l\'inscription' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: 'Aucun utilisateur avec cet email' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(403).json({ msg: 'Mot de passe incorrect' });
    }

    const token = jwt.sign(
      {
        userInfo: {
          id: user._id.toString(),
          firstName: user.firstName,
          userEmail: user.email,
          userRole: user.role,
        },
      },
      process.env.ACCES_TOKEN_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({ token });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    return res.status(500).json({ msg: 'Erreur serveur lors de la connexion' });
  }
};
