import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId: String,
  legacyId: Number,
  name: String,
  names: {
    en: String,
    kn: String,
    hi: String,
  },
  unit: String,
  image: String,
  price: Number,
  quantity: Number,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  legacyId: { type: String, index: true },
  buyerId: String,
  phone: { type: String, index: true },
  customer: String,
  items: [orderItemSchema],
  subtotal: Number,
  deliveryFee: Number,
  total: Number,
  address: mongoose.Schema.Types.Mixed,
  deliveryDate: String,
  deliverySlot: String,
  paymentMethod: String,
  paymentDetails: mongoose.Schema.Types.Mixed,
  status: {
    type: String,
    enum: ['Pending', 'Accepted', 'Packed', 'Out For Delivery', 'Delivered', 'Cancelled', 'Dispatched'],
    default: 'Pending',
    index: true,
  },
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
