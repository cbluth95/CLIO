// Load environment variables FIRST
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', '.env');

dotenv.config({ path: envPath });

console.log('Environment loaded from:', envPath);
console.log('OPENAI_API_KEY present:', !!process.env.OPENAI_API_KEY);

import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';

// Routes
import conversationRoutes from './routes/conversation.js';
import userRoutes from './routes/user.js';
import knowledgeRoutes from './routes/knowledge.js';
import n8nRoutes from './routes/n8n.js';
import voiceRoutes from './routes/voice.js';

// WebSocket handlers
import { setupWebSocket } from './websocket/voiceHandler.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Initialize Socket.IO with CORS
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:8080",
    methods: ["GET", "POST"]
  }
});

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false // Allow audio/video embedding
}));

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:8080',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    services: {
      websocket: io.engine.clientsCount + ' clients connected',
      version: process.env.npm_package_version || '1.0.0'
    }
  });
});

// Routes
app.use('/api/n8n', n8nRoutes); // N8N webhooks don't need auth
app.use('/api/users', userRoutes);
// app.use('/api/voice', authMiddleware, voiceRoutes);
// app.use('/api/conversation', authMiddleware, conversationRoutes);
// app.use('/api/knowledge', authMiddleware, knowledgeRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/conversation', conversationRoutes);
app.use('/api/knowledge', knowledgeRoutes);

// WebSocket setup for chat and voice
setupWebSocket(io);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize services
async function initializeServices() {
  try {
    // await initializeCollections();
    logger.info('✅ Services initialized (Qdrant disabled for now)');
  } catch (error) {
    logger.error('❌ Failed to initialize services:', error);
    // Don't exit for now during development
  }
}

// Start server
server.listen(PORT, async () => {
  logger.info(`🚀 CLIO Backend running on port ${PORT}`);
  logger.info(`🔌 WebSocket server ready for voice connections`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  await initializeServices();
});

export default app;