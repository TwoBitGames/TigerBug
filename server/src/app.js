const path = require('path');
require('dotenv').config({ path: [path.join(__dirname, '../.env'), '.env'], quiet: true });

if (!process.env.JWT_SECRET) {
  console.error([
    'JWT_SECRET is not set. TigerBug needs it to sign login tokens.',
    'Copy server/.env.example to server/.env and set JWT_SECRET to a long random value, for example from:',
    '  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
  ].join('\n'));
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const MigrationRunner = require("./utils/migrationRunner");

const sequelize = require('./config/database');
const { initializeMailer } = require('./utils/email');
const { initializeOAuthStrategies, passport } = require('./config/passport');

require('./models/associations');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const attachmentRoutes = require('./routes/attachments');
const adminRoutes = require('./routes/admin');
const todoRoutes = require('./routes/todo');
const notificationRoutes = require('./routes/notifications');
const oauthRoutes = require('./routes/oauth');
const crashReportRoutes = require('./routes/crashReports');
const activityRoutes = require('./routes/activities');

const app = express();
const PORT = process.env.PORT || 9840;

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:", "*"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}));

app.use(compression());

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(passport.initialize());

app.use('/api/profile-pictures', express.static(path.join(process.env.UPLOAD_PATH || path.join(__dirname, '../attachments'), 'profiles')));

app.use('/api/project-logos', express.static(path.join(process.env.UPLOAD_PATH || path.join(__dirname, '../attachments'), 'project-logos')));

app.use('/api/branding', express.static(path.join(process.env.UPLOAD_PATH || path.join(__dirname, '../attachments'), 'branding'), {
  immutable: true,
  maxAge: '1y',
}));

app.use('/assets', express.static(path.join(__dirname, '../../client/dist/assets'), {
  immutable: true,
  maxAge: '1y',
  fallthrough: false,
}));
app.use(express.static(path.join(__dirname, '../../client/dist')));

app.use('/api/auth', authRoutes);
app.use('/api/auth/oauth', oauthRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/posts', postRoutes);
app.use('/api/projects/:projectId/posts/:postId/comments', commentRoutes);
app.use('/api/attachments', attachmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/todo', todoRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/crash-reports', crashReportRoutes);
app.use('/api', activityRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

app.get('/api/branding-config', async (req, res) => {
  try {
    const { BrandingConfig } = require('./models/associations');
    let brandingConfig = await BrandingConfig.findByPk(1);
    
    if (!brandingConfig) {
      brandingConfig = {
        id: 1,
        app_name: 'TigerBug',
        logo_url: null,
        social_links: null,
        client_url: null,
      };
    }

    res.json({ brandingConfig });
  } catch (error) {
    console.error('Error fetching public branding config:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.use((err, req, res, next) => {
  console.error('Error:', err);

  res.status(500).json({
    error: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

app.get('*name', (req, res) => {
  res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
});

async function startServer() {
  try {
    console.log('Connecting to database...');
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    console.log('Running database migrations...');
    const migrationRunner = new MigrationRunner();
    await migrationRunner.runMigrations();
    console.log('Database migrations completed successfully.');

    console.log('Initializing email service...');
    await initializeMailer();

    console.log('Initializing OAuth strategies...');
    await initializeOAuthStrategies();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  console.log('\nShutting down server...');
  try {
    await sequelize.close();
    console.log('Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

startServer();

module.exports = app;
