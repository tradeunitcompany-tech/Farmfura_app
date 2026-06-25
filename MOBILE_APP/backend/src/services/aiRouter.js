import { getGroqCompletion } from './groqService.js';

const MODELS = {
    FAST: 'llama3-8b-8192',
    REASONING: 'llama-3.3-70b-versatile',
    LONG_CONTEXT: 'llama-3.1-70b-versatile',
    CODING: 'llama3-70b-8192',
    ANALYTICAL: 'deepseek-r1-distill-llama-70b'
};

/**
 * Enterprise AI Router
 * Automatically selects the best model for a given task.
 */
export async function routeAiTask(task, context, messages) {
    let model = MODELS.FAST;

    switch (task) {
        case 'ANALYTICS':
        case 'FORECASTING':
            model = MODELS.ANALYTICAL;
            break;
        case 'FARMING_GUIDANCE':
            model = MODELS.REASONING;
            break;
        case 'REPORT_GENERATION':
            model = MODELS.LONG_CONTEXT;
            break;
        case 'RECOMMENDATIONS':
            model = MODELS.REASONING;
            break;
        default:
            model = MODELS.FAST;
    }

    console.log(`[AI Router] Routing task "${task}" to model "${model}"`);

    // Prepare system prompt based on task
    const systemPrompts = {
        'ANALYTICS': 'You are a Senior Business Data Scientist. Analyze the data strictly for business growth.',
        'FARMING_GUIDANCE': 'You are an Expert Agronomist. Provide scientifically backed farming advice.',
        'SUPPORT': 'You are a helpful Farmfura Support Assistant. Be concise and friendly.',
        'REPORT': 'You are a Business Analyst. Generate detailed, structured reports.'
    };

    const fullMessages = [
        { role: 'system', content: systemPrompts[task] || systemPrompts['SUPPORT'] },
        ...messages
    ];

    return await getGroqCompletion(fullMessages, model);
}
