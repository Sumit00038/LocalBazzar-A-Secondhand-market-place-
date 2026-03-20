// frontend/js/api.js
const BASE = 'http://localhost:3000/api';

async function req(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(BASE + path, opts);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'API error');
  return data;
}

const API = {
  // Listings
  getListings:  (params = {}) => req('GET', '/listings?' + new URLSearchParams(params)),
  getListing:   (id)          => req('GET', `/listings/${id}`),
  getStats:     ()            => req('GET', '/listings/stats'),
  createListing:(body)        => req('POST', '/listings', body),
  updateListing:(id, body)    => req('PUT', `/listings/${id}`, body),
  deleteListing:(id)          => req('DELETE', `/listings/${id}`),
  getMyListings:(sellerId)    => req('GET', `/listings/seller/${sellerId}`),

  // Chat
  getHistory: (roomId)  => req('GET', `/chat/${roomId}`),
  getInbox:   (userId)  => req('GET', `/chat/inbox/${userId}`),
};

window.API = API;
