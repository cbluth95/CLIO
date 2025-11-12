import { Router } from 'express';
import openaiService from '../services/openai.js';
import { logger } from '../utils/logger.js';

const router = Router();

// Send text message
router.post('/message', async (req, res) => {
  try {
    const { message, context = [], userId = 'anonymous' } = req.body;
    
    logger.info(`Processing message from ${userId}: ${message}`);
    
    // Get OpenAI response
    const aiResponse = await openaiService.chatCompletion(message, context);
    
    if (!aiResponse.success) {
      return res.status(500).json({ 
        error: 'Failed to get AI response',
        details: aiResponse.error 
      });
    }

    // TODO: Later add N8N workflow integration here
    // TODO: Later add knowledge extraction and storage
    
    res.json({
      success: true,
      response: aiResponse.response,
      sessionId: `session_${Date.now()}`,
      usage: aiResponse.usage,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    logger.error('Conversation error:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// Get conversation history
router.get('/history', async (req, res) => {
  try {
    // TODO: Implement history retrieval
    res.json({
      success: true,
      conversations: [],
      total: 0
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get conversation history' });
  }
});

export default router;