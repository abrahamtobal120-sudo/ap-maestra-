export const notFound = (req, res) => {
  res.status(404).json({ error: 'Recurso no encontrado' });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: err.message || 'Error interno del servidor' });
};

// Envuelve handlers async para propagar errores al errorHandler
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
