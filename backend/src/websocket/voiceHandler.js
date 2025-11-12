import { logger } from '../utils/logger.js';
import openaiService from '../services/openai.js';

export const setupWebSocket = (io) => {
  // Simplified auth for development
  io.use(async (socket, next) => {
    try {
      // For now, accept all connections
      socket.data.user = { id: 'user_123', email: 'user@example.com' };
      next();
    } catch (error) {
      logger.error('WebSocket auth error:', error);
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.user?.id;
    logger.info(`WebSocket connected: ${userId}`, { socketId: socket.id });

    // Join user-specific room
    socket.join(`user:${userId}`);

    // Handle text chat messages
    socket.on('userMessage', async (data) => {
      try {
        const { message, userId: requestUserId, context = [] } = data;
        logger.info(`Received message from ${requestUserId}: ${message}`);
        
        // Get OpenAI response
        const aiResponse = await openaiService.chatCompletion(message, context);
        
        if (aiResponse.success) {
          socket.emit('aiResponse', {
            message: aiResponse.response,
            timestamp: new Date().toISOString(),
            usage: aiResponse.usage
          });
          logger.info(`Sent AI response to ${requestUserId}`);
        } else {
          socket.emit('aiResponse', {
            message: 'Sorry, I encountered an error processing your message. Please try again.',
            timestamp: new Date().toISOString(),
            error: true
          });
          logger.error('AI response failed:', aiResponse.error);
        }
      } catch (error) {
        logger.error('Chat message error:', error);
        socket.emit('aiResponse', {
          message: 'Sorry, something went wrong. Please try again.',
          timestamp: new Date().toISOString(),
          error: true
        });
      }
    });

    // Handle voice session start
    socket.on('voice:start-session', async (data) => {
      try {
        const sessionId = `session_${Date.now()}`;
        socket.emit('voice:session-started', { sessionId });
        logger.info(`Voice session started: ${sessionId}`, { userId, socketId: socket.id });
      } catch (error) {
        logger.error('Failed to start voice session:', error);
        socket.emit('voice:error', { message: 'Failed to start voice session' });
      }
    });

    // Handle voice messages (audio buffer)
    socket.on('voiceMessage', async (data) => {
      try {
        const { audio, userId: requestUserId, format = 'wav', voice = 'alloy' } = data;
        logger.info(`Received voice message from ${requestUserId}, format: ${format}, audio size: ${audio.length} chars`);
        
        // Convert base64 to buffer
        const audioBuffer = Buffer.from(audio, 'base64');
        logger.info(`Audio buffer size: ${audioBuffer.length} bytes`);
        
        // Transcribe with OpenAI Whisper
        const transcription = await openaiService.transcribeAudio(audioBuffer, format);
        
        if (transcription.success) {
          logger.info(`Transcription: ${transcription.transcription}`);
          
          // Get AI response to the transcribed text
          const aiResponse = await openaiService.chatCompletion(transcription.transcription);
          
          if (aiResponse.success) {
            // Generate speech from AI response with selected voice
            const speech = await openaiService.textToSpeech(aiResponse.response, voice);
            
            socket.emit('voiceResponse', {
              transcription: transcription.transcription,
              message: aiResponse.response,
              audioUrl: speech.success ? `data:audio/mp3;base64,${speech.audio.toString('base64')}` : null,
              timestamp: new Date().toISOString()
            });
            
            logger.info(`Sent voice response to ${requestUserId}`);
          } else {
            socket.emit('voiceResponse', {
              transcription: transcription.transcription,
              message: 'Sorry, I encountered an error processing your message.',
              timestamp: new Date().toISOString(),
              error: true
            });
          }
        } else {
          socket.emit('voiceResponse', {
            message: 'Sorry, I could not understand your audio. Please try again.',
            timestamp: new Date().toISOString(),
            error: true
          });
          logger.error('Transcription failed:', transcription.error);
        }
      } catch (error) {
        logger.error('Voice message error:', error);
        socket.emit('voiceResponse', {
          message: 'Sorry, something went wrong with voice processing.',
          timestamp: new Date().toISOString(),
          error: true
        });
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      try {
        logger.info(`WebSocket disconnected: ${userId}`, { socketId: socket.id });
      } catch (error) {
        logger.error('Error during disconnect cleanup:', error);
      }
    });
  });
};