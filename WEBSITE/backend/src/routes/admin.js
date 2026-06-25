import { Router } from 'express';
import crypto from 'crypto';
import ExcelJS from 'exceljs';
import { getDb, updateDb } from '../config/db.js';
import { isMongoEnabled } from '../config/mongo.js';
import { products, categories, resolveProductImage } from '../constants/products.js';
import { adminAuthMiddleware, signAdminToken } from '../middleware/auth.js';
import Order from '../models/Order.js';
import { ADMIN_OTP_SESSION_KEY, adminSendOtpResponse } from '../utils/adminOtp.js';
import { getProductPrice, isProductDisplayed, withDisplayFlag } from '../utils/productDisplay.js';

const router = Router();
const ADMIN_PHONE_PEPPER = process.env.ADMIN_PHONE_PEPPER
  || 'farmfura-admin-phone-pepper-v1';
const ADMIN_PHONE_HASH = process.env.ADMIN_PHONE_HASH
  || '80f0285cea1d1b8e107a11a01ab7a991e73f92ca0b1d648dc0cb9f36426473c9';
const ADMIN_OTP_TTL_MS = 5 * 60 * 1000;
const ORDER_STATUSES = ['Pending', 'Accepted', 'Packed', 'Out For Delivery', 'Delivered', 'Cancelled', 'Dispatched'];

function hashOtp(value) {
  return crypto.createHmac('sha256', ADMIN_PHONE_PEPPER)
    .update(`admin-otp:${String(value)}`)
    .digest('hex');
}

function hashPhone(value) {
  return crypto.createHmac('sha256', ADMIN_PHONE_PEPPER).update(String(value)).digest('hex');
}

function hashesMatch(left, right) {
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function normalizeOrder(order) {
  if (!order) return order;
  if (order.id != null) return order;
  return {
    id: order.legacyId,
    phone: order.phone,
    customer: order.customer,
    items: order.items,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    status: order.status,
    deliveryDate: order.deliveryDate,
    deliverySlot: order.deliverySlot,
    paymentMethod: order.paymentMethod,
    paymentDetails: order.paymentDetails,
    address: order.address,
    timestamp: order.timestamp ?? (order.createdAt ? new Date(order.createdAt).getTime() : undefined),
  };
}

router.post('/auth/send-otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const phoneHash = hashPhone(phone);
  if (!/^\d{10}$/.test(phone) || !hashesMatch(phoneHash, ADMIN_PHONE_HASH)) {
    return res.status(403).json({ error: 'This number is not authorized for admin access.' });
  }

  const existingSession = getDb().adminOtpSessions?.[ADMIN_OTP_SESSION_KEY];
  if (existingSession && Date.now() - existingSession.createdAt < 30 * 1000) {
    return res.status(429).json({ error: 'Please wait 30 seconds before requesting another OTP.' });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  updateDb((db) => {
    db.adminOtpSessions = { [ADMIN_OTP_SESSION_KEY]: {
      otpHash: hashOtp(otp),
      createdAt: Date.now(),
      attempts: 0,
    } };
  });

  console.log(`Farmfura admin OTP for registered number: ${otp}`);
  res.json(adminSendOtpResponse(otp));
});

router.post('/auth/verify-otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const otp = String(req.body.otp || '').replace(/\D/g, '');
  const phoneHash = hashPhone(phone);
  if (!/^\d{10}$/.test(phone) || !hashesMatch(phoneHash, ADMIN_PHONE_HASH)) {
    return res.status(403).json({ error: 'This number is not authorized for admin access.' });
  }

  const session = getDb().adminOtpSessions?.[ADMIN_OTP_SESSION_KEY];
  const expired = !session || Date.now() - session.createdAt > ADMIN_OTP_TTL_MS;
  const validOtp = /^\d{6}$/.test(otp)
    && session?.otpHash
    && hashesMatch(hashOtp(otp), session.otpHash);
  const tooManyAttempts = (session?.attempts || 0) >= 5;
  if (expired || !validOtp || tooManyAttempts) {
    updateDb((db) => {
      db.adminOtpSessions = db.adminOtpSessions || {};
      if (db.adminOtpSessions[ADMIN_OTP_SESSION_KEY]) {
        db.adminOtpSessions[ADMIN_OTP_SESSION_KEY].attempts = (db.adminOtpSessions[ADMIN_OTP_SESSION_KEY].attempts || 0) + 1;
      }
    });
    const reason = expired
      ? 'OTP expired. Request a new OTP.'
      : tooManyAttempts
        ? 'Too many failed attempts. Request a new OTP.'
        : 'Incorrect OTP. Use the latest code shown after sending OTP.';
    return res.status(400).json({ error: reason });
  }

  updateDb((db) => {
    delete db.adminOtpSessions[ADMIN_OTP_SESSION_KEY];
  });
  res.json({ token: signAdminToken(ADMIN_PHONE_HASH) });
});

