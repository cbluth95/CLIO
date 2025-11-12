import { Router } from 'express';
import { logger } from '../utils/logger.js';

const router = Router();

// N8N Webhook for conversation processing
router.post('/conversation', async (req, res) => {
  try {
    const { userId, message, sessionId, webhookSecret } = req.body;

    // Verify webhook secret
    if (webhookSecret !== process.env.N8N_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    if (!userId || !message) {
      return res.status(400).json({ error: 'userId and message are required' });
    }

    // TODO: Implement conversation processing
    // For now, just echo back
    const response = {
      success: true,
      response: `Echo: ${message}`,
      sessionId: sessionId || `session_${Date.now()}`,
      knowledgeUpdated: true
    };

    logger.info('N8N conversation processed', { userId, sessionId });
    res.json(response);

  } catch (error) {
    logger.error('N8N conversation webhook error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// N8N Webhook for knowledge query only
router.post('/query-knowledge', async (req, res) => {
  try {
    const { userId, query, limit = 5, webhookSecret } = req.body;

    // Verify webhook secret
    if (webhookSecret !== process.env.N8N_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    if (!userId || !query) {
      return res.status(400).json({ error: 'userId and query are required' });
    }

    // TODO: Implement knowledge search
    const knowledge = [];

    res.json({
      success: true,
      knowledge,
      count: knowledge.length
    });

  } catch (error) {
    logger.error('N8N knowledge query webhook error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;