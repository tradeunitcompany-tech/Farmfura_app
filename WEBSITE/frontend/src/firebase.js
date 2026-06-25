import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);
const app = hasFirebaseConfig ? initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;

export function isFirebaseAuthReady() {
  return Boolean(auth);
}

export function getOrCreateRecaptcha(containerId = 'firebase-recaptcha') {
  if (!auth) throw new Error('Firebase is not configured.');
  if (!window.farmfuraRecaptchaVerifier) {
    window.farmfuraRecaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
    });
  }
  return window.farmfuraRecaptchaVerifier;
}

export async function sendFirebaseOtp(phone) {
  const verifier = getOrCreateRecaptcha();
  const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
  window.farmfuraConfirmationResult = await signInWithPhoneNumber(auth, formattedPhone, verifier);
  return { message: `OTP sent to ${formattedPhone}` };
}

export async function verifyFirebaseOtp(otp) {
  if (!window.farmfuraConfirmationResult) {
    throw new Error('Please request OTP first.');
  }
  const credential = await window.farmfuraConfirmationResult.confirm(otp);
  return credential.user.getIdToken();
}
