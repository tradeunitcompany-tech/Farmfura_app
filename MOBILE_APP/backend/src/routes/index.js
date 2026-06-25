import authRoutes from './auth.js';
import buyerProductRoutes from './buyer/products.js';
import buyerAddressRoutes from './buyer/addresses.js';
import buyerOrderRoutes from './buyer/orders.js';
import adminRoutes from './admin.js';
import aiRoutes from './ai.js';
import adminAiRoutes from './adminAi.js';

/**
 * Route Registry
 * Consolidates all API route mounting
 * Organize by feature: auth, buyer features, admin features
 */

export function setupRoutes(app) {
  // Authentication routes (public)
  app.use('/api/auth', authRoutes);

  // Buyer routes (require authentication)
  app.use('/api/products', buyerProductRoutes);
  app.use('/api/addresses', buyerAddressRoutes);
  app.use('/api/orders', buyerOrderRoutes);

  // AI Assistant routes
  app.use('/api/ai', aiRoutes);
  app.use('/api/farming/ai', (req, res, next) => {
    // Basic route mount for farming AI
    next();
  }, aiRoutes); // Reusing aiRoutes for simplicity, or we can define a new one

  // Admin routes
  app.use('/api/admin', adminRoutes);
  app.use('/api/admin/ai', adminAiRoutes);
}

export { authRoutes, buyerProductRoutes, buyerAddressRoutes, buyerOrderRoutes, adminRoutes };
