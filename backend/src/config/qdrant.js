import { QdrantClient } from '@qdrant/js-client-rest';
import { logger } from '../utils/logger.js';

const qdrantHost = process.env.QDRANT_HOST || 'localhost';
const qdrantPort = parseInt(process.env.QDRANT_PORT || '6333');
const qdrantApiKey = process.env.QDRANT_API_KEY;

export const qdrantClient = new QdrantClient({
  host: qdrantHost,
  port: qdrantPort,
  apiKey: qdrantApiKey
});

// Collection names for different types of knowledge
export const COLLECTIONS = {
  USER_MEMORY: 'user_memory',
  CONVERSATIONS: 'conversations',
  KNOWLEDGE_BASE: 'knowledge_base'
};

// Initialize collections if they don't exist
export const initializeCollections = async () => {
  try {
    for (const collectionName of Object.values(COLLECTIONS)) {
      try {
        await qdrantClient.getCollection(collectionName);
        logger.info(`Collection ${collectionName} already exists`);
      } catch (error) {
        // Collection doesn't exist, create it
        await qdrantClient.createCollection(collectionName, {
          vectors: {
            size: 1536, // OpenAI embedding size
            distance: 'Cosine'
          }
        });
        logger.info(`Created collection: ${collectionName}`);
      }
    }
  } catch (error) {
    logger.error('Failed to initialize Qdrant collections:', error);
    throw error;
  }
};