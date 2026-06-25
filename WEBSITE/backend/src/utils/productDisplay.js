export function isProductDisplayed(db, productId) {
  const display = db.productDisplay || {};
  return display[productId] === true || display[String(productId)] === true;
}

export function getProductPrice(db, productId) {
  const overrides = db.productOverrides || {};
  const price = overrides[productId] ?? overrides[String(productId)];
  return price == null ? null : Number(price);
}

export function withDisplayFlag(db, product) {
  return {
    ...product,
    displayed: isProductDisplayed(db, product.id),
  };
}
