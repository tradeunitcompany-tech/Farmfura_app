import { Router } from 'express';
import { categories, products, resolveProductImage } from '../../constants/products.js';
import { getDb } from '../../config/db.js';
import { getProductPrice, isProductDisplayed } from '../../utils/productDisplay.js';

const router = Router();

// Helper to merge static and custom vegetables
function getAllProducts(db) {
  const customVegetables = db.customVegetables || [];
  return [...products, ...customVegetables];
}

router.get('/categories', (_req, res) => {
  res.json(categories);
});

router.get('/', (req, res) => {
  const category = req.query.category || 'all';
  const search = (req.query.search || '').toLowerCase().trim();
  const db = getDb();
  const allProducts = getAllProducts(db);

  let list = allProducts
    .map((product) => ({
      ...product,
      image: resolveProductImage(product),
      price: getProductPrice(db, product.id),
    }))
    .filter((product) => product.price != null && isProductDisplayed(db, product.id));
  if (category !== 'all') {
    list = list.filter((p) => p.category === category);
  }
  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        (p.names?.kn && p.names.kn.toLowerCase().includes(search)) ||
        (p.names?.hi && p.names.hi.toLowerCase().includes(search))
    );
  }
  res.json(list);
});

router.get('/:id', (req, res) => {
  const productId = Number(req.params.id);
  const db = getDb();
  const allProducts = getAllProducts(db);
  const product = allProducts.find((p) => p.id === productId);
  
  if (!product) return res.status(404).json({ error: 'Product not found' });
  
  const price = getProductPrice(db, productId);

  if (price == null || !isProductDisplayed(db, productId)) {
    return res.status(404).json({ error: 'Product price not set by admin' });
  }

  res.json({ ...product, image: resolveProductImage(product), price });
});

export default router;
