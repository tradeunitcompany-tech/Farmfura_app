import { Router } from 'express';
import { products, resolveProductImage } from '../../constants/products.js';
import { authMiddleware } from '../../middleware/auth.js';
import { getDb, getUser, updateDb } from '../../config/db.js';
import { isMongoEnabled } from '../../config/mongo.js';
import Order from '../../models/Order.js';
import { getProductPrice, isProductDisplayed } from '../../utils/productDisplay.js';

const router = Router();
router.use(authMiddleware);

router.get('/', (req, res) => {
  const orders = getDb().orders
    .filter((o) => o.phone === req.user.phone)
    .sort((a, b) => b.timestamp - a.timestamp);
  res.json(orders);
});

function getPricedItems(db, items) {
  const catalog = [...products, ...(db.customVegetables || [])];
  const quantitiesById = new Map();
  for (const item of items) {
    const productId = Number(item.id);
    const quantity = Number(item.quantity);
    quantitiesById.set(productId, (quantitiesById.get(productId) || 0) + quantity);
  }

  const pricedItems = Array.from(quantitiesById, ([productId, quantity]) => {
    const product = catalog.find((entry) => entry.id === productId);
    const price = getProductPrice(db, productId);
    const minimum = ['bundle', 'piece', 'pack'].includes(product?.unit) ? 1 : 0.25;
    const validStep = product?.unit === 'kg'
      ? Math.abs(quantity * 4 - Math.round(quantity * 4)) < 0.000001
      : Number.isInteger(quantity);
    if (!product || price == null || !isProductDisplayed(db, productId) || !Number.isFinite(quantity) || quantity < minimum || !validStep) {
      return null;
    }
    return {
      id: product.id,
      name: product.name,
      names: product.names,
      unit: product.unit,
      image: resolveProductImage(product),
      price: Number(price),
      quantity,
    };
  });

  if (pricedItems.some((item) => !item)) {
    return null;
  }
  return pricedItems;
}

router.post('/', async (req, res) => {
  const { items, addressId, deliveryDate, deliverySlot, paymentMethod, paymentDetails, liveLocation } = req.body;
  if (!items?.length) {
    return res.status(400).json({ error: 'Cart is empty.' });
  }
  const user = getUser(req.user.phone);
  const address = user?.addresses?.find((a) => a.id === Number(addressId));
  if (!address && !liveLocation) {
    return res.status(400).json({ error: 'Please add and select a shipping address.' });
  }

  const db = getDb();
  const pricedItems = getPricedItems(db, items);
  if (!pricedItems) {
    return res.status(400).json({ error: 'One or more products are unavailable or do not have an admin price.' });
  }

  const deliveryFee = db.settings?.deliveryCharge ?? 15;
  const subtotal = pricedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + deliveryFee;
  const orderId = `#FF${Date.now().toString().slice(-4)}`;
  const safePaymentDetails = paymentMethod === 'upi'
    ? { upiId: String(paymentDetails?.upiId || '').trim() }
    : paymentMethod === 'card'
      ? {
          cardLast4: String(paymentDetails?.cardLast4 || paymentDetails?.cardNumber || '').replace(/\D/g, '').slice(-4),
          cardExpiry: String(paymentDetails?.cardExpiry || '').trim(),
        }
      : {};

  const order = {
    id: orderId,
    phone: req.user.phone,
    customer: address?.name || user?.name || 'Valued Customer',
    timestamp: Date.now(),
    items: pricedItems,
    subtotal,
    deliveryFee,
    total,
    status: 'Pending',
    deliveryDate: deliveryDate || null,
    deliverySlot: deliverySlot || 'morning',
    paymentMethod: paymentMethod || 'cod',
    paymentDetails: safePaymentDetails,
    address: address || liveLocation,
  };

  updateDb((db) => {
    db.orders.unshift(order);
    db.pendingOrders.unshift({ ...order });
  });

  if (isMongoEnabled()) {
    try {
      await Order.create({
        legacyId: order.id,
        buyerId: req.user.phone,
        phone: order.phone,
        customer: order.customer,
        items: order.items.map((item) => ({
          legacyId: item.id,
          name: item.name,
          names: item.names,
          unit: item.unit,
          image: item.image,
          price: item.price,
          quantity: item.quantity,
        })),
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        address: order.address,
        deliveryDate: order.deliveryDate,
        deliverySlot: order.deliverySlot,
        paymentMethod: order.paymentMethod,
        paymentDetails: order.paymentDetails,
        status: order.status,
        createdAt: new Date(order.timestamp),
      });
    } catch (error) {
      console.error('MongoDB order mirror failed:', error.message);
    }
  }

  res.status(201).json({
    order,
  });
});

router.put('/:id', (req, res) => {
  const items = req.body.items;
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'An order must contain at least one item.' });
  }

  const db = getDb();
  const order = db.orders.find(
    (entry) => entry.id === req.params.id && entry.phone === req.user.phone
  );
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  if (order.status?.toLowerCase() !== 'pending') {
    return res.status(409).json({ error: 'Only pending orders can be edited.' });
  }

  const pricedItems = getPricedItems(db, items);
  if (!pricedItems) {
    return res.status(400).json({ error: 'One or more products are unavailable or do not have an admin price.' });
  }

  const subtotal = pricedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = db.settings?.deliveryCharge ?? order.deliveryFee ?? 0;
  const updatedOrder = {
    ...order,
    items: pricedItems,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    updatedAt: Date.now(),
  };

  updateDb((currentDb) => {
    const orderIndex = currentDb.orders.findIndex(
      (entry) => entry.id === req.params.id && entry.phone === req.user.phone
    );
    currentDb.orders[orderIndex] = updatedOrder;

    const pendingIndex = currentDb.pendingOrders.findIndex((entry) => entry.id === req.params.id);
    if (pendingIndex >= 0) {
      currentDb.pendingOrders[pendingIndex] = { ...updatedOrder };
    }
  });

  res.json(updatedOrder);
});

export default router;
