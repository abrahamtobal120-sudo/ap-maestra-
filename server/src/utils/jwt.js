import jwt from 'jsonwebtoken';
import config from '../config.js';

export const signAuthToken = (user) =>
  jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

export const verifyAuthToken = (token) => jwt.verify(token, config.jwtSecret);

// Token de acceso a las mini apps publicadas (va en cookie con path /apps)
export const signAppAccessToken = (user, allowedSlugs) =>
  jwt.sign(
    { sub: user.id, role: user.role, slugs: allowedSlugs },
    config.jwtSecret,
    { expiresIn: config.appAccessExpiresIn }
  );

export const verifyAppAccessToken = (token) => jwt.verify(token, config.jwtSecret);
