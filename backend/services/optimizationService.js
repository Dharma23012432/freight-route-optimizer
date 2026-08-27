/**
 * Nearest-neighbor heuristic for the Traveling Salesman-style route problem.
 * Starts at the depot (index 0) and repeatedly visits the closest unvisited stop.
 * Not optimal (TSP is NP-hard) but gives a strong, fast, demo-friendly result.
 *
 * @param {number[][]} distances - NxN distance matrix
 * @param {number} startIndex - index of the depot/starting point
 * @returns {number[]} order of indices to visit
 */
function nearestNeighborRoute(distances, startIndex = 0) {
  const n = distances.length;
  const visited = new Array(n).fill(false);
  const route = [startIndex];
  visited[startIndex] = true;

  let current = startIndex;
  for (let step = 0; step < n - 1; step++) {
    let nearest = -1;
    let nearestDist = Infinity;
    for (let j = 0; j < n; j++) {
      if (!visited[j] && distances[current][j] < nearestDist) {
        nearestDist = distances[current][j];
        nearest = j;
      }
    }
    route.push(nearest);
    visited[nearest] = true;
    current = nearest;
  }

  return route;
}

/**
 * Naive route = visiting stops in the original input order (no optimization).
 * Used as the "before" comparison baseline.
 */
function naiveRoute(n) {
  return Array.from({ length: n }, (_, i) => i);
}

/**
 * Calculates total distance (km) and total duration (seconds) for a given route order.
 */
function calculateRouteMetrics(route, distances, durations) {
  let totalDistance = 0;
  let totalDuration = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const from = route[i];
    const to = route[i + 1];
    totalDistance += distances[from][to];
    totalDuration += durations[from][to];
  }
  return { totalDistance, totalDuration };
}

module.exports = { nearestNeighborRoute, naiveRoute, calculateRouteMetrics };
