import app from './app.js';
import config from './config.js';

const server = app.listen(config.port, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║          ZENTRIX APP HUB · API                ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log(`  → API:        http://localhost:${config.port}/api`);
  console.log(`  → Mini apps:  ${config.publicBaseUrl}/apps/<slug>/`);
  console.log(`  → Entorno:    ${config.env}`);
  console.log('');
});

const shutdown = (signal) => {
  console.log(`\n[${signal}] Cerrando servidor...`);
  server.close(() => process.exit(0));
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
