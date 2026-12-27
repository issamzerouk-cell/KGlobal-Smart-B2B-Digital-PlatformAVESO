import { createClient } from '@supabase/supabase-js';

const PI_API_BASE = 'https://api.minepi.com/v2';
function respond(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}
function safePayment(payment) {
  return {
    identifier: payment?.identifier || '',
    amount: payment?.amount,
    memo: payment?.memo || '',
    metadata: payment?.metadata || {},
    network: payment?.network || null,
    status: payment?.status || {},
    transaction: payment?.transaction ? {
      txid: payment.transaction.txid || '',
      verified: payment.transaction.verified === true
    } : null
  };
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
async function readPiPayment(paymentId, piKey) {
  const response = await fetch(PI_API_BASE + '/payments/' + encodeURIComponent(paymentId), {
    headers: { Authorization: 'Key ' + piKey, Accept: 'application/json' },
    signal: AbortSignal.timeout(12000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Pi payment lookup failed with status ' + response.status + '.');
  return data;
}
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'Method not allowed.' });
  }
  const paymentId = String(req.body?.paymentId || '').trim();
  const bookingRequestId = String(req.body?.bookingRequestId || '').trim();
  const txid = String(req.body?.txid || '').trim();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(paymentId) || !/^[0-9a-f-]{36}$/i.test(bookingRequestId) || !/^[A-Fa-f0-9]{32,128}$/.test(txid)) {
    return respond(res, 400, { error: 'A valid Pi payment, hotel request and transaction ID are required.' });
  }
  const session = await authenticate(req);
  if (session.error) return respond(res, session.status, { error: session.error });
  try {
    const { data: record, error: recordError } = await session.admin
      .from('kaveso_pi_travel_payments')
      .select('id,owner_id,booking_request_id,pi_payment_id,amount,status,txid')
      .eq('pi_payment_id', paymentId).eq('booking_request_id', bookingRequestId)
      .eq('owner_id', session.user.id).maybeSingle();
    if (recordError || !record) return respond(res, 404, { error: 'Approved Pi payment record was not found for this account.' });
    if (record.status === 'completed' && record.txid === txid) {
      const { data: booking, error: bookingError } = await session.admin.from('kaveso_travel_booking_requests')
        .update({ payment_status: 'paid', updated_at: new Date().toISOString() })
        .eq('id', bookingRequestId).eq('owner_id', session.user.id).select('id').maybeSingle();
      if (bookingError || !booking) {
        console.error('KAVESO paid booking reconciliation failed:', bookingError?.message || 'Booking request not found.');
        return respond(res, 503, { error: 'Pi payment is verified, but the hotel request status could not be synchronized. Retry this same payment reference; do not pay again.' });
      }
      return respond(res, 200, { completed: true, paymentId, txid });
    }
    if (!['approved','submitted'].includes(record.status)) return respond(res, 409, { error: 'This payment is not awaiting blockchain completion.' });

    const payment = await readPiPayment(paymentId, session.piKey);
    if (payment.identifier !== paymentId || payment.user_uid !== session.piUid) {
      return respond(res, 403, { error: 'Pi payment identity does not match your verified account.' });
    }
    if (Math.abs(Number(payment.amount) - Number(record.amount)) > 0.00000001 ||
        payment.metadata?.kaveso_product !== 'travel_booking_request' ||
        payment.metadata?.booking_request_id !== bookingRequestId) {
      return respond(res, 409, { error: 'Pi payment details do not match the approved hotel request.' });
    }
    if (payment.transaction?.txid && payment.transaction.txid !== txid) {
      return respond(res, 409, { error: 'The submitted transaction ID does not match the Pi payment.' });
    }

    const response = await fetch(PI_API_BASE + '/payments/' + encodeURIComponent(paymentId) + '/complete', {
      method: 'POST',
      headers: {
        Authorization: 'Key ' + session.piKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ txid }),
      signal: AbortSignal.timeout(15000)
    });
    const completed = await response.json().catch(() => ({}));
    if (!response.ok || completed.status?.developer_completed !== true ||
        completed.status?.transaction_verified !== true || completed.transaction?.txid !== txid) {
      return respond(res, 502, { error: 'Pi has not confirmed blockchain completion. KAVESO will not mark this request as paid.' });
    }

    const now = new Date().toISOString();
    const { error: updateError } = await session.admin.from('kaveso_pi_travel_payments')
      .update({ txid, status: 'completed', pi_payload: safePayment(completed), updated_at: now, completed_at: now })
      .eq('id', record.id).eq('owner_id', session.user.id);
    if (updateError) {
      console.error('KAVESO Pi payment completion record failed:', updateError.message);
      return respond(res, 503, { error: 'Pi confirmed the transaction, but KAVESO could not update its payment record. Contact support with the transaction ID.' });
    }
    const { data: booking, error: bookingError } = await session.admin.from('kaveso_travel_booking_requests')
      .update({ payment_status: 'paid', updated_at: now })
      .eq('id', bookingRequestId).eq('owner_id', session.user.id).select('id').maybeSingle();
    if (bookingError || !booking) {
      console.error('KAVESO paid booking status update failed:', bookingError?.message || 'Booking request not found.');
      return respond(res, 503, { error: 'Pi payment is verified, but the hotel request status could not be synchronized. Retry this same payment reference; do not pay again.' });
    }
    return respond(res, 200, { completed: true, paymentId, txid });
  } catch (error) {
    console.error('KAVESO Pi payment completion error:', error?.message || error);
    return respond(res, 502, { error: error?.message || 'Could not complete the Pi payment.' });
  }
}
