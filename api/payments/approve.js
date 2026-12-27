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
    status: payment?.status || {}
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
  if (typeof piUid !== 'string' || !piUid) return { error: 'Sign in with Pi before paying for a travel request.', status: 403 };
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
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(paymentId) || !/^[0-9a-f-]{36}$/i.test(bookingRequestId)) {
    return respond(res, 400, { error: 'A valid Pi payment and hotel request reference are required.' });
  }
  const session = await authenticate(req);
  if (session.error) return respond(res, session.status, { error: session.error });
  try {
    const { data: request, error: requestError } = await session.admin
      .from('kaveso_travel_booking_requests')
      .select('id,owner_id,status,payment_status,quoted_amount,quoted_currency')
      .eq('id', bookingRequestId).eq('owner_id', session.user.id).maybeSingle();
    if (requestError || !request) return respond(res, 404, { error: 'Hotel request was not found for this account.' });
    if (request.status !== 'quoted' || String(request.quoted_currency || '').toLowerCase() !== 'pi' || !(Number(request.quoted_amount) > 0)) {
      return respond(res, 409, { error: 'This hotel request does not have a valid supplier quote in Pi.' });
    }
    if (request.payment_status === 'paid') return respond(res, 409, { error: 'This hotel request has already been paid.' });

    const payment = await readPiPayment(paymentId, session.piKey);
    if (payment.identifier !== paymentId || payment.user_uid !== session.piUid) {
      return respond(res, 403, { error: 'This Pi payment does not belong to your verified Pi account.' });
    }
    if (Math.abs(Number(payment.amount) - Number(request.quoted_amount)) > 0.00000001) {
      return respond(res, 409, { error: 'The Pi payment amount does not match the supplier quote.' });
    }
    if (payment.metadata?.kaveso_product !== 'travel_booking_request' || payment.metadata?.booking_request_id !== bookingRequestId) {
      return respond(res, 409, { error: 'The Pi payment is not linked to this hotel request.' });
    }
    if (payment.status?.cancelled || payment.status?.user_cancelled || payment.status?.developer_completed) {
      return respond(res, 409, { error: 'This Pi payment is no longer available for approval.' });
    }

    let approved = payment;
    if (!payment.status?.developer_approved) {
      const approval = await fetch(PI_API_BASE + '/payments/' + encodeURIComponent(paymentId) + '/approve', {
        method: 'POST',
        headers: { Authorization: 'Key ' + session.piKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(12000)
      });
      approved = await approval.json().catch(() => ({}));
      if (!approval.ok || !approved.status?.developer_approved) {
        return respond(res, 502, { error: 'Pi did not confirm server-side payment approval. No payment is recorded as complete.' });
      }
    }

    const { error: saveError } = await session.admin.from('kaveso_pi_travel_payments').upsert({
      owner_id: session.user.id,
      booking_request_id: bookingRequestId,
      pi_payment_id: paymentId,
      amount: Number(request.quoted_amount),
      memo: String(payment.memo || 'KAVESO travel request').slice(0, 500),
      status: 'approved',
      pi_payload: safePayment(approved),
      updated_at: new Date().toISOString()
    }, { onConflict: 'pi_payment_id' });
    if (saveError) {
      console.error('KAVESO Pi payment approval record failed:', saveError.message);
      return respond(res, 503, { error: 'Pi approved the payment, but KAVESO could not save its secure payment record. Contact support before retrying.' });
    }
    const { data: booking, error: bookingError } = await session.admin.from('kaveso_travel_booking_requests')
      .update({ payment_status: 'pending', updated_at: new Date().toISOString() })
      .eq('id', bookingRequestId).eq('owner_id', session.user.id).select('id').maybeSingle();
    if (bookingError || !booking) {
      console.error('KAVESO pending booking status update failed:', bookingError?.message || 'Booking request not found.');
      return respond(res, 503, { error: 'Pi approved the payment, but the hotel request status could not be synchronized. Retry with the same Pi payment; do not create another payment.' });
    }
    return respond(res, 200, { approved: true, paymentId });
  } catch (error) {
    console.error('KAVESO Pi payment approval error:', error?.message || error);
    return respond(res, 502, { error: error?.message || 'Could not approve the Pi payment.' });
  }
}
