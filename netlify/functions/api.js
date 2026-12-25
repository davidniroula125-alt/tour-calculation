import serverless from 'serverless-http';
import app from '../../server/src/app.js';
import { connectDB } from '../../server/src/config/db.js';

const FN_PREFIX = '/.netlify/functions/api';

const BINARY_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/octet-stream',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const serverlessHandler = serverless(app, { binary: BINARY_TYPES });

export const handler = async (event, context) => {
  if (context) context.callbackWaitsForEmptyEventLoop = false;

  // normalize the path whether Netlify passes the original or the rewritten one
  let p = event.path || '/';
  if (p.startsWith(FN_PREFIX)) p = p.slice(FN_PREFIX.length) || '/';
  if (!p.startsWith('/')) p = `/${p}`;
  if (!p.startsWith('/api') && !p.startsWith('/uploads')) p = `/api${p}`;
  event.path = p;

  // health check must not depend on the database
  if (p !== '/api/health') {
    try {
      await connectDB();
    } catch (err) {
      console.error('[db]', err.message);
      return {
        statusCode: 503,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ success: false, message: 'Database unavailable. Please try again later.' }),
      };
    }
  }
  return serverlessHandler(event, context);
};
