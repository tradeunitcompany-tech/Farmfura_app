import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  firebaseUid: { type: String, index: true, sparse: true },
  phone: { type: String, required: true, unique: true, index: true },
  name: { type: String, default: 'Valued Customer' },
  role: { type: String, enum: ['buyer', 'admin'], default: 'buyer' },
  addresses: [{
    id: Number,
    name: String,
    address: String,
    city: String,
    pin: String,
    lat: Number,
    lon: Number,
  }],
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
