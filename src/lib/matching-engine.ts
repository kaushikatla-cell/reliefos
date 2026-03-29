/**
 * ReliefOS Matching Engine v2.0
 * Priority-Weighted Greedy Bipartite Matching
 *
 * Weights: urgency 35% | perishability 30% | vulnerability 20% | demand_gap 10% | distance 5%
 */

export interface DonationInput {
  id: string;
  item_name: string;
  category_id: string;
  quantity_remaining: number;
  unit: string;
  perishability_days: number;
  expires_at: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  estimated_value_usd: number;
}

export interface DemandInput {
  id: string;
  recipient_id: string;
  recipient_name: string;
  item_name: string;
  category_id: string;
  quantity_remaining: number;
  unit: string;
  urgency: number;
  vulnerability_score: number;
  quantity_needed: number;
  quantity_fulfilled: number;
  location_lat: number | null;
  location_lng: number | null;
  household_size: number;
  needed_by: string | null;
}

export interface AllocationResult {
  donation_id: string;
  demand_request_id: string;
  allocated_quantity: number;
  unit: string;
  score_total: number;
  score_urgency: number;
  score_perishability: number;
  score_distance: number;
  score_demand_gap: number;
  score_vulnerability: number;
  estimated_distance_km: number;
  explanation: string;
}

export interface MatchingReport {
  allocations: AllocationResult[];
  summary: {
    total_allocations: number;
    total_items_matched: number;
    unique_recipients_served: number;
    estimated_people_served: number;
    waste_prevented_units: number;
    efficiency_score: number;
    unmet_demand_count: number;
    unallocated_supply_count: number;
  };
  timestamp: string;
  algorithm_version: string;
}

export const WEIGHTS = {
  urgency:       0.35,
  perishability: 0.30,
  vulnerability: 0.20,
  demand_gap:    0.10,
  distance:      0.05,
} as const;

// ─── Scoring helpers ─────────────────────────────────────────

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function scoreUrgency(urgency: number): number {
  return (Math.max(1, Math.min(5, urgency)) - 1) / 4;
}

function scorePerishability(expiresAt: string): number {
  const daysLeft = (new Date(expiresAt).getTime() - Date.now()) / 86_400_000;
  if (daysLeft <= 0) return 0;
  if (daysLeft <= 1) return 1.0;
  if (daysLeft <= 3) return 0.95;
  if (daysLeft <= 7) return 0.85;
  return Math.exp(-daysLeft / 30);
}

function scoreVulnerability(
  vulnerabilityScore: number,
  householdSize: number,
  neededBy: string | null
): number {
  let score = (vulnerabilityScore - 1) / 9;
  if (neededBy) {
    const days = (new Date(neededBy).getTime() - Date.now()) / 86_400_000;
    if (days <= 1) score = Math.min(1, score + 0.3);
    else if (days <= 3) score = Math.min(1, score + 0.15);
  }
  return Math.min(1, score + Math.min(0.1, householdSize / 100));
}

function scoreDemandGap(fulfilled: number, needed: number): number {
  if (needed <= 0) return 0;
  return 1 - fulfilled / needed;
}

function scoreDistance(distanceKm: number): number {
  if (distanceKm < 0) return 0.5;
  return Math.max(0, 1 - distanceKm / 50);
}

// ─── Explanation builder ─────────────────────────────────────

interface Scores {
  urgency: number;
  perishability: number;
  vulnerability: number;
  demand_gap: number;
  distance: number;
  total: number;
}

function buildExplanation(
  scores: Scores,
  demand: DemandInput,
  distanceKm: number
): string {
  const parts: string[] = [];
  if (scores.urgency > 0.8)       parts.push(`🚨 Emergency urgency (${demand.urgency}/5)`);
  else if (scores.urgency > 0.5)  parts.push(`⚠️ High urgency (${demand.urgency}/5)`);
  if (scores.perishability > 0.85) parts.push('⏰ Expires within 3 days');
  else if (scores.perishability > 0.7) parts.push('📅 Expiring within a week');
  if (scores.vulnerability > 0.7)  parts.push('🏘️ High-vulnerability household');
  if (scores.demand_gap > 0.8)     parts.push('📊 Demand largely unmet');
  if (distanceKm >= 0)             parts.push(`📍 ${distanceKm.toFixed(1)} km away`);
  return parts.join(' · ') || `Score ${(scores.total * 100).toFixed(0)}/100`;
}

// ─── ScoredPair (module-scope) ───────────────────────────────

interface ScoredPair {
  donationIdx: number;
  demandIdx: number;
  scores: Scores;
  distanceKm: number;
}

// ─── Main engine ─────────────────────────────────────────────

