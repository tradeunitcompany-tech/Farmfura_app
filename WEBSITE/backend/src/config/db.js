import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', '..', '..', '..', 'SHARED_DATABASE', 'db.json');

const defaultDb = {
  users: {},
  otpSessions: {},
  adminOtpSessions: {},
  orders: [],
  pendingOrders: [],
  productOverrides: {},
  productDisplay: {},
  customVegetables: [],
  settings: {
    deliveryCharge: 15,
  },
};

function readDb() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const stored = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return {
        ...structuredClone(defaultDb),
        ...stored,
        settings: {
          ...defaultDb.settings,
          ...(stored.settings || {}),
        },
        productOverrides: stored.productOverrides || {},
        productDisplay: stored.productDisplay || {},
        customVegetables: stored.customVegetables || [],
      };
    }
  } catch {
    /* use default */
  }
  return structuredClone(defaultDb);
}

function writeDb(db) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

export function getDb() {
  return readDb();
}

export function updateDb(mutator) {
  const db = readDb();
  mutator(db);
  writeDb(db);
  return db;
}

export function getUser(phone) {
  const db = readDb();
  return db.users[phone] || null;
}

export function saveUser(phone, userData) {
  updateDb((db) => {
    db.users[phone] = { phone, ...userData };
  });
}
