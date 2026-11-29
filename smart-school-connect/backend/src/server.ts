import app from './app';
import { env } from './config/env';

// Express entry point for Vercel and local development.
app.listen(env.port, () => {
  console.log(`Smart School Connect API listening on port ${env.port}`);
});