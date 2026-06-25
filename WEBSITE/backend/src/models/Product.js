import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  legacyId: { type: Number, index: true },
  name: { type: String, required: true },
  names: {
    en: String,
    kn: String,
    hi: String,
  },
  category: { type: String, required: true },
  unit: { type: String, enum: ['kg', 'bundle', 'piece', 'pack'], required: true },
  image: String,
  price: Number,
  stock: { type: Number, default: 0 },
  isCustom: { type: Boolean, default: false },
  inStock: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
