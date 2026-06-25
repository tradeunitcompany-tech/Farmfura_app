import { routeAiTask } from '../services/aiRouter.js';
import { generateEnterpriseInsights } from '../services/analyticsEngine.js';
import { getDb } from '../config/db.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { isMongoEnabled } from '../config/mongo.js';

export async function getAiInsights(req, res) {
  try {
    const aiResponse = await generateEnterpriseInsights();

    // Clean JSON if AI adds markdown
    const jsonString = aiResponse.match(/\{[\s\S]*\}/)?.[0] || aiResponse;
    res.json(JSON.parse(jsonString));
  } catch (error) {
    console.error('AI Insight Error:', error.message);
    res.status(500).json({ error: 'Failed to generate enterprise AI insights' });
  }
}

export async function adminAiChat(req, res) {
  const { message, lang = 'en' } = req.body;
  try {
    const db = getDb();
    const prompt = `
      User Language: ${lang}
      Question: ${message}
      Context: Platform Admin
    `;

    const response = await routeAiTask('SUPPORT', {}, [{ role: 'user', content: prompt }]);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ error: 'Admin AI Chat failed' });
  }
}
