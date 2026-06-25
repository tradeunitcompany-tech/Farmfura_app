import { routeAiTask } from './aiRouter.js';
import { getDb } from '../config/db.js';

/**
 * Enterprise Analytics & Anomaly Detection Engine
 */
export async function generateEnterpriseInsights() {
    const db = getDb();
    const orders = db.orders || [];

    // Perform raw data analysis
    const revenueByDay = {};
    orders.forEach(o => {
        const date = o.deliveryDate || 'TBD';
        revenueByDay[date] = (revenueByDay[date] || 0) + (o.total || 0);
    });

    const context = {
        totalOrders: orders.length,
        totalRevenue: orders.reduce((s, o) => s + (o.total || 0), 0),
        avgOrderValue: orders.length > 0 ? (orders.reduce((s, o) => s + (o.total || 0), 0) / orders.length) : 0,
        revenueTrend: revenueByDay
    };

    const prompt = `
        You are the Platform Chief Strategy Officer.
        Analyze this raw performance data:
        ${JSON.stringify(context)}

        Identify:
        1. Revenue Anomalies (spikes/drops)
        2. Growth Opportunities
        3. Strategic Recommendations

        Return a sophisticated JSON report.
    `;

    return await routeAiTask('ANALYTICS', context, [{ role: 'user', content: prompt }]);
}
