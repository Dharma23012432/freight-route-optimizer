const Address = require('../models/Address');
const { buildDistanceMatrix, getRouteGeometry } = require('../services/routingService');
const { nearestNeighborRoute, naiveRoute, calculateRouteMetrics } = require('../services/optimizationService');

exports.optimizeRoute = async (req, res) => {
  try {
    const addresses = await Address.find().sort({ createdAt: 1 });

    if (addresses.length < 2) {
      return res.status(400).json({ error: 'Need at least 2 addresses to compute a route' });
    }

    // Ensure a depot exists; if none marked, use the first address as depot
    let depotIndex = addresses.findIndex(a => a.isDepot);
    if (depotIndex === -1) depotIndex = 0;

    const { distances, durations, source } = await buildDistanceMatrix(addresses);

    // Optimized route (nearest-neighbor starting at depot)
    const optimizedOrder = nearestNeighborRoute(distances, depotIndex);
    const optimizedMetrics = calculateRouteMetrics(optimizedOrder, distances, durations);

    // Naive route (original input order) for comparison
    const naiveOrder = naiveRoute(addresses.length);
    const naiveMetrics = calculateRouteMetrics(naiveOrder, distances, durations);

    const toStopList = (order) => order.map(idx => ({
      id: addresses[idx]._id,
      name: addresses[idx].name,
      fullAddress: addresses[idx].fullAddress,
      lat: addresses[idx].lat,
      lng: addresses[idx].lng
    }));

    const distanceSaved = naiveMetrics.totalDistance - optimizedMetrics.totalDistance;
    const percentSaved = naiveMetrics.totalDistance > 0
      ? ((distanceSaved / naiveMetrics.totalDistance) * 100)
      : 0;

    // Fetch real road-following geometry for the optimized route (for map display)
    const optimizedStopCoords = optimizedOrder.map(idx => ({
      lat: addresses[idx].lat,
      lng: addresses[idx].lng
    }));
    const geometry = await getRouteGeometry(optimizedStopCoords);

    res.json({
      dataSource: source, // 'openrouteservice' or 'haversine-fallback'
      routeGeometry: geometry.path,       // array of [lat, lng] following real roads
      geometrySource: geometry.source,    // 'openrouteservice' or 'straight-line-fallback'
      optimized: {
        stops: toStopList(optimizedOrder),
        totalDistanceKm: Number(optimizedMetrics.totalDistance.toFixed(2)),
        totalDurationMin: Number((optimizedMetrics.totalDuration / 60).toFixed(1))
      },
      naive: {
        stops: toStopList(naiveOrder),
        totalDistanceKm: Number(naiveMetrics.totalDistance.toFixed(2)),
        totalDurationMin: Number((naiveMetrics.totalDuration / 60).toFixed(1))
      },
      savings: {
        distanceKm: Number(distanceSaved.toFixed(2)),
        percent: Number(percentSaved.toFixed(1))
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
