import { Router } from 'express';

const router = Router();

const RESPONSES = {
  en: {
    welcome: "Hello! I am your Farmfura Assistant. How can I help you today?",
    features: "Farmfura allows you to order fresh vegetables directly from farms. You can browse products, manage your cart, and track orders.",
    delivery: "We deliver every day between 7 AM and 10 AM. You can select your preferred slot during checkout.",
    unknown: "I'm not sure about that. Would you like to speak with our support team?"
  },
  hi: {
    welcome: "नमस्ते! मैं आपका फार्मफुरा सहायक हूँ। मैं आज आपकी क्या मदद कर सकता हूँ?",
    features: "फार्मफुरा आपको सीधे खेतों से ताज़ा सब्ज़ियाँ ऑर्डर करने की सुविधा देता है। आप उत्पाद ब्राउज़ कर सकते हैं और अपने ऑर्डर ट्रैक कर सकते हैं।",
    delivery: "हम हर दिन सुबह 7 बजे से 10 बजे के बीच डिलीवरी करते हैं। आप चेकआउट के दौरान अपना पसंदीदा समय चुन सकते हैं।",
    unknown: "मुझे इसके बारे में पक्का पता नहीं है। क्या आप हमारी सहायता टीम से बात करना चाहेंगे?"
  },
  kn: {
    welcome: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಫಾರ್ಮ್‌ಫುರಾ ಸಹಾಯಕ. ನಾನು ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    features: "ಫಾರ್ಮ್‌ಫುರಾ ನಿಮಗೆ ನೇರವಾಗಿ ಜಮೀನಿನಿಂದ ತಾಜಾ ತರಕಾರಿಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಲು ಅನುಮತಿಸುತ್ತದೆ. ನೀವು ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಬಹುದು ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್‌ಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಬಹುದು.",
    delivery: "ನಾವು ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 7 ರಿಂದ 10 ರ ನಡುವೆ ತಲುಪಿಸುತ್ತೇವೆ. ಚೆಕ್‌ಔಟ್ ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ ಆದ್ಯತೆಯ ಸಮಯವನ್ನು ನೀವು ಆಯ್ಕೆ ಮಾಡಬಹುದು.",
    unknown: "ನನಗೆ ಅದರ ಬಗ್ಗೆ ಖಚಿತವಿಲ್ಲ. ನೀವು ನಮ್ಮ ಬೆಂಬಲ ತಂಡದೊಂದಿಗೆ ಮಾತನಾಡಲು ಬಯಸುವಿರಾ?"
  }
};

router.post('/chat', (req, res) => {
  const { message, lang = 'en' } = req.body;
  const msg = message.toLowerCase();
  const langResponses = RESPONSES[lang] || RESPONSES.en;

  let response = langResponses.welcome;

  if (msg.includes('feature') || msg.includes('app') || msg.includes('क्या है')) {
    response = langResponses.features;
  } else if (msg.includes('delivery') || msg.includes('time') || msg.includes('समय')) {
    response = langResponses.delivery;
  } else if (msg.length > 5) {
    response = langResponses.unknown;
  }

  res.json({ response });
});

export default router;
