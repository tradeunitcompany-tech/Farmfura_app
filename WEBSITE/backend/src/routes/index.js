import authRoutes from './auth.js';
import buyerProductRoutes from './buyer/products.js';
import buyerAddressRoutes from './buyer/addresses.js';
import buyerOrderRoutes from './buyer/orders.js';
import adminRoutes from './admin.js';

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

  // Admin routes
  app.use('/api/admin', adminRoutes);
}

export { authRoutes, buyerProductRoutes, buyerAddressRoutes, buyerOrderRoutes, adminRoutes };
