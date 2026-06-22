import jwt from 'jsonwebtoken';
import config from '../config.js';

// Token corto y firmado para la cookie de acceso a las mini apps publicadas
// (independiente de la sesión principal, que vive en la tabla sessions).
export const signAppAccessToken = (user, allowedSlugs) =>
  jwt.sign(
    { sub: user.id, role: user.role, slugs: allowedSlugs },
    config.jwtSecret,
    { expiresIn: config.appAccessExpiresIn }
  );

export const verifyAppAccessToken = (token) => jwt.verify(token, config.jwtSecret);
