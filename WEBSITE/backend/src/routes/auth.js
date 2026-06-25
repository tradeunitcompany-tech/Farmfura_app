import { Router } from 'express';
import crypto from 'crypto';
import { signAdminToken, signToken } from '../middleware/auth.js';
import { getDb, getUser, saveUser, updateDb } from '../config/db.js';
import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js';
import { isMongoEnabled } from '../config/mongo.js';
import User from '../models/User.js';
import { ADMIN_OTP_SESSION_KEY, adminSendOtpResponse } from '../utils/adminOtp.js';

const router = Router();
const ADMIN_PHONE_PEPPER = process.env.ADMIN_PHONE_PEPPER
  || 'farmfura-admin-phone-pepper-v1';
const ADMIN_PHONE_HASH = process.env.ADMIN_PHONE_HASH
  || '80f0285cea1d1b8e107a11a01ab7a991e73f92ca0b1d648dc0cb9f36426473c9';
const ADMIN_OTP_TTL_MS = 5 * 60 * 1000;

function hashOtp(value) {
  return crypto.createHmac('sha256', ADMIN_PHONE_PEPPER)
    .update(`admin-otp:${String(value)}`)
    .digest('hex');
}

function hashPhone(value) {
  return crypto.createHmac('sha256', ADMIN_PHONE_PEPPER).update(String(value)).digest('hex');
}

function hashesMatch(left, right) {
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

router.post('/send-otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  if (!/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }

  const isAdminPhone = hashesMatch(hashPhone(phone), ADMIN_PHONE_HASH);
  if (isAdminPhone) {
    const existingSession = getDb().adminOtpSessions?.[ADMIN_OTP_SESSION_KEY];
    if (existingSession && Date.now() - existingSession.createdAt < 30 * 1000) {
      return res.status(429).json({ error: 'Please wait 30 seconds before requesting another OTP.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    updateDb((db) => {
      db.adminOtpSessions = { [ADMIN_OTP_SESSION_KEY]: {
        otpHash: hashOtp(otp),
        createdAt: Date.now(),
        attempts: 0,
      } };
    });

    console.log(`Farmfura admin OTP from buyer login: ${otp}`);
    return res.json(adminSendOtpResponse(otp));
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  updateDb((db) => {
    db.otpSessions[phone] = { otp, createdAt: Date.now() };
  });
  console.log(`Farmfura OTP for ${phone}: ${otp}`);
  res.json({ message: `OTP sent to ${phone}` });
});

router.post('/firebase-login', async (req, res) => {
  try {
    const idToken = String(req.body.idToken || '');
    if (!idToken) {
      return res.status(400).json({ error: 'Firebase ID token is required.' });
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    const phone = String(decoded.phone_number || '').replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ error: 'Firebase token does not contain a valid Indian mobile number.' });
    }

    if (hashesMatch(hashPhone(phone), ADMIN_PHONE_HASH)) {
      return res.status(403).json({
        error: 'Admin accounts must verify OTP from the login screen before opening the admin panel.',
      });
    }

    let user = getUser(phone);
    if (!user) {
      saveUser(phone, {
        firebaseUid: decoded.uid,
        name: decoded.name || 'Valued Customer',
        addresses: [],
      });
      user = getUser(phone);
    }

    if (isMongoEnabled()) {
      await User.updateOne(
        { phone },
        {
          $setOnInsert: {
            phone,
            role: 'buyer',
            addresses: [],
          },
          $set: {
            firebaseUid: decoded.uid,
            name: user.name || decoded.name || 'Valued Customer',
          },
        },
        { upsert: true }
      );
    }

    const token = signToken(phone);
    return res.json({
      token,
      user: {
        phone: user.phone,
        name: user.name,
        firebaseUid: user.firebaseUid,
        addresses: user.addresses || [],
      },
    });
  } catch (error) {
    return res.status(401).json({ error: error.message || 'Firebase login failed.' });
  }
});

router.post('/verify-otp', (req, res) => {
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  const otp = String(req.body.otp || '').replace(/\D/g, '');
  const isAdminPhone = /^\d{10}$/.test(phone) && hashesMatch(hashPhone(phone), ADMIN_PHONE_HASH);
  if (isAdminPhone) {
    const session = getDb().adminOtpSessions?.[ADMIN_OTP_SESSION_KEY];
    const expired = !session || Date.now() - session.createdAt > ADMIN_OTP_TTL_MS;
    const validOtp = /^\d{6}$/.test(otp)
      && session?.otpHash
      && hashesMatch(hashOtp(otp), session.otpHash);
    const tooManyAttempts = (session?.attempts || 0) >= 5;
    if (expired || !validOtp || tooManyAttempts) {
      updateDb((db) => {
        db.adminOtpSessions = db.adminOtpSessions || {};
        if (db.adminOtpSessions[ADMIN_OTP_SESSION_KEY]) {
          db.adminOtpSessions[ADMIN_OTP_SESSION_KEY].attempts = (db.adminOtpSessions[ADMIN_OTP_SESSION_KEY].attempts || 0) + 1;
        }
      });
      const reason = expired
        ? 'OTP expired. Tap Continue again to get a new code.'
        : tooManyAttempts
          ? 'Too many failed attempts. Request a new OTP.'
          : 'Incorrect OTP. Use the latest code shown after tapping Continue.';
      return res.status(400).json({ error: reason });
    }

    updateDb((db) => {
      delete db.adminOtpSessions[ADMIN_OTP_SESSION_KEY];
    });
    return res.json({
      admin: true,
      token: signAdminToken(ADMIN_PHONE_HASH),
      redirectTo: '/admin',
    });
  }

  const session = getDb().otpSessions[phone];
  const isExpired = !session || Date.now() - session.createdAt > 5 * 60 * 1000;
  if (isExpired || session.otp !== otp) {
    return res.status(400).json({ error: 'Invalid OTP.' });
  }
  let user = getUser(phone);
  if (!user) {
    saveUser(phone, { name: 'Valued Customer', addresses: [] });
    user = getUser(phone);
  }
  updateDb((d) => {
    delete d.otpSessions[phone];
  });
  const token = signToken(phone);
  res.json({
    token,
    user: {
      phone: user.phone,
      name: user.name,
      addresses: user.addresses || [],
    },
  });
});

export default router;
