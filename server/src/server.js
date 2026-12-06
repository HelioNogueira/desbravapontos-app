const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const { Server: SocketIOServer } = require('socket.io');

// Garantir que erros em rotas async do Express 4 nunca derrubem o servidor (502)
const Layer = require('express/lib/router/layer');
const origHandleRequest = Layer.prototype.handle_request;
Layer.prototype.handle_request = function handle(req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return origHandleRequest.call(this, req, res, next);
  try {
    const ret = fn(req, res, next);
    if (ret && typeof ret.then === 'function') {
      ret.catch(next);
    }
  } catch (err) {
    next(err);
  }
};

const { initDatabase, isPostgres } = require('./db');
const { seedDatabase } = require('./seed');
const { startAuctionEngine } = require('./auctionEngine');

// Importação das Rotas
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const teamRoutes = require('./routes/teamRoutes');
const pointRoutes = require('./routes/pointRoutes');
const auctionRoutes = require('./routes/auctionRoutes');
const cycleRoutes = require('./routes/cycleRoutes');
const resetRoutes = require('./routes/resetRoutes');
const statsRoutes = require('./routes/statsRoutes');
const auditRoutes = require('./routes/auditRoutes');
const masterRoutes = require('./routes/masterRoutes');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const server = http.createServer(app);

// Headers de Segurança HTTP (anti-Clickjacking, anti-MIME sniffing, etc.)
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none';");
  next();
});

// Rate Limiter leve em memória (proteção contra força bruta, bots e flood)
function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits.entries()) {
      if (now > v.resetAt) hits.delete(k);
    }
  }, Math.min(windowMs, 60000)).unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);
    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: 'Muitas requisições em sequência. Aguarde alguns segundos e tente novamente.'
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Muitas tentativas de autenticação. Aguarde alguns minutos e tente novamente.'
});

// Configuração do CORS
app.use(cors());

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/register-club', authLimiter);
app.use('/api/auth/google', authLimiter);

// Desabilitar completamente cache de navegador para toda a API REST (evitar dados obsoletos em F5)
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Surrogate-Control', 'no-store');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Configuração do Socket.IO para eventos em tempo real (lances, timer regressivo, atualizações)
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  // Conexão de cliente: entra na sala do seu clube para isolar leilões e rankings em tempo real
  socket.on('join_club', (clubId) => {
    if (clubId) {
      socket.join(`club_${clubId}`);
    }
  });

  socket.on('join_auction', (auctionId) => {
    socket.join(`auction_${auctionId}`);
  });

  socket.on('leave_auction', (auctionId) => {
    socket.leave(`auction_${auctionId}`);
  });
});

// Registro das Rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/points', pointRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/cycles', cycleRoutes);
app.use('/api/reset', resetRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/master', masterRoutes);

// Middleware global de erro para rotas da API (retorna JSON em vez de derrubar o processo)
app.use('/api', (err, req, res, next) => {
  console.error('Erro na API:', err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: err.message || 'Erro interno no servidor.' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'DesbravaPontos & Leilão Virtual',
    database: isPostgres ? 'postgresql' : 'sqlite',
    timestamp: new Date().toISOString()
  });
});

// Servir frontend compilado em produção se existir
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;

async function bootstrap() {
  await initDatabase();
  if (process.env.SEED_DEMO_DATA === 'true') {
    await seedDatabase();
  }
  startAuctionEngine(io);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`⚔️  DESBRAVAPONTOS & LEILÃO VIRTUAL - SERVIDOR ATIVO  ⚔️`);
    console.log(`   Porta: http://localhost:${PORT}`);
    console.log(`   Banco: ${isPostgres ? 'PostgreSQL (Persistente na Nuvem)' : 'SQLite local'}`);
    console.log(`   Motor de Leilão em tempo real rodando (1s tick)`);
    console.log(`=======================================================`);
  });
}

bootstrap().catch((err) => {
  console.error('Falha crítica ao iniciar o servidor:', err);
  process.exit(1);
});

module.exports = { app, server, io };
