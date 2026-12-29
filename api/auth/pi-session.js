import { createClient } from '@supabase/supabase-js';
import { createHash, createHmac } from 'node:crypto';

const PI_ME_URL = 'https://api.minepi.com/v2/me';
function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}
function piAccountEmail(uid) {
  return 'pi-' + createHash('sha256').update(uid).digest('hex') + '@pi.kaveso.invalid';
}
function piAccountPassword(uid, secret) {
  return createHmac('sha256', secret).update('kaveso-pi-auth-v1:' + uid).digest('hex');
}
export default async function handler(req, res) {
  // Safe deployment diagnostic: report only whether required settings exist, never their values.
  if (req.method === 'GET' && req.query?.health === '1') {
    const checks = {
      supabaseUrl: Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL),
      anonKey: Boolean(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY),
      serviceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      sessionSecret: Boolean(process.env.KAVESO_PI_AUTH_SECRET && process.env.KAVESO_PI_AUTH_SECRET.length >= 32)
    };
    return json(res, 200, { status: Object.values(checks).every(Boolean) ? 'ready' : 'configuration_required', checks });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'Method not allowed' });
  }
  const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
  if (!accessToken || accessToken.length < 20 || accessToken.length > 4096) return json(res, 400, { error: 'A valid Pi access token is required.' });
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sessionSecret = process.env.KAVESO_PI_AUTH_SECRET;
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !sessionSecret || sessionSecret.length < 32) {
    return json(res, 503, { error: 'Pi sign-in is not configured. Check the server environment variables in Vercel.' });
  }
  try {
    const piResponse = await fetch(PI_ME_URL, {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    if (piResponse.status === 401) return json(res, 401, { error: 'Pi could not verify this access token. Please sign in again.' });
    if (!piResponse.ok) return json(res, 502, { error: 'Pi identity verification is temporarily unavailable.' });
    const identity = await piResponse.json();
    const verifiedUser = identity?.user || identity;
    const uid = verifiedUser?.uid;
    const username = verifiedUser?.username;
    if (typeof uid !== 'string' || !uid || typeof username !== 'string' || !username) return json(res, 502, { error: 'Pi returned an incomplete identity response.' });
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
    const auth = createClient(supabaseUrl, anonKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
    const { data: link, error: lookupError } = await admin.from('pi_identity_links').select('user_id').eq('pi_uid', uid).maybeSingle();
    if (lookupError) {
      console.error('KAVESO Pi identity lookup failed:', lookupError.message);
      return json(res, 503, { error: 'Pi account linking is not ready. Apply the Pi identity migration in Supabase first.' });
    }
    const email = piAccountEmail(uid);
    const password = piAccountPassword(uid, sessionSecret);
    let userId = link?.user_id || null;
    if (!userId) {
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        app_metadata: { provider: 'pi', providers: ['pi'], pi_uid: uid },
        user_metadata: { full_name: 'Pi user @' + username, pi_username: username, auth_provider: 'pi', account_type: 'individual' }
      });
      if (createError || !created?.user?.id) {
        console.error('KAVESO Pi user provisioning failed:', createError?.message || 'No user returned');
        return json(res, 503, { error: 'Could not create the secure KAVESO account for this Pi identity. Please retry.' });
      }
      userId = created.user.id;
      const { error: linkError } = await admin.from('pi_identity_links').insert({ pi_uid: uid, user_id: userId, pi_username: username });
      if (linkError) {
        await admin.auth.admin.deleteUser(userId);
        console.error('KAVESO Pi identity link failed:', linkError.message);
        return json(res, 503, { error: 'Could not securely link this Pi identity. Please retry.' });
      }
    } else {
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
        app_metadata: { provider: 'pi', providers: ['pi'], pi_uid: uid },
        user_metadata: { full_name: 'Pi user @' + username, pi_username: username, auth_provider: 'pi', account_type: 'individual' }
      });
      if (updateError) return json(res, 503, { error: 'Could not refresh the KAVESO Pi account. Please retry.' });
      await admin.from('pi_identity_links').update({ pi_username: username, updated_at: new Date().toISOString() }).eq('pi_uid', uid);
    }
    const { data: signedIn, error: signInError } = await auth.auth.signInWithPassword({ email, password });
    if (signInError || !signedIn?.session) {
      console.error('KAVESO Pi Supabase session creation failed:', signInError?.message || 'No session returned');
      return json(res, 503, { error: 'Pi identity was verified, but KAVESO could not start your account session.' });
    }
    return json(res, 200, { verified: true, username, session: { access_token: signedIn.session.access_token, refresh_token: signedIn.session.refresh_token } });
  } catch (error) {
    console.error('KAVESO Pi session error:', error?.message || error);
    return json(res, 502, { error: 'Could not complete secure Pi sign-in.' });
  }
}
