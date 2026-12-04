import express from 'express';
import cors from 'cors';
import path from 'path';
import multer from 'multer';
import issuesRouter from './routes/issues';
import authRouter from './routes/auth';
import localAuthRouter from './routes/localAuth';
import activitiesRouter from './routes/activities';
import { authMiddleware } from './middleware/auth';
import prisma from './db';
import { syncLdapUsers } from './services/sync';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = process.env.PORT || 3001;
const WEEKLY = 7 * 24 * 60 * 60 * 1000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth', authRouter);

app.use('/api/local/auth', localAuthRouter);

app.use('/api/issues', authMiddleware, issuesRouter);
app.use('/api/activities', authMiddleware, activitiesRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
  } else if (err && err.message && err.message.startsWith('Unsupported file type')) {
    res.status(400).json({ error: err.message });
  } else {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const start = async () => {
  try {
    await prisma.$connect();
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('No users found. Please call POST /api/auth/init to initialize default users.');
    }
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

    try {
      const hashed = await bcrypt.hash('z111a=z111a', 10);
      await prisma.user.updateMany({
        where: { username: 'admin' },
        data: { password: hashed },
      });
    } catch (e) {
      console.error('Admin password reset failed:', e);
    }

    try {
      await syncLdapUsers();
    } catch (e) {
      console.error('Initial LDAP sync failed:', e);
    }

    setInterval(async () => {
      try {
        await syncLdapUsers();
      } catch (e) {
        console.error('Weekly LDAP sync failed:', e);
      }
    }, WEEKLY);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();

export default app;