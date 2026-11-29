import app from './app';
import { env } from './config/env';

// Local development only. Vercel uses api/index.js and never calls listen().
app.listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`));
