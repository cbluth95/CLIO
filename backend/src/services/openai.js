import OpenAI from 'openai';
import { logger } from '../utils/logger.js';

class OpenAIService {
  constructor() {
    // Don't initialize client in constructor
    this.client = null;
    this.initialized = false;
  }

  initializeClient() {
    if (this.initialized) return; // Already initialized
    
    const apiKey = process.env.OPENAI_API_KEY;
    
    logger.info(`Environment check: NODE_ENV=${process.env.NODE_ENV}, PORT=${process.env.PORT}`);
    logger.info(`API Key check: ${apiKey ? 'PRESENT (length: ' + apiKey.length + ')' : 'MISSING'}`);
    
    if (!apiKey || apiKey === 'your_openai_key_here') {
      logger.warn('OpenAI API key not configured. Chat features will be disabled.');
      this.initialized = true; // Mark as initialized even if failed
      return;
    }

    this.client = new OpenAI({
      apiKey: apiKey,
    });
    
    this.initialized = true;
    logger.info('✅ OpenAI service initialized successfully');
  }

  ensureClient() {
    if (!this.initialized) {
      this.initializeClient();
    }
    
    if (!this.client) {
      throw new Error('OpenAI client not initialized. Please check your API key configuration.');
    }
  }

  async chatCompletion(message, context = []) {
    try {
      this.ensureClient();
      
      // Build messages array with proper format
      const messages = [
        {
          role: 'system',
          content: `You are CLIO, a personalized AI conversation assistant. You are intelligent, helpful, and remember context from previous conversations. Respond naturally and conversationally.`
        }
      ];
      
      // Process context array and ensure proper message format
      if (Array.isArray(context) && context.length > 0) {
        for (const contextItem of context) {
          // Handle different context formats
          if (typeof contextItem === 'object' && contextItem.text && contextItem.sender) {
            messages.push({
              role: contextItem.sender === 'user' ? 'user' : 'assistant',
              content: contextItem.text
            });
          } else if (typeof contextItem === 'object' && contextItem.role && contextItem.content) {
            // Already in correct format
            messages.push(contextItem);
          } else if (typeof contextItem === 'string') {
            // Treat as user message if just a string
            messages.push({
              role: 'user',
              content: contextItem
            });
          }
        }
      }
      
      // Add the current user message
      messages.push({
        role: 'user',
        content: message
      });

      logger.info(`Sending ${messages.length} messages to OpenAI`);

      const completion = await this.client.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
      });

      return {
        success: true,
        response: completion.choices[0].message.content,
        usage: completion.usage
      };
    } catch (error) {
      logger.error('OpenAI chat completion error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async transcribeAudio(audioBuffer, format = 'wav') {
    try {
      this.ensureClient();
      
      // Import necessary modules
      const fs = await import('fs');
      const path = await import('path');
      const os = await import('os');
      
      // Determine file extension based on format
      let fileExtension = 'wav';
      if (format.includes('webm')) {
        fileExtension = 'webm';
      } else if (format.includes('mp3')) {
        fileExtension = 'mp3';
      } else if (format.includes('ogg')) {
        fileExtension = 'ogg';
      }
      
      // Create a temporary file
      const tempDir = os.tmpdir();
      const tempFilePath = path.join(tempDir, `audio_${Date.now()}.${fileExtension}`);
      
      logger.info(`Processing audio: ${audioBuffer.length} bytes, format: ${format}, temp file: ${tempFilePath}`);
      
      // Write buffer to temporary file
      await fs.promises.writeFile(tempFilePath, audioBuffer);
      
      // Create a readable stream from the file
      const fileStream = fs.createReadStream(tempFilePath);
      
      const transcription = await this.client.audio.transcriptions.create({
        file: fileStream,
        model: 'whisper-1',
      });

      // Clean up temporary file
      try {
        await fs.promises.unlink(tempFilePath);
      } catch (cleanupError) {
        logger.warn('Failed to clean up temp audio file:', cleanupError);
      }

      return {
        success: true,
        transcription: transcription.text
      };
    } catch (error) {
      logger.error('OpenAI transcription error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async textToSpeech(text, voice = 'alloy') {
    try {
      this.ensureClient();
      
      const mp3 = await this.client.audio.speech.create({
        model: 'tts-1',
        voice: voice,
        input: text,
      });

      return {
        success: true,
        audio: Buffer.from(await mp3.arrayBuffer())
      };
    } catch (error) {
      logger.error('OpenAI text-to-speech error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default new OpenAIService();