import admin from 'firebase-admin';

function readServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const json = raw.replace(/^['"]|['"]$/g, '');
    const parsed = JSON.parse(json);
    if (!parsed?.client_email || !parsed?.private_key) return null;
    return parsed;
  } catch {
    console.warn('FIREBASE_SERVICE_ACCOUNT_JSON is invalid JSON. Firebase Admin is disabled.');
    return null;
  }
}

export function getFirebaseAdmin() {
  if (admin.apps.length) return admin;

  const serviceAccount = readServiceAccount();
  if (!serviceAccount) return null;

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  return admin;
}

export async function verifyFirebaseIdToken(idToken) {
  const firebaseAdmin = getFirebaseAdmin();
  if (!firebaseAdmin) {
    throw new Error('Firebase Admin is not configured on the server.');
  }
  return firebaseAdmin.auth().verifyIdToken(idToken);
}
