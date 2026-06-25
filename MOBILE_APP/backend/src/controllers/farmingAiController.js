.JS import { routeAiTask } from '../services/aiRouter.js';
import { getDb } from '../config/db.js';

export async function getFarmingAdvice(req, res) {
    const { question, lang = 'en', userContext = {} } = req.body;
    try {
        const prompt = `
            User context: ${JSON.stringify(userContext)}
            Question: ${question}

            Provide detailed advice in ${lang} regarding:
            1. Crop recommendations
            2. Soil & Water management
            3. Seasonal planning

            Keep the response structured and actionable for a farmer.
        `;

        const response = await routeAiTask('FARMING_GUIDANCE', {}, [{ role: 'user', content: prompt }]);
        res.json({ response });
    } catch (error) {
        res.status(500).json({ error: 'Farming AI Engine failed' });
    }
}
