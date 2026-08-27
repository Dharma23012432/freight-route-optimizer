const axios = require('axios');

const ORS_MATRIX_URL = 'https://api.openrouteservice.org/v2/matrix/driving-car';

// Haversine formula - straight-line distance fallback (km) when ORS is unavailable
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Builds an NxN distance matrix (in km) and duration matrix (in minutes)
 * for the given list of addresses [{lat, lng}, ...].
 * Tries OpenRouteService first; falls back to haversine estimation if
 * the API key is missing/invalid or the request fails.
 */
async function buildDistanceMatrix(addresses) {
  const apiKey = process.env.ORS_API_KEY;
  const coordinates = addresses.map(a => [a.lng, a.lat]); // ORS wants [lng, lat]

  if (apiKey && apiKey !== 'your_openrouteservice_api_key_here') {
    try {
      const response = await axios.post(
        ORS_MATRIX_URL,
        {
          locations: coordinates,
          metrics: ['distance', 'duration'],
          units: 'km'
        },
        {
          headers: {
            Authorization: apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );
      return {
        distances: response.data.distances,   // km
        durations: response.data.durations,   // seconds
        source: 'openrouteservice'
      };
    } catch (err) {
      console.warn('ORS matrix request failed, falling back to haversine:', err.message);
    }
  }

  // Fallback: compute haversine distance matrix locally
  const n = addresses.length;
  const distances = Array.from({ length: n }, () => new Array(n).fill(0));
  const durations = Array.from({ length: n }, () => new Array(n).fill(0));
  const avgSpeedKmh = 35; // assumed average city delivery speed

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        const d = haversineDistance(
          addresses[i].lat, addresses[i].lng,
          addresses[j].lat, addresses[j].lng
        );
        distances[i][j] = d;
        durations[i][j] = (d / avgSpeedKmh) * 3600; // seconds
      }
    }
  }

  return { distances, durations, source: 'haversine-fallback' };
}

const ORS_DIRECTIONS_URL = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson';

/**
 * Fetches the actual road-following route geometry for an ordered list of stops.
 * Returns an array of [lat, lng] pairs tracing the real streets (for Leaflet Polyline).
 * Falls back to straight lines between stops if ORS is unavailable.
 *
 * @param {{lat:number, lng:number}[]} orderedStops - stops in visiting order
 */
async function getRouteGeometry(orderedStops) {
  const apiKey = process.env.ORS_API_KEY;
  const coordinates = orderedStops.map(s => [s.lng, s.lat]); // ORS wants [lng, lat]

  if (apiKey && apiKey !== 'your_openrouteservice_api_key_here' && orderedStops.length >= 2) {
    try {
      const response = await axios.post(
        ORS_DIRECTIONS_URL,
        { coordinates },
        {
          headers: {
            Authorization: apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );
      // GeoJSON coordinates are [lng, lat] - flip to [lat, lng] for Leaflet
      const coords = response.data.features[0].geometry.coordinates;
      return {
        path: coords.map(([lng, lat]) => [lat, lng]),
        source: 'openrouteservice'
      };
    } catch (err) {
      console.warn('ORS directions request failed, falling back to straight lines:', err.message);
    }
  }

  // Fallback: straight lines between stops in order
  return {
    path: orderedStops.map(s => [s.lat, s.lng]),
    source: 'straight-line-fallback'
  };
}

module.exports = { buildDistanceMatrix, haversineDistance, getRouteGeometry };
