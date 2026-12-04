/**
 * Dream Catcher HTTP server entry point.
 *
 * This module creates the Express application, registers its middleware and
 * routes, initializes the PostgreSQL-backed database, and starts listening for
 * HTTP requests only after database startup succeeds.
 */

// Express is the HTTP application framework used for routing and middleware.
import express from 'express';

// These Node.js URL/path helpers provide a reliable absolute path to the
// directory containing this module. They are needed because ES modules do not
// define CommonJS globals such as __dirname.
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Helmet sets security-related HTTP response headers. It is enabled only in
// production below because production response policies are often more strict
// than those used by local development tools.
import helmet from 'helmet';

// Database initialization creates or verifies the schema before the API starts.
import { initDatabase } from './config/database-init.js';

// The pool is shared by health checks and route handlers that need PostgreSQL.
import pool from './config/database.js';

// Dream-specific routes are mounted below under a dedicated API prefix.
import dreamsRouter from './routes/dreams.js';

/**
 * In an ES module, import.meta.url identifies this file by URL. Converting it
 * to a file path and then extracting the directory gives the same __dirname
 * convenience normally available in CommonJS modules.
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * The application instance owns the middleware stack, route registrations,
 * and HTTP listener that are configured throughout this file.
 */
const app = express();

// Security headers are a deployment concern, so Helmet is deliberately
// restricted to production environments. Local development remains unaffected.
if (process.env.NODE_ENV === 'production') {
  app.use(helmet());
}

// The deployment platform can choose a listening port through PORT. The
// fallback port 3001 keeps local development predictable when PORT is unset.
const PORT = process.env.PORT || 3001;

/**
 * Global middleware runs for every request before route handlers execute.
 *
 * express.json() parses JSON request bodies and exposes the resulting object on
 * req.body. express.static() serves browser assets directly from public/.
 */
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

/**
 * GET /health
 *
 * Performs a lightweight query against PostgreSQL and reports application
 * readiness. A failed database probe returns HTTP 503 so an orchestrator or
 * load balancer can distinguish an unhealthy instance from a healthy one.
 */
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      db: 'connected',
      uptime: process.uptime()
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      db: 'disconnected',
      message: err.message,
      uptime: process.uptime()
    });
  }
});

/**
 * Temporary manual shutdown endpoint used only for testing the process
 * shutdown path. It sends a successful response first, then delays briefly so
 * the client can receive it before triggering the same SIGTERM flow used by
 * container orchestrators and process managers.
 *
 * TODO: Remove this endpoint before production deployment if external callers
 * should not be able to terminate the server.
 */
app.get('/shutdown', (req, res) => {
  console.log('=== MANUAL SHUTDOWN TRIGGERED ===');
  res.send('Shutting down...');

  setTimeout(() => {
    process.kill(process.pid, 'SIGTERM');
  }, 100);
});

/**
 * Register the signal handler before listening. SIGTERM is the standard
 * termination signal sent during container shutdown and must trigger cleanup
 * rather than allowing the process to exit immediately.
 */
process.on('SIGTERM', gracefulShutdown);

/**
 * Gracefully releases resources before the Node.js process exits.
 *
 * Closing the HTTP server stops the process from accepting new connections.
 * The database pool is closed next so existing/idle PostgreSQL clients are
 * cleaned up. Exit code 0 indicates a successful shutdown; exit code 1 indicates
 * that pool cleanup encountered an error.
 *
 * NOTE: server must reference the HTTP server returned by app.listen() for
 * server.close() to operate correctly.
 */
async function gracefulShutdown() {
  console.log('SIGTERM received, shutting down gracefully');

  // Stop accepting HTTP connections before beginning asynchronous cleanup.
  server.close(() => {
    console.log('HTTP server closed');
  });

  // Await pool closure so the process does not exit while PostgreSQL clients
  // are still being released. process.exit() preserves the chosen status code.
  try {
    await pool.end();
    console.log('Database pool closed');
    process.exit(0);
  } catch (error) {
    console.error('Error closing database pool:', error);
    process.exit(1);
  }
}

/**
 * Mount the dream router. Express removes the /api/dreams prefix when routing
 * each request, while each handler in dreamsRouter is evaluated from the
 * remaining path.
 */
app.use('/api/dreams', dreamsRouter);

/**
 * Startup is ordered deliberately:
 * 1. Initialize/verify the database schema.
 * 2. Start accepting HTTP connections only after initialization succeeds.
 * 3. Report any startup failure instead of silently running an unusable API.
 */
initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(error => {
  console.error('Failed to initialize database:', error);
});
