export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();
  if (!accessToken || accessToken.length < 20 || accessToken.length > 4096) {
    return res.status(400).json({ error: 'A valid Pi access token is required.' });
  }

  try {
    const piResponse = await fetch('https://api.minepi.com/v2/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
    });

    if (piResponse.status === 401) {
      return res.status(401).json({ error: 'Pi could not verify this access token. Please sign in again.' });
    }
    if (!piResponse.ok) {
      return res.status(502).json({ error: 'Pi identity verification is temporarily unavailable.' });
    }

    const identity = await piResponse.json();
    // Pi's documented UserDTO may wrap identity fields in `user`.
    // Accept the documented nested shape and the flat shape for compatibility.
    const verifiedUser = identity?.user || identity;
    const uid = verifiedUser?.uid;
    const username = verifiedUser?.username;
    if (typeof uid !== 'string' || !uid || typeof username !== 'string' || !username) {
      return res.status(502).json({ error: 'Pi returned an incomplete identity response.' });
    }

    return res.status(200).json({
      verified: true,
      uid,
      username
    });
  } catch {
    return res.status(502).json({ error: 'Could not reach Pi identity verification service.' });
  }
}
