import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import { getUser, saveUser } from '../../config/db.js';

const router = Router();
router.use(authMiddleware);

router.get('/', (req, res) => {
  const user = getUser(req.user.phone);
  res.json(user?.addresses || []);
});

router.post('/', (req, res) => {
  const { name, address, city, pin, lat, lon } = req.body;
  if (!name?.trim() || !address?.trim() || !city?.trim() || !pin?.trim()) {
    return res.status(400).json({ error: 'All address fields are required.' });
  }
  let user = getUser(req.user.phone);
  if (!user) {
    saveUser(req.user.phone, { name: 'Valued Customer', addresses: [] });
    user = getUser(req.user.phone);
  }
  const newAddress = {
    id: Date.now(),
    name: name.trim(),
    address: address.trim(),
    city: city.trim(),
    pin: pin.trim(),
    ...(lat != null && lon != null ? { lat, lon } : {}),
  };
  const addresses = [...(user.addresses || []), newAddress];
  const updatedName = user.name === 'Valued Customer' || !user.name ? newAddress.name : user.name;
  saveUser(req.user.phone, { ...user, name: updatedName, addresses });
  res.status(201).json(newAddress);
});

export default router;