// Buyer checkout reads this public value.
router.get('/delivery-charge', (_req, res) => {
  const db = getDb();
  const deliveryCharge = db.settings?.deliveryCharge ?? 15;
  res.json({ deliveryCharge });
});

router.use(adminAuthMiddleware);

// Helper function to merge static and custom vegetables
function getAllVegetables(db) {
  const customVegetables = db.customVegetables || [];

  const staticWithPrices = products.map((product) => withDisplayFlag(db, {
    ...product,
    image: resolveProductImage(product),
    price: getProductPrice(db, product.id),
    isCustom: false,
  }));

  const customWithPrices = customVegetables.map((veg) => withDisplayFlag(db, {
    ...veg,
    image: resolveProductImage(veg),
    price: getProductPrice(db, veg.id),
    isCustom: true,
  }));

  return [...staticWithPrices, ...customWithPrices];
}

router.get('/summary', async (_req, res) => {
  const db = getDb();
  const orders = isMongoEnabled()
    ? await Order.find().lean()
    : db.orders || [];
  const pendingOrders = isMongoEnabled()
    ? orders.filter((order) => !['delivered', 'cancelled', 'dispatched'].includes(order.status?.toLowerCase()))
    : db.pendingOrders || [];
  const customVegetables = db.customVegetables || [];
  const totalProducts = products.length + customVegetables.length;
  const completedOrders = orders.filter((order) => ['delivered', 'dispatched'].includes(order.status?.toLowerCase()));
  const totalRevenue = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  
  res.json({
    pendingOrdersCount: pendingOrders.filter((order) => order.status?.toLowerCase() === 'pending').length,
    totalProducts,
    totalOrders: orders.length,
    completedOrdersCount: completedOrders.length,
    totalRevenue,
  });
});

router.get('/products', (_req, res) => {
  const db = getDb();
  const allVegetables = getAllVegetables(db);
  res.json(allVegetables);
});

router.put('/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const price = Number(req.body.price);
  if (!productId || isNaN(price) || price <= 0) {
    return res.status(400).json({ error: 'Invalid product or price value.' });
  }
  const db = getDb();
  const product = [...products, ...(db.customVegetables || [])].find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  updateDb((db) => {
    db.productOverrides = db.productOverrides || {};
    db.productOverrides[productId] = price;
  });

  res.json({ id: productId, price, displayed: isProductDisplayed(getDb(), productId) });
});

router.patch('/products/:id/display', (req, res) => {
  const productId = Number(req.params.id);
  const displayed = Boolean(req.body.displayed);
  if (!productId) {
    return res.status(400).json({ error: 'Invalid product id.' });
  }

  const db = getDb();
  const product = [...products, ...(db.customVegetables || [])].find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const price = getProductPrice(db, productId);
  if (displayed && (price == null || price <= 0)) {
    return res.status(400).json({ error: 'Set a valid price before displaying this item to buyers.' });
  }

  updateDb((currentDb) => {
    currentDb.productDisplay = currentDb.productDisplay || {};
    if (displayed) {
      currentDb.productDisplay[productId] = true;
      delete currentDb.productDisplay[String(productId)];
    } else {
      delete currentDb.productDisplay[productId];
      delete currentDb.productDisplay[String(productId)];
    }
  });

  res.json({ id: productId, displayed });
});

