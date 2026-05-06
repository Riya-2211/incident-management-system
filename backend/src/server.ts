import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router } from './routes/index.js';
import { connectMongo } from './config/mongo.js';
import { redis } from './config/redis.js';
import { startSignalWorker } from './workers/signalWorker.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', router);

const port = Number(process.env.PORT || 5000);

async function bootstrap() {
  await connectMongo();
  startSignalWorker();

  setInterval(async () => {
    const count = Number(await redis.get('metrics:signals_processed') || 0);
    console.log(`[METRICS] Signals processed in last 5 sec: ${count}`);
    await redis.set('metrics:signals_processed', 0);
  }, 5000);

  app.listen(port, () => console.log(`IMS backend running on port ${port}`));
}

bootstrap().catch((err) => {
  console.error('Failed to start backend', err);
  process.exit(1);
});
