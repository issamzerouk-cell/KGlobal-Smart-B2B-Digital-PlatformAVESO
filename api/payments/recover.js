import { createClient } from '@supabase/supabase-js';

const PI_API_BASE = 'https://api.minepi.com/v2';
function respond(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}
async function authenticate(req) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length > 8192) return { error: 'A valid KAVESO session is required.', status: 401 };
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const piKey = process.env.PI_API_KEY;
  if (!url || !anonKey || !serviceKey || !piKey) return { error: 'Secure Pi travel payments are not configured on the server.', status: 503 };
  const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user) return { error: 'Your KAVESO session is invalid or expired.', status: 401 };
  const piUid = data.user.app_metadata?.pi_uid;
  if (typeof piUid !== 'string' || !piUid) return { error: 'This payment requires a verified Pi account.', status: 403 };
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  return { user: data.user, piUid, admin, piKey };
}
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'Method not allowed.' });
  }
  const paymentId = String(req.body?.paymentId || '').trim();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(paymentId)) return respond(res, 400, { error: 'A valid Pi payment reference is required.' });
  const session = await authenticate(req);
  if (session.error) return respond(res, session.status, { error: session.error });
  try {
    const { data: record, error: recordError } = await session.admin.from('kaveso_pi_travel_payments')
      .select('id,owner_id,booking_request_id,pi_payment_id,amount,status,txid')
      .eq('pi_payment_id', paymentId).eq('owner_id', session.user.id).maybeSingle();
    if (recordError || !record) return respond(res, 404, { error: 'No approved KAVESO travel payment was found for this Pi payment.' });
    if (record.status === 'completed') return respond(res, 200, { completed: true, paymentId, txid: record.txid });
    if (!record.booking_request_id) return respond(res, 409, { error: 'This Pi payment is not linked to a hotel request.' });
    if (!['created','approved','submitted'].includes(record.status)) return respond(res, 409, { error: 'This payment is not recoverable.' });

    const lookup = await fetch(PI_API_BASE + '/payments/' + encodeURIComponent(paymentId), {
      headers: { Authorization: 'Key ' + session.piKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    const payment = await lookup.json().catch(() => ({}));
    if (!lookup.ok) return respond(res, 502, { error: 'Pi payment status could not be retrieved.' });
    if (payment.identifier !== paymentId || payment.user_uid !== session.piUid ||
        Math.abs(Number(payment.amount) - Number(record.amount)) > 0.00000001 ||
        payment.metadata?.kaveso_product !== 'travel_booking_request' ||
        payment.metadata?.booking_request_id !== record.booking_request_id) {
      return respond(res, 403, { error: 'Pi payment details do not match this verified KAVESO account and request.' });
    }
    if (payment.status?.cancelled || payment.status?.user_cancelled) {
      await session.admin.from('kaveso_pi_travel_payments').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', record.id);
      return respond(res, 200, { cancelled: true, paymentId });
    }
    const txid = payment.transaction?.txid;
    if (!txid || payment.transaction?.verified !== true) {
      return respond(res, 202, { pending: true, paymentId, message: 'Pi has not verified a blockchain transaction yet. Do not pay again.' });
    }
    const completionResponse = await fetch(PI_API_BASE + '/payments/' + encodeURIComponent(paymentId) + '/complete', {
      method: 'POST',
      headers: { Authorization: 'Key ' + session.piKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ txid }),
      signal: AbortSignal.timeout(15000)
    });
    const completed = await completionResponse.json().catch(() => ({}));
    if (!completionResponse.ok || completed.status?.developer_completed !== true ||
        completed.status?.transaction_verified !== true || completed.transaction?.txid !== txid) {
      return respond(res, 502, { error: 'Pi has not confirmed payment completion. KAVESO will not mark the request as paid.' });
    }
    const now = new Date().toISOString();
    const { error: saveError } = await session.admin.from('kaveso_pi_travel_payments')
      .update({
        txid, status: 'completed',
        pi_payload: {
          identifier: completed.identifier, amount: completed.amount, memo: completed.memo,
          metadata: completed.metadata, network: completed.network, status: completed.status,
          transaction: { txid, verified: true }
        },
        updated_at: now, completed_at: now
      }).eq('id', record.id).eq('owner_id', session.user.id);
    if (saveError) return respond(res, 503, { error: 'Pi verified the transaction, but KAVESO could not update its payment record. Contact support.' });
    await session.admin.from('kaveso_travel_booking_requests')
      .update({ payment_status: 'paid', updated_at: now })
      .eq('id', record.booking_request_id).eq('owner_id', session.user.id);
    return respond(res, 200, { completed: true, paymentId, txid });
  } catch (error) {
    console.error('KAVESO incomplete Pi payment recovery error:', error?.message || error);
    return respond(res, 502, { error: error?.message || 'Could not recover the incomplete Pi payment.' });
  }
}
