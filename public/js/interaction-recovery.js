/* Minimal interaction recovery if a deferred module fails to load. */
(function () {
  if (window.__KAVESO_INTERACTION_RECOVERY__) return;
  window.__KAVESO_INTERACTION_RECOVERY__ = true;
  document.addEventListener('click', async function (event) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    if (!target) return;
    const account = target.closest('#accountBtn');
    if (account && !window.__KAVESO_AUTH_MODULE_READY__) {
      event.preventDefault();
      const backdrop = document.getElementById('authBackdrop');
      if (backdrop) backdrop.style.display = 'flex';
      return;
    }
    if (target.closest('#authClose') && !window.__KAVESO_AUTH_MODULE_READY__) {
      const backdrop = document.getElementById('authBackdrop');
      if (backdrop) backdrop.style.display = 'none';
      return;
    }
    if (target.closest('#authBackdrop') && target.id === 'authBackdrop' && !window.__KAVESO_AUTH_MODULE_READY__) {
      target.style.display = 'none';
      return;
    }
    const hotelButton = target.closest('#searchNearbyHotelsBtn, [data-nearby-hotels]');
    if (!hotelButton || window.__KAVESO_HOTEL_MODULE_READY__) return;
    event.preventDefault();
    const group = hotelButton.closest('.hotel-search-cta, .company-location-actions') || hotelButton.parentElement;
    let panel = group && group.querySelector('[data-hotel-results]');
    if (!panel && group) {
      panel = document.createElement('div');
      panel.className = 'nearby-hotels-results';
      panel.dataset.hotelResults = '';
      group.appendChild(panel);
    }
    if (!panel) return;
    panel.hidden = false;
    hotelButton.disabled = true;
    const isSearch = hotelButton.id === 'searchNearbyHotelsBtn';
    const query = isSearch
      ? (document.getElementById('hotelLocationSearch')?.value || '').trim()
      : [hotelButton.dataset.city || '', hotelButton.dataset.country || ''].filter(Boolean).join(', ');
    if (!query) {
      panel.textContent = 'Enter a company, city or address to search for nearby hotels.';
      hotelButton.disabled = false;
      return;
    }
    const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('hotels near ' + query);
    panel.innerHTML = '<p>Searching nearby hotels…</p><p><a target="_blank" rel="noopener noreferrer" href="' + maps + '">Open nearby hotels in Google Maps ↗</a></p>';
    try {
      const response = await fetch('/api/nearby-hotels?q=' + encodeURIComponent(query), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Hotel service unavailable');
      const data = await response.json();
      const hotels = (data.elements || []).filter(item => item.tags && (item.tags.name || item.tags['name:en']));
      if (!hotels.length) {
        panel.innerHTML = '<p>No hotel listings were returned for this location.</p><p><a target="_blank" rel="noopener noreferrer" href="' + maps + '">View nearby hotels in Google Maps ↗</a></p>';
      } else {
        panel.innerHTML = '<p><strong>Nearby hotels</strong></p>' + hotels.slice(0, 30).map(item => {
          const name = String(item.tags.name || item.tags['name:en']).replace(/[&<>"]/g, '');
          return '<p>• ' + name + '</p>';
        }).join('') + '<p><a target="_blank" rel="noopener noreferrer" href="' + maps + '">Open map ↗</a></p>';
      }
    } catch (_) {
      panel.innerHTML = '<p>Hotel directory could not be reached right now.</p><p><a target="_blank" rel="noopener noreferrer" href="' + maps + '">Search nearby hotels in Google Maps ↗</a></p>';
    } finally {
      hotelButton.disabled = false;
    }
  }, true);
})();
