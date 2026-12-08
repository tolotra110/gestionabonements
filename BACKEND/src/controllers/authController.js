import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

const COOKIE_NAME = 'anjoma_session';
const SESSION_SECONDS = 8 * 60 * 60;

const getSecret = () => {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_TOKEN_SECRET doit contenir au moins 32 caractères');
  }
  return secret;
};
const setSessionCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? 'None' : 'Lax';
  const secure = isProduction ? '; Secure' : '';

  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=${SESSION_SECONDS}${secure}`
  );
};

export const login = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password || email.length > 254 || password.length > 1024) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    const { rows } = await query(
      'SELECT id, email, password_hash, is_active FROM auth_users WHERE email = $1',
      [email]
    );
    const user = rows[0];
    const passwordValide = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;
    if (!user || !user.is_active || !passwordValide) {
      return res.status(401).json({ message: 'Email ou mot de passe invalide' });
    }

    const token = jwt.sign({ sub: String(user.id) }, getSecret(), {
      expiresIn: SESSION_SECONDS,
      issuer: 'anjoma-api',
      audience: 'anjomacenter',
    });
    setSessionCookie(res, token);
    res.json({ user: { id: Number(user.id), email: user.email } });
  } catch (error) {
    res.status(500).json({ message: 'Impossible de se connecter' });
  }
};

export const currentUser = (req, res) => {
  res.json({ user: req.user });
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { email, currentPassword, newPassword } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ message: 'Email requis' });
    }
    const emailLower = email.trim().toLowerCase();

    const { rows } = await query(
      'SELECT id, email, password_hash FROM auth_users WHERE id = $1',
      [userId]
    );
    const user = rows[0];
    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

    if (emailLower !== user.email) {
      const { rows: existing } = await query(
        'SELECT id FROM auth_users WHERE email = $1 AND id != $2',
        [emailLower, userId]
      );
      if (existing.length > 0) {
        return res.status(400).json({ message: 'Cet email est déjà utilisé' });
      }
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Mot de passe actuel requis pour le changer' });
      }
      const passwordValide = await bcrypt.compare(currentPassword, user.password_hash);
      if (!passwordValide) {
        return res.status(401).json({ message: 'Mot de passe actuel incorrect' });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res.status(400).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
      }
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await query('UPDATE auth_users SET email = $1, password_hash = $2, updated_at = NOW() WHERE id = $3', [emailLower, passwordHash, userId]);
    } else {
      await query('UPDATE auth_users SET email = $1, updated_at = NOW() WHERE id = $2', [emailLower, userId]);
    }

    const token = jwt.sign({ sub: String(userId) }, getSecret(), {
      expiresIn: SESSION_SECONDS,
      issuer: 'anjoma-api',
      audience: 'anjomacenter',
    });
    setSessionCookie(res, token);
    res.json({ user: { id: Number(userId), email: emailLower } });
  } catch (error) {
    res.status(500).json({ message: 'Impossible de mettre à jour le profil' });
  }
};

export const logout = (_req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? 'None' : 'Lax';
  const secure = isProduction ? '; Secure' : '';

  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`
  );

  res.status(204).end();
};