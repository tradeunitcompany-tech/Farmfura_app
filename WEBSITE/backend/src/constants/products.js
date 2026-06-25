const PRODUCT_IMAGE_BASE = '/images/products';

export function buildProductPlaceholder(name = 'Veg') {
  const label = String(name).replace(/[<>&"']/g, '').slice(0, 22);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e8f5e9"/><circle cx="200" cy="108" r="42" fill="#bbf7d0"/><text x="200" y="210" fill="#166534" font-family="Arial,sans-serif" font-size="20" font-weight="700" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function productImage(file) {
  return file ? `${PRODUCT_IMAGE_BASE}/${file}` : null;
}

export function resolveProductImage(product) {
  const image = String(product?.image || '').trim();
  if (image && !image.includes('kishansharathgowda23-oss/farmfura-images') && !image.startsWith('data:image/')) {
    return image;
  }
  return buildProductPlaceholder(product?.name || 'Veg');
}

export const categories = [
  { id: 'all', names: { en: 'All', kn: 'ಎಲ್ಲಾ', hi: 'सब' } },
  { id: 'leafy', names: { en: '🥬 Leafy Greens', kn: '🥬 ಸೊಪ್ಪುಗಳು', hi: '🥬 पत्तेदार सब्जियां' } },
  { id: 'root', names: { en: '🥔 Roots & Tubers', kn: '🥔 ಬೇರುಗಳು', hi: '🥔 जड़ें और कंद' } },
  { id: 'other', names: { en: '🥕 Other Vegetables', kn: '🥕 ಇತರೆ ತರಕಾರಿಗಳು', hi: '🥕 अन्य सब्जियां' } },
  { id: 'exotic_herb', names: { en: '🌿 Exotics & Herbs', kn: '🌿 ವಿಶೇಷ ಮತ್ತು ಗಿಡಮೂಲಿಕೆಗಳು', hi: '🌿 विदेशी और जड़ी बूटी' } },
];

export const products = [
  { id: 16, name: 'Amaranth leaves', category: 'leafy', unit: 'bundle', image: productImage('amarnath-leaves.png'), names: { kn: 'ದಂಟಿನ ಸೊಪ್ಪ', hi: 'चौलाई' } },
  { id: 28, name: 'Ash Gourd', category: 'other', unit: 'kg', image: productImage('ash-ground.png'), names: { kn: 'ಬೂದುಗುಂಬಳ', hi: 'पेठा' } },
  { id: 45, name: 'Bamboo Shoot', category: 'other', unit: 'kg', image: null, names: { kn: 'ಬಿದಿರು ಚಿಗುರು', hi: 'बांस की शाखा' } },
  { id: 46, name: 'Banana Stem', category: 'other', unit: 'kg', image: null, names: { kn: 'ಬಾಳೆ ದಿಂಡು', hi: 'केले का तना' } },
  { id: 8, name: 'Beans', category: 'other', unit: 'kg', image: productImage('beans.png'), names: { kn: 'ಹುರುಳಿಕಾಯಿ', hi: 'फलियां' } },
  { id: 52, name: 'Beetroot', category: 'root', unit: 'kg', image: productImage('beetroot.png'), names: { kn: 'ಬೀಟ್ರೂಟ್', hi: 'चुकंदर' } },
  { id: 26, name: 'Bitter Gourd', category: 'other', unit: 'kg', image: productImage('bitter-gourd.png'), names: { kn: 'ಹಾಗಲಕಾಯಿ', hi: 'करेला' } },
  { id: 24, name: 'Bottle Gourd', category: 'other', unit: 'kg', image: productImage('bottle-gourd.png'), names: { kn: 'ಸೋರೆಕಾಯಿ', hi: 'लौकी' } },
  { id: 6, name: 'Brinjal', category: 'other', unit: 'kg', image: productImage('brinjal.png'), names: { kn: 'ಬದನೆಕಾಯಿ', hi: 'बैंगन' } },
  { id: 29, name: 'Broad Beans', category: 'other', unit: 'kg', image: productImage('broad-bans.png'), names: { kn: 'ಅವರೆಕಾಯಿ', hi: 'सेम फली' } },
  { id: 44, name: 'Broccoli', category: 'other', unit: 'kg', image: productImage('broccoli.png'), names: { kn: 'ಬ್ರೊಕೋಲಿ', hi: 'ब्रोकोली' } },
  { id: 22, name: 'Cabbage', category: 'other', unit: 'kg', image: productImage('cabbage.png'), names: { kn: 'ಎಲೆಕೋಸು', hi: 'पत्ता गोभी' } },
  { id: 18, name: 'Capsicum (bell pepper)', category: 'other', unit: 'kg', image: productImage('capsium.png'), names: { kn: 'ದೊಣ್ಣೆ ಮೆಣಸಿನಕಾಯಿ', hi: 'शिमला मिर्च' } },
  { id: 4, name: 'Carrot', category: 'root', unit: 'kg', image: productImage('carrot.png'), names: { kn: 'ಕ್ಯಾರೆಟ್', hi: 'गाजर' } },
  { id: 7, name: 'Cauliflower', category: 'other', unit: 'kg', image: productImage('cauliflower.png'), names: { kn: 'ಹೂಕೋಸು', hi: 'फूलगोभी' } },
  { id: 32, name: 'Cluster Bean', category: 'other', unit: 'kg', image: productImage('cluster-bean.png'), names: { kn: 'ಗೋರಿಕಾಯಿ', hi: 'गवार फली' } },
  { id: 12, name: 'Coconut', category: 'other', unit: 'piece', image: productImage('coconut.png'), names: { kn: 'ತೆಂಗಿನಕಾಯಿ', hi: 'नारियल' } },
  { id: 34, name: 'Colocasia', category: 'root', unit: 'kg', image: productImage('colocasia.png'), names: { kn: 'ಕೆಸುವಿನ ಗಡ್ಡೆ', hi: 'अरबी' } },
  { id: 27, name: 'Coriander leaves', category: 'leafy', unit: 'bundle', image: productImage('coriander-leaves.png'), names: { kn: 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು', hi: 'धनिया पत्ती' } },
  { id: 30, name: 'Cowpea', category: 'other', unit: 'kg', image: productImage('cowpea.png'), names: { kn: 'ಅಲಸಂದೆ', hi: 'लोबिया' } },
  { id: 19, name: 'Cucumber', category: 'other', unit: 'kg', image: productImage('cucumber.png'), names: { kn: 'ಸೌತೆಕಾಯಿ', hi: 'खीरा' } },
  { id: 37, name: 'Curry leaves', category: 'exotic_herb', unit: 'bundle', image: productImage('curry-leaves.png'), names: { kn: 'ಕರಿಬೇವು', hi: 'करी पत्ता' } },
  { id: 17, name: 'Dill Leaves', category: 'leafy', unit: 'bundle', image: productImage('dill-leaves.png'), names: { kn: 'ಸಬ್ಬಸಿಗೆ ಸೊಪ್ಪು', hi: 'सोआ' } },
  { id: 51, name: 'Egg', category: 'other', unit: 'piece', image: productImage('egg.png'), names: { kn: 'ಮೊಟ್ಟೆ', hi: 'अंडा' } },
  { id: 35, name: 'Elephant Foot Yam', category: 'root', unit: 'kg', image: productImage('elephant-foot.png'), names: { kn: 'ಸುವರ್ಣಗೆಡ್ಡೆ', hi: 'जिमीकंद' } },
  { id: 14, name: 'Fenugreek (methi) leaves', category: 'leafy', unit: 'bundle', image: productImage('fenugreek-leaves.png'), names: { kn: 'ಮೆಂತ್ಯ', hi: 'मेथी' } },
  { id: 10, name: 'Garlic', category: 'exotic_herb', unit: 'kg', image: productImage('garlic.png'), names: { kn: 'ಬೆಳ್ಳುಳ್ಳಿ', hi: 'लहसुन' } },
  { id: 11, name: 'Ginger', category: 'exotic_herb', unit: 'kg', image: productImage('ginger.png'), names: { kn: 'ಶುಂಠಿ', hi: 'अदरक' } },
  { id: 50, name: 'Green Brinjal', category: 'other', unit: 'kg', image: productImage('green-brinjal.png'), names: { kn: 'ಹಸಿರು ಬದನೆಕಾಯಿ', hi: 'हरा बैंगन' } },
  { id: 20, name: 'Green Chilly', category: 'exotic_herb', unit: 'kg', image: productImage('green-chilli.png'), names: { kn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', hi: 'हरी मिर्च' } },
  { id: 48, name: 'Green Onion', category: 'exotic_herb', unit: 'bundle', image: productImage('green-onion.png'), names: { kn: 'ಈರುಳ್ಳಿ ಹೂವು', hi: 'हरा प्याज' } },
  { id: 31, name: 'Ivy Gourd', category: 'other', unit: 'kg', image: productImage('ivy-gourd.png'), names: { kn: 'ತೊಂಡೆಕಾಯಿ', hi: 'कुंदरू' } },
  { id: 5, name: 'Ladies Finger', category: 'other', unit: 'kg', image: productImage('ladies-finger.png'), names: { kn: 'ಬೆಂಡೆಕಾಯಿ', hi: 'भिंडी' } },
  { id: 9, name: 'Lemon', category: 'exotic_herb', unit: 'piece', image: productImage('lemon.png'), names: { kn: 'ನಿಂಬೆ', hi: 'नींबू' } },
  { id: 43, name: 'Lettuce', category: 'leafy', unit: 'bundle', image: productImage('lettuce.png'), names: { kn: 'ಲೆಟ್ಯೂಸ್', hi: 'सलाद पत्ता' } },
  { id: 38, name: 'Mint leaves', category: 'exotic_herb', unit: 'bundle', image: productImage('mint-leaves.png'), names: { kn: 'ಪುದೀನಾ', hi: 'पुदीना' } },
  { id: 36, name: 'Moringa (drumstick)', category: 'other', unit: 'kg', image: productImage('moringa.png'), names: { kn: 'ನುಗ್ಗೆಕಾಯಿ', hi: 'सहजन' } },
  { id: 39, name: 'Mushroom', category: 'exotic_herb', unit: 'pack', image: productImage('mushroom.png'), names: { kn: 'ಅಣಬೆ', hi: 'मशरुम' } },
  { id: 15, name: 'Mustard Greens (Sarson)', category: 'leafy', unit: 'bundle', image: productImage('mustard-green.png'), names: { kn: 'ಸಾಸಿವೆ ಸೊಪ್ಪು', hi: 'सरसों का साग' } },
  { id: 3, name: 'Onion', category: 'root', unit: 'kg', image: productImage('onion.png'), names: { kn: 'ಈರುಳ್ಳಿ', hi: 'प्याज' } },
  { id: 41, name: 'Peas', category: 'other', unit: 'kg', image: productImage('peas.png'), names: { kn: 'ಬಟಾಣಿ', hi: 'मटर' } },
  { id: 2, name: 'Potato', category: 'root', unit: 'kg', image: productImage('potato.png'), names: { kn: 'ಆಲೂಗಡ್ಡೆ', hi: 'आलू' } },
  { id: 23, name: 'Pumpkin', category: 'other', unit: 'kg', image: productImage('pumpkin.png'), names: { kn: 'ಕುಂಬಳಕಾಯಿ', hi: 'कद्दू' } },
  { id: 21, name: 'Radish', category: 'root', unit: 'kg', image: productImage('radish.png'), names: { kn: 'ಮೂಲಂಗಿ', hi: 'मूली' } },
  { id: 25, name: 'Ridge Gourd', category: 'other', unit: 'kg', image: productImage('ridge-gourd.png'), names: { kn: 'ಹೀರೆಕಾಯಿ', hi: 'तुरई' } },
  { id: 13, name: 'Spinach', category: 'leafy', unit: 'bundle', image: productImage('spinach.png'), names: { kn: 'ಪಾಲಕ್', hi: 'पालक' } },
  { id: 33, name: 'Sweet Potato', category: 'root', unit: 'kg', image: productImage('sweet-potato.png'), names: { kn: 'ಸಿಹಿ ಗೆಣಸು', hi: 'शकरकंद' } },
  { id: 42, name: 'Sweet Corn', category: 'other', unit: 'piece', image: productImage('sweet-corn.png'), names: { kn: 'ಮುಸುಕಿನ ಜೋಳ', hi: 'मीठा मक्का' } },
  { id: 1, name: 'Tomato', category: 'other', unit: 'kg', image: productImage('tomato.png'), names: { kn: 'ಟೊಮೆಟೊ', hi: 'टमाटर' } },
  { id: 40, name: 'Turnip', category: 'root', unit: 'kg', image: productImage('turnip.png'), names: { kn: 'ನವಿಲುಕೋಸು', hi: 'शलजम' } },
  { id: 47, name: 'Unripe Jackfruit', category: 'other', unit: 'kg', image: null, names: { kn: 'ಹಲಸಿನಕಾಯಿ', hi: 'कच्चा कटहल' } },
  { id: 49, name: 'Unripe Tamarind', category: 'exotic_herb', unit: 'kg', image: null, names: { kn: 'ಹುಣಸೆಕಾಯಿ', hi: 'कच्ची इमली' } },
].sort((a, b) => a.name.localeCompare(b.name));