export function runMatchingEngine(
  donations: DonationInput[],
  demands: DemandInput[]
): MatchingReport {
  const donationPool = donations.map(d => ({ ...d, remaining: d.quantity_remaining }));
  const demandPool   = demands.map(d => ({ ...d, remaining: d.quantity_remaining }));

  // Step 1 — score all same-category, same-unit pairs
  const candidates: ScoredPair[] = [];

  for (let di = 0; di < donationPool.length; di++) {
    const don = donationPool[di];
    for (let ri = 0; ri < demandPool.length; ri++) {
      const dem = demandPool[ri];
      if (don.category_id !== dem.category_id) continue;
      if (don.unit !== dem.unit) continue;

      let distanceKm = -1;
      if (don.pickup_lat != null && don.pickup_lng != null &&
          dem.location_lat != null && dem.location_lng != null) {
        distanceKm = haversineKm(don.pickup_lat, don.pickup_lng, dem.location_lat, dem.location_lng);
      }

      const sUrg  = scoreUrgency(dem.urgency);
      const sPer  = scorePerishability(don.expires_at);
      const sVul  = scoreVulnerability(dem.vulnerability_score, dem.household_size, dem.needed_by);
      const sGap  = scoreDemandGap(dem.quantity_fulfilled, dem.quantity_needed);
      const sDist = scoreDistance(distanceKm);

      const total =
        WEIGHTS.urgency       * sUrg  +
        WEIGHTS.perishability * sPer  +
        WEIGHTS.vulnerability * sVul  +
        WEIGHTS.demand_gap    * sGap  +
        WEIGHTS.distance      * sDist;

      candidates.push({
        donationIdx: di,
        demandIdx: ri,
        scores: { urgency: sUrg, perishability: sPer, vulnerability: sVul,
                  demand_gap: sGap, distance: sDist, total },
        distanceKm,
      });
    }
  }

  // Step 2 — sort by composite score
  candidates.sort((a, b) => b.scores.total - a.scores.total);

  // Step 3 — greedy allocation
  const allocations: AllocationResult[] = [];

  for (const c of candidates) {
    const don = donationPool[c.donationIdx];
    const dem = demandPool[c.demandIdx];
    if (don.remaining <= 0.001 || dem.remaining <= 0.001) continue;

    const qty = Math.min(don.remaining, dem.remaining);
    don.remaining -= qty;
    dem.remaining -= qty;

    allocations.push({
      donation_id:       don.id,
      demand_request_id: dem.id,
      allocated_quantity: Number(qty.toFixed(2)),
      unit:               don.unit,
      score_total:        Number(c.scores.total.toFixed(4)),
      score_urgency:      Number(c.scores.urgency.toFixed(4)),
      score_perishability:Number(c.scores.perishability.toFixed(4)),
      score_distance:     Number(c.scores.distance.toFixed(4)),
      score_demand_gap:   Number(c.scores.demand_gap.toFixed(4)),
      score_vulnerability:Number(c.scores.vulnerability.toFixed(4)),
      estimated_distance_km: Number(c.distanceKm.toFixed(2)),
      explanation: buildExplanation(c.scores, dem, c.distanceKm),
    });
  }

  // Step 4 — summary metrics
  const uniqueRecipients = new Set(
    allocations.map(a => demands.find(d => d.id === a.demand_request_id)?.recipient_id)
  ).size;

  const totalItems = allocations.reduce((s, a) => s + a.allocated_quantity, 0);

  const estimatedPeople = demands
    .filter(d => allocations.some(a => a.demand_request_id === d.id))
    .reduce((s, d) => s + d.household_size, 0);

  // Perishables rescued: allocated qty from donations expiring within 7 days
  const wastePreventedUnits = allocations.reduce((s, a) => {
    const don = donations.find(d => d.id === a.donation_id);
    if (!don) return s;
    const daysLeft = (new Date(don.expires_at).getTime() - Date.now()) / 86_400_000;
    return s + (daysLeft <= 7 ? a.allocated_quantity : 0);
  }, 0);

  const totalWeightedDemand = demands.reduce((s, d) => s + d.quantity_remaining * d.urgency, 0);
  const totalWeightedFilled = allocations.reduce((s, a) => {
    const d = demands.find(x => x.id === a.demand_request_id);
    return s + a.allocated_quantity * (d?.urgency ?? 3);
  }, 0);
  const efficiencyScore =
    totalWeightedDemand > 0
      ? Math.min(100, (totalWeightedFilled / totalWeightedDemand) * 100)
      : 100;

  return {
    allocations,
    summary: {
      total_allocations:        allocations.length,
      total_items_matched:      Number(totalItems.toFixed(2)),
      unique_recipients_served: uniqueRecipients,
      estimated_people_served:  estimatedPeople,
      waste_prevented_units:    Number(wastePreventedUnits.toFixed(2)),
      efficiency_score:         Number(efficiencyScore.toFixed(1)),
      unmet_demand_count:       demandPool.filter(d => d.remaining > 0.001).length,
      unallocated_supply_count: donationPool.filter(d => d.remaining > 0.001).length,
    },
    timestamp:         new Date().toISOString(),
    algorithm_version: 'v2.0',
  };
}

// ─── Demand forecasting (EWMA + linear regression trend) ─────

export interface ForecastInput {
  category_id: string;
  historical_weekly_demand: number[];
}

export interface ForecastOutput {
  category_id: string;
  next_week_forecast: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  confidence: 'high' | 'medium' | 'low';
}

export function forecastDemand(inputs: ForecastInput[]): ForecastOutput[] {
  const ALPHA = 0.3;
  return inputs.map(input => {
    const series = input.historical_weekly_demand;
    if (series.length === 0) {
      return { category_id: input.category_id, next_week_forecast: 0, trend: 'stable', confidence: 'low' };
    }

    let ewma = series[0];
    for (let i = 1; i < series.length; i++) ewma = ALPHA * series[i] + (1 - ALPHA) * ewma;

    const n = series.length;
    const xMean = (n - 1) / 2;
    const yMean = series.reduce((a, b) => a + b, 0) / n;
    const denominator = series.reduce((s, _, i) => s + (i - xMean) ** 2, 0);
    const slope = denominator === 0
      ? 0
      : series.reduce((s, y, i) => s + (i - xMean) * (y - yMean), 0) / denominator;

    const trend: ForecastOutput['trend'] =
      slope >  yMean * 0.05 ? 'increasing' :
      slope < -yMean * 0.05 ? 'decreasing' : 'stable';

    return {
      category_id:        input.category_id,
      next_week_forecast: Math.max(0, Math.round(ewma)),
      trend,
      confidence: n >= 8 ? 'high' : n >= 4 ? 'medium' : 'low',
    };
  });
}
