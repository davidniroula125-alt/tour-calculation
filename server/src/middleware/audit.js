import AuditLog from '../models/AuditLog.js';

export async function logAction(req, action, entity, entityId = '', summary = '', changes = null) {
  try {
    await AuditLog.create({
      user: req.user?._id || null,
      userName: req.user?.name || 'system',
      action,
      entity,
      entityId: entityId ? String(entityId) : '',
      summary,
      changes,
    });
  } catch (err) {
    console.error('[audit] failed to write log:', err.message);
  }
}

export function pickChanges(before, after, fields) {
  const changes = {};
  for (const f of fields) {
    const a = before?.[f];
    const b = after?.[f];
    const av = a instanceof Date ? a.toISOString() : a;
    const bv = b instanceof Date ? b.toISOString() : b;
    if (JSON.stringify(av) !== JSON.stringify(bv)) changes[f] = { from: av ?? null, to: bv ?? null };
  }
  return Object.keys(changes).length ? changes : null;
}
