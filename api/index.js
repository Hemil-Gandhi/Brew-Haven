// api/index.js
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from '../server/routes/authRoutes.js';
import productRoutes from '../server/routes/productRoutes.js';
import inventoryRoutes from '../server/routes/inventoryRoutes.js';
import posConfigRoutes from '../server/routes/posConfigRoutes.js';
import { protect } from '../server/middleware/auth.js';
import { errorHandler, notFound } from '../server/middleware/errorMiddleware.js';

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// API routes – note the "/api" prefix is added by Vercel rewrites
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', protect, inventoryRoutes);
app.use('/api/pos-config', protect, posConfigRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