router.get('/orders', async (_req, res) => {
  try {
    if (isMongoEnabled()) {
      const orders = await Order.find({
        status: { $nin: ['Delivered', 'Cancelled', 'Dispatched'] },
      }).sort({ createdAt: -1 }).lean();
      return res.json(orders.map(normalizeOrder));
    }
    const db = getDb();
    res.json(db.pendingOrders || []);
  } catch (error) {
    console.error('Error fetching orders:', error.message);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.patch('/orders/:id/dispatch', (req, res) => {
  const orderId = req.params.id;
  let updated = false;

  updateDb((db) => {
    db.pendingOrders = db.pendingOrders || [];
    const pendingOrder = db.pendingOrders.find((order) => order.id === orderId);
    if (pendingOrder) {
      pendingOrder.status = 'Dispatched';
      updated = true;
    }
    db.orders = db.orders || [];
    const masterOrder = db.orders.find((order) => order.id === orderId);
    if (masterOrder) {
      masterOrder.status = 'Dispatched';
    }
  });

  if (!updated) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  res.json({ success: true });
});

router.patch('/orders/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const status = String(req.body.status || '').trim();
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }

  try {
    let updatedOrder = null;
    
    if (isMongoEnabled()) {
      updatedOrder = await Order.findOneAndUpdate(
        { legacyId: orderId },
        { $set: { status } },
        { new: true }
      ).lean();
      
      if (!updatedOrder) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      updatedOrder = normalizeOrder(updatedOrder);
    } else {
      updateDb((db) => {
        db.pendingOrders = db.pendingOrders || [];
        db.orders = db.orders || [];

        const pendingOrder = db.pendingOrders.find((order) => order.id === orderId);
        if (pendingOrder) {
          pendingOrder.status = status;
          updatedOrder = pendingOrder;
        }

        const masterOrder = db.orders.find((order) => order.id === orderId);
        if (masterOrder) {
          masterOrder.status = status;
          updatedOrder = masterOrder;
        }

        if (['Delivered', 'Cancelled', 'Dispatched'].includes(status)) {
          db.pendingOrders = db.pendingOrders.filter((order) => order.id !== orderId);
        }
      });

      if (!updatedOrder) {
        return res.status(404).json({ error: 'Order not found.' });
      }
    }
    
    return res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order status:', error.message);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

router.get('/orders/export', async (_req, res) => {
  try {
    const orders = isMongoEnabled()
      ? (await Order.find().sort({ createdAt: -1 }).lean()).map((order) => ({
          id: order.legacyId,
          customer: order.customer,
          phone: order.phone,
          items: order.items,
          subtotal: order.subtotal,
          deliveryFee: order.deliveryFee,
          total: order.total,
          status: order.status,
          paymentMethod: order.paymentMethod,
          deliveryDate: order.deliveryDate,
          deliverySlot: order.deliverySlot,
          timestamp: order.createdAt ? new Date(order.createdAt).getTime() : null,
        }))
      : getDb().orders || [];

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Orders');

    sheet.columns = [
      { header: 'Order ID', key: 'id', width: 16 },
      { header: 'Buyer Name', key: 'buyerName', width: 24 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'Vegetable', key: 'vegetable', width: 28 },
      { header: 'Quantity', key: 'quantity', width: 14 },
      { header: 'Unit Price', key: 'unitPrice', width: 12 },
      { header: 'Line Total', key: 'lineTotal', width: 12 },
      { header: 'Delivery Fee', key: 'deliveryFee', width: 14 },
      { header: 'Order Total', key: 'total', width: 12 },
      { header: 'Payment', key: 'paymentMethod', width: 12 },
      { header: 'Status', key: 'status', width: 18 },
      { header: 'Delivery Date', key: 'deliveryDate', width: 16 },
      { header: 'Date', key: 'date', width: 20 },
    ];

    orders.forEach((order) => {
      const normalizedOrder = normalizeOrder(order);
      const items = Array.isArray(normalizedOrder.items) && normalizedOrder.items.length
        ? normalizedOrder.items
        : [{ name: 'N/A', quantity: '', price: 0 }];

      items.forEach((item, index) => {
        const lineTotal = (item.price || 0) * (item.quantity || 0);
        const isFirstRow = index === 0;
        sheet.addRow({
          id: isFirstRow ? normalizedOrder.id : '',
          buyerName: isFirstRow ? (normalizedOrder.customer || normalizedOrder.address?.name || 'Buyer') : '',
          phone: isFirstRow ? (normalizedOrder.phone || '') : '',
          vegetable: item.name || 'N/A',
          quantity: `${item.quantity || 0} ${item.unit || ''}`.trim(),
          unitPrice: `₹${(item.price || 0).toFixed(2)}`,
          lineTotal: `₹${lineTotal.toFixed(2)}`,
          deliveryFee: isFirstRow ? `₹${(normalizedOrder.deliveryFee || 0).toFixed(2)}` : '',
          total: isFirstRow ? `₹${(normalizedOrder.total || 0).toFixed(2)}` : '',
          paymentMethod: isFirstRow ? (normalizedOrder.paymentMethod || 'COD').toUpperCase() : '',
          status: isFirstRow ? (normalizedOrder.status || 'Pending') : '',
          deliveryDate: isFirstRow ? (normalizedOrder.deliveryDate || 'TBD') : '',
          date: isFirstRow ? (normalizedOrder.timestamp ? new Date(normalizedOrder.timestamp).toLocaleString('en-IN') : '') : '',
        });
      });
    });

    // Format header row
    sheet.getRow(1).font = { bold: true, size: 12 };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD3D3D3' } };
    sheet.getRow(1).alignment = { horizontal: 'center', vertical: 'center' };

    // Auto-adjust column widths
    sheet.columns.forEach(column => {
      column.width = Math.min(column.width || 15, 30);
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="farmfura-orders-${new Date().toISOString().split('T')[0]}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error exporting orders:', error.message);
    res.status(500).json({ error: 'Failed to export orders' });
  }
});

router.delete('/orders/dispatched', (_req, res) => {
  updateDb((db) => {
    db.pendingOrders = (db.pendingOrders || []).filter(
      (order) => order.status?.toLowerCase() === 'pending'
    );
  });
  res.json({ success: true });
});

// ===== Vegetable Management =====

router.get('/categories', (_req, res) => {
  res.json(categories);
});

router.post('/vegetables', (req, res) => {
  const { name, category, unit, image, names } = req.body;

  // Validation
  if (!name?.trim() || !category || !unit || !image?.trim()) {
    return res.status(400).json({ error: 'Name, category, unit, and image are required.' });
  }

  if (!names?.en || !names?.kn || !names?.hi) {
    return res.status(400).json({ error: 'Multilingual names (EN, KN, HI) are required.' });
  }

  const validCategories = categories.filter((c) => c.id !== 'all').map((c) => c.id);
  if (!validCategories.includes(category)) {
    return res.status(400).json({ error: `Invalid category. Must be one of: ${validCategories.join(', ')}` });
  }

  const validUnits = ['kg', 'bundle', 'piece', 'pack'];
  if (!validUnits.includes(unit)) {
    return res.status(400).json({ error: `Invalid unit. Must be one of: ${validUnits.join(', ')}` });
  }

  const newVegetable = {
    id: Math.max(...products.map((p) => p.id), ...(getDb().customVegetables || []).map((v) => v.id), 0) + 1,
    name: name.trim(),
    category,
    unit,
    image: image.trim(),
    names: {
      en: names.en.trim(),
      kn: names.kn.trim(),
      hi: names.hi.trim(),
    },
  };

  updateDb((db) => {
    db.customVegetables = db.customVegetables || [];
    db.customVegetables.push(newVegetable);
  });

  res.status(201).json(newVegetable);
});

router.delete('/vegetables/:id', (req, res) => {
  const vegId = Number(req.params.id);
  const db = getDb();
  const customVegetables = db.customVegetables || [];
  const vegetableIndex = customVegetables.findIndex((v) => v.id === vegId);

  if (vegetableIndex === -1) {
    return res.status(404).json({ error: 'Custom vegetable not found.' });
  }

  updateDb((db) => {
    db.customVegetables.splice(vegetableIndex, 1);
    // Also remove price override if exists
    if (db.productOverrides?.[vegId] != null) delete db.productOverrides[vegId];
    if (db.productOverrides?.[String(vegId)] != null) delete db.productOverrides[String(vegId)];
    if (db.productDisplay?.[vegId] != null) delete db.productDisplay[vegId];
    if (db.productDisplay?.[String(vegId)] != null) delete db.productDisplay[String(vegId)];
  });

  res.json({ success: true, message: 'Vegetable deleted.' });
});

// ===== Delivery Charge Management =====

router.put('/delivery-charge', (req, res) => {
  const charge = Number(req.body.deliveryCharge);
  if (isNaN(charge) || charge < 0) {
    return res.status(400).json({ error: 'Delivery charge must be a non-negative number.' });
  }

  updateDb((db) => {
    db.settings = db.settings || {};
    db.settings.deliveryCharge = charge;
  });

  res.json({ deliveryCharge: charge, success: true });
});

export default router;
