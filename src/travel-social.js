(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const feed = $('#travelFeed');
  const tripsList = $('#travelTripsList');
  const postForm = $('#travelPostForm');
  const tripForm = $('#travelTripForm');
  const bookingForm = $('#travelBookingForm');
  const status = $('#travelStatus');
  if (!feed || !postForm || !tripForm) return;

  const supabase = () => window.kavesoGetSupabase?.() || null;
  const currentUser = () => window.kavesoGetCurrentUser?.() || null;
  const say = message => { if (status) status.textContent = message; };
  const node = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = String(value);
    return el;
  };
  const dateLabel = value => {
    if (!value) return '';
    const date = new Date(value + (String(value).length === 10 ? 'T12:00:00' : ''));
    return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
  };

  async function ensureTravelProfile(user) {
    const client = supabase();
    if (!client || !user) return;
    const displayName = String(user.user_metadata?.full_name || user.user_metadata?.pi_username || user.email?.split('@')[0] || 'KAVESO traveler').slice(0, 80);
    const { error } = await client.from('kaveso_travel_profiles').upsert(
      { user_id: user.id, display_name: displayName },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );
    if (error) console.warn('KAVESO travel profile is not ready:', error.message);
  }

  async function loadTrips() {
    const client = supabase();
    const user = currentUser();
    if (!tripsList) return;
    tripsList.replaceChildren();
    if (!client || !user) {
      tripsList.append(node('p', 'travel-empty', 'Sign in to see your planned trips.'));
      return;
    }
    const { data, error } = await client.from('kaveso_trips')
      .select('id,title,destination,start_date,end_date,status,visibility')
      .eq('owner_id', user.id).order('created_at', { ascending: false }).limit(12);
    if (error) {
      tripsList.append(node('p', 'travel-empty', 'Travel plans are unavailable. Apply the KAVESO travel migration and try again.'));
      return;
    }
    if (!data?.length) {
      tripsList.append(node('p', 'travel-empty', 'No trips planned yet.'));
      return;
    }
    data.forEach(trip => {
      const card = node('article', 'travel-trip-card');
      card.append(node('strong', '', trip.title));
      card.append(node('span', 'travel-trip-destination', trip.destination));
      const dates = [dateLabel(trip.start_date), dateLabel(trip.end_date)].filter(Boolean).join(' – ');
      if (dates) card.append(node('small', 'muted', dates));
      card.append(node('small', 'travel-trip-status', trip.status + ' · ' + trip.visibility));
      tripsList.append(card);
    });
  }

  async function loadFeed() {
    const client = supabase();
    feed.replaceChildren();
    if (!client) {
      feed.append(node('p', 'travel-empty', 'Travel community data is not available until account services are configured.'));
      return;
    }
    feed.append(node('p', 'travel-empty', 'Loading travel feed…'));
    const { data: posts, error } = await client.from('kaveso_travel_posts')
      .select('id,owner_id,body,destination,created_at,visibility')
      .eq('visibility', 'public').order('created_at', { ascending: false }).limit(25);
    feed.replaceChildren();
    if (error) {
      feed.append(node('p', 'travel-empty', 'Travel community is not set up yet. Apply the travel migration to enable posts and trips.'));
      return;
    }
    if (!posts?.length) {
      feed.append(node('p', 'travel-empty', 'No travel posts yet. Be the first to share a journey.'));
      return;
    }
    const ids = [...new Set(posts.map(post => post.owner_id))];
    const postIds = posts.map(post => post.id);
    const [profilesResult, likesResult, commentsResult] = await Promise.all([
      client.from('kaveso_travel_profiles').select('user_id,display_name,avatar_url').in('user_id', ids),
      client.from('kaveso_travel_likes').select('post_id,owner_id').in('post_id', postIds),
      client.from('kaveso_travel_comments').select('post_id').in('post_id', postIds)
    ]);
    const profiles = new Map((profilesResult.data || []).map(profile => [profile.user_id, profile]));
    const likes = likesResult.data || [];
    const comments = commentsResult.data || [];
    const viewer = currentUser();
    posts.forEach(post => {
      const author = profiles.get(post.owner_id);
      const card = node('article', 'travel-post-card');
      const top = node('div', 'travel-post-top');
      const authorName = author?.display_name || 'KAVESO traveler';
      top.append(node('strong', 'travel-author', authorName));
      top.append(node('time', 'travel-post-date', dateLabel(post.created_at)));
      card.append(top);
      if (post.destination) card.append(node('span', 'travel-destination-pill', post.destination));
      card.append(node('p', 'travel-post-body', post.body));
      const actions = node('div', 'travel-post-actions');
      const postLikes = likes.filter(like => like.post_id === post.id);
      const liked = Boolean(viewer && postLikes.some(like => like.owner_id === viewer.id));
      const likeButton = node('button', 'travel-action', (liked ? '♥ Unlike' : '♡ Like') + ' · ' + postLikes.length);
      likeButton.type = 'button';
      likeButton.disabled = !viewer;
      likeButton.addEventListener('click', async () => {
        if (!viewer) return;
        likeButton.disabled = true;
        const result = liked
          ? await client.from('kaveso_travel_likes').delete().eq('post_id', post.id).eq('owner_id', viewer.id)
          : await client.from('kaveso_travel_likes').insert({ post_id: post.id, owner_id: viewer.id });
        if (result.error) say('Could not update the reaction: ' + result.error.message);
        await loadFeed();
      });
      actions.append(likeButton);
      if (viewer && viewer.id !== post.owner_id) {
        const follow = node('button', 'travel-action', 'Follow');
        follow.type = 'button';
        follow.addEventListener('click', async () => {
          follow.disabled = true;
          const result = await client.from('kaveso_travel_follows').upsert(
            { follower_id: viewer.id, following_id: post.owner_id, status: 'accepted' },
            { onConflict: 'follower_id,following_id', ignoreDuplicates: true }
          );
          say(result.error ? 'Could not follow this traveler: ' + result.error.message : 'You are now following this traveler.');
          follow.textContent = result.error ? 'Follow' : 'Following';
        });
        actions.append(follow);
      }
      actions.append(node('span', 'travel-comment-count', comments.filter(item => item.post_id === post.id).length + ' comments'));
      card.append(actions);
      if (viewer) {
        const commentForm = node('form', 'travel-comment-form');
        const input = node('input', 'travel-comment-input');
        input.type = 'text'; input.maxLength = 2000; input.required = true;
        input.placeholder = 'Write a comment…'; input.setAttribute('aria-label', 'Write a comment');
        const submit = node('button', 'travel-action', 'Comment');
        submit.type = 'submit';
        commentForm.append(input, submit);
        commentForm.addEventListener('submit', async event => {
          event.preventDefault();
          submit.disabled = true;
          const result = await client.from('kaveso_travel_comments').insert({ post_id: post.id, owner_id: viewer.id, body: input.value.trim() });
          if (result.error) say('Could not add your comment: ' + result.error.message);
          else say('Comment added.');
          await loadFeed();
        });
        card.append(commentForm);
      }
      feed.append(card);
    });
  }

  postForm.addEventListener('submit', async event => {
    event.preventDefault();
    const client = supabase();
    const user = currentUser();
    if (!client || !user) { say('Please sign in first.'); return; }
    const button = $('button[type="submit"]', postForm);
    button.disabled = true;
    const body = $('#travelPostBody')?.value.trim() || '';
    const destination = $('#travelPostDestination')?.value.trim() || '';
    const visibility = $('#travelPostVisibility')?.value || 'public';
    const { error } = await client.from('kaveso_travel_posts').insert({
      owner_id: user.id, body, destination: destination || null, visibility
    });
    button.disabled = false;
    if (error) { say('Post could not be published: ' + error.message); return; }
    postForm.reset();
    say('Your travel post was published.');
    await loadFeed();
  });

  tripForm.addEventListener('submit', async event => {
    event.preventDefault();
    const client = supabase();
    const user = currentUser();
    if (!client || !user) { say('Please sign in first.'); return; }
    const button = $('button[type="submit"]', tripForm);
    button.disabled = true;
    const payload = {
      owner_id: user.id,
      title: $('#travelTripTitle')?.value.trim() || '',
      destination: $('#travelTripDestination')?.value.trim() || '',
      start_date: $('#travelTripStart')?.value || null,
      end_date: $('#travelTripEnd')?.value || null,
      visibility: $('#travelTripVisibility')?.value || 'private'
    };
    const { error } = await client.from('kaveso_trips').insert(payload);
    button.disabled = false;
    if (error) { say('Trip could not be saved: ' + error.message); return; }
    tripForm.reset();
    say('Your trip plan was saved.');
    await loadTrips();
  });

  async function startPiTravelPayment(request, button) {
    const client = supabase();
    const user = currentUser();
    if (!client || !user) { say('Please sign in first.'); return; }
    if (!user.app_metadata?.pi_uid) {
      say('Sign in with Pi to pay.');
      $('#piLoginBtn')?.click();
      return;
    }
    if (!window.Pi || window.__KAVESO_PI_INITIALIZED__ !== true) {
      say('Pi payment is available only after the Pi SDK is ready in Pi Browser.');
      return;
    }
    const { data, error } = await client.auth.getSession();
    const accessToken = data?.session?.access_token;
    if (error || !accessToken) { say('Your secure KAVESO session has expired. Sign in again.'); return; }
    button.disabled = true;
    const paymentData = {
      amount: Number(request.quoted_amount),
      memo: 'KAVESO hotel request ' + request.id,
      metadata: { kaveso_product: 'travel_booking_request', booking_request_id: request.id }
    };
    try {
      window.Pi.createPayment(paymentData, {
        onReadyForServerApproval: async paymentId => {
          try {
            const response = await fetch('/api/payments/approve', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
              body: JSON.stringify({ paymentId, bookingRequestId: request.id })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.approved) throw new Error(result.error || 'KAVESO could not approve this Pi payment.');
            say('Pi payment approved. Waiting for blockchain confirmation.');
          } catch (error) {
            say(error?.message || 'Pi payment approval failed. No booking payment has been confirmed.');
            button.disabled = false;
            throw error;
          }
        },
        onReadyForServerCompletion: async (paymentId, txid) => {
          try {
            const response = await fetch('/api/payments/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
              body: JSON.stringify({ paymentId, bookingRequestId: request.id, txid })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.completed) throw new Error(result.error || 'Pi has not verified the blockchain transaction.');
            say('Pi payment completed and verified. The hotel provider must still confirm the reservation.');
            await loadBookingRequests();
          } catch (error) {
            say(error?.message || 'Pi payment completion is still pending. Do not pay again.');
            button.disabled = false;
          }
        },
        onCancel: () => {
          say('Pi payment cancelled.');
          button.disabled = false;
        },
        onError: error => {
          say(error?.message || 'Pi payment could not be completed.');
          button.disabled = false;
        }
      });
    } catch (error) {
      say(error?.message || 'Could not open Pi payment.');
      button.disabled = false;
    }
  }

  async function loadBookingRequests() {
    const client = supabase();
    const user = currentUser();
    const target = $('#travelBookingRequests');
    if (!target) return;
    target.replaceChildren();
    if (!client || !user) {
      target.append(node('p', 'travel-empty', 'Sign in to view your hotel requests.'));
      return;
    }
    const { data, error } = await client.from('kaveso_travel_booking_requests')
      .select('id,hotel_name,check_in,check_out,guests,status,payment_status,quoted_amount,quoted_currency,created_at')
      .eq('owner_id', user.id).order('created_at', { ascending: false }).limit(10);
    if (error) {
      target.append(node('p', 'travel-empty', 'Hotel request services are unavailable. Apply the travel migration first.'));
      return;
    }
    if (!data?.length) {
      target.append(node('p', 'travel-empty', 'Your hotel requests will appear here.'));
      return;
    }
    data.forEach(request => {
      const card = node('article', 'travel-trip-card');
      card.append(node('strong', '', request.hotel_name));
      card.append(node('span', 'travel-trip-destination', dateLabel(request.check_in) + ' – ' + dateLabel(request.check_out) + ' · ' + request.guests + ' guests'));
      card.append(node('small', 'travel-trip-status', 'Request: ' + request.status + ' · Payment: ' + request.payment_status));
      if (request.quoted_amount && request.quoted_currency) {
        card.append(node('small', 'muted', 'Provider quote: ' + request.quoted_amount + ' ' + request.quoted_currency));
      }
      if (request.status === 'quoted' && Number(request.quoted_amount) > 0 && String(request.quoted_currency || '').toLowerCase() === 'pi' && request.payment_status === 'unpaid') {
        const pay = node('button', 'travel-action travel-pay-button', 'Pay with Pi · ' + request.quoted_amount);
        pay.type = 'button';
        pay.addEventListener('click', () => startPiTravelPayment(request, pay));
        card.append(pay);
      } else if (request.payment_status === 'pending') {
        card.append(node('small', 'muted', 'Pi payment awaiting confirmation.'));
      } else if (request.payment_status === 'paid') {
        card.append(node('small', 'travel-trip-status', 'Payment confirmed by Pi; hotel reservation still awaits provider confirmation.'));
      }
      target.append(card);
    });
  }

  bookingForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const client = supabase();
    const user = currentUser();
    if (!client || !user) { say('Please sign in first.'); return; }
    const checkIn = $('#travelCheckIn')?.value || '';
    const checkOut = $('#travelCheckOut')?.value || '';
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      say('Check-out must be later than check-in.');
      return;
    }
    const button = $('button[type="submit"]', bookingForm);
    const hotelName = $('#travelHotelName')?.value.trim() || '';
    const guests = Number($('#travelGuests')?.value || 1);
    if (!hotelName) { say('Choose a hotel before sending your request.'); return; }
    if (!Number.isInteger(guests) || guests < 1 || guests > 30) { say('Enter a valid guest count between 1 and 30.'); return; }
    button.disabled = true;
    try {
      const { error } = await client.from('kaveso_travel_booking_requests').insert({
        owner_id: user.id,
        hotel_ref: $('#travelHotelRef')?.value.trim() || hotelName,
        hotel_name: hotelName,
        check_in: checkIn,
        check_out: checkOut,
        guests,
        message: $('#travelBookingMessage')?.value.trim() || ''
      });
      if (error) { say('Hotel request could not be sent: ' + error.message); return; }
      bookingForm.reset();
      $('#travelGuests').value = '1';
      say('Your hotel request was sent. It is not a confirmed reservation yet.');
      await loadBookingRequests();
    } catch (error) {
      say('The hotel request could not be sent because the connection was interrupted. Please retry; no reservation has been confirmed.');
      console.warn('KAVESO hotel request submission failed:', error?.message || error);
    } finally {
      button.disabled = false;
    }
  });

  async function recoverIncompletePiPayment() {
    const incomplete = window.__KAVESO_INCOMPLETE_PI_PAYMENT__;
    const client = supabase();
    if (!incomplete?.identifier || !client || !currentUser()?.app_metadata?.pi_uid) return;
    const { data, error } = await client.auth.getSession();
    const token = data?.session?.access_token;
    if (error || !token) return;
    try {
      const response = await fetch('/api/payments/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, Accept: 'application/json' },
        body: JSON.stringify({ paymentId: incomplete.identifier })
      });
      const result = await response.json().catch(() => ({}));
      if (result.completed) {
        delete window.__KAVESO_INCOMPLETE_PI_PAYMENT__;
        say('An interrupted Pi payment was securely recovered and verified. The hotel provider must still confirm the reservation.');
        await loadBookingRequests();
      } else if (result.cancelled) {
        delete window.__KAVESO_INCOMPLETE_PI_PAYMENT__;
        say('The interrupted Pi payment was cancelled. No hotel reservation was confirmed.');
      } else if (result.pending) {
        say('An earlier Pi payment is still awaiting blockchain verification. Do not submit another payment.');
      } else if (!response.ok) {
        say(result.error || 'The interrupted Pi payment could not yet be recovered. Do not pay again.');
      }
    } catch {
      say('The interrupted Pi payment could not be checked because the connection was interrupted. Do not pay again.');
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-hotel-request]');
    if (!button) return;
    const hotelName = button.dataset.hotelName || '';
    const hotelRef = button.dataset.hotelRef || hotelName;
    const nameInput = $('#travelHotelName');
    const refInput = $('#travelHotelRef');
    if (nameInput) nameInput.value = hotelName;
    if (refInput) refInput.value = hotelRef;
    bookingForm?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!currentUser()) {
      say('Sign in to request a hotel reservation.');
      $('#accountBtn')?.click();
    } else {
      say('Hotel selected. Choose your dates and send the request to the provider.');
    }
  });

  async function refresh() {
    const user = currentUser();
    if (user) await ensureTravelProfile(user);
    await Promise.all([loadFeed(), loadTrips(), loadBookingRequests()]);
    postForm.querySelectorAll('input,textarea,select,button').forEach(el => { el.disabled = !user; });
    tripForm.querySelectorAll('input,textarea,select,button').forEach(el => { el.disabled = !user; });
    bookingForm?.querySelectorAll('input,textarea,select,button').forEach(el => { el.disabled = !user; });
    if (!user) say('Sign in to share trips and posts.');
    else say('');
  }

  window.addEventListener('kaveso-auth-state-changed', refresh);
  window.addEventListener('kaveso-pi-session-result', event => { if (event.detail?.ok) { refresh(); recoverIncompletePiPayment(); } });
  refresh();
})();
