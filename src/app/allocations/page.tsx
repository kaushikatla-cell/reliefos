'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import ScoreBreakdown from '@/components/ui/ScoreBreakdown';
import UrgencyPips from '@/components/ui/UrgencyPips';
import toast from 'react-hot-toast';
import { URGENCY_LABELS, URGENCY_BADGE_CLASS } from '@/lib/constants';

interface AllocResult {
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
  // enriched client-side from report
  donation_name?: string;
  demand_name?: string;
  recipient_name?: string;
  urgency?: number;
  neighborhood?: string;
}

interface RunReport {
  event_id: string;
  report: {
    allocations: AllocResult[];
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
  };
  message: string;
}

export default function AllocationsPage() {
  const [running, setRunning]       = useState(false);
  const [result, setResult]         = useState<RunReport | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [supplyCount, setSupplyCount]   = useState<number | null>(null);
  const [demandCount, setDemandCount]   = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/donations?status=available,partially_allocated').then(r => r.json()),
      fetch('/api/demand?status=open,partially_fulfilled').then(r => r.json()),
    ]).then(([d, dem]) => {
      setSupplyCount(d.donations?.length ?? 0);
      setDemandCount(dem.demands?.length ?? 0);
    });
  }, []);

  async function handleRun() {
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch('/api/allocations/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_name: `Distribution Run — ${new Date().toLocaleDateString()}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Engine error.');
      setResult(data);
      setSupplyCount(s => (s ?? 0));
      setDemandCount(0);
      toast.success(data.message);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  }

  function scoreTier(score: number): 'high' | 'medium' | 'low' {
    if (score >= 0.70) return 'high';
    if (score >= 0.45) return 'medium';
    return 'low';
  }

  const summary = result?.report.summary;
  const allocations = result?.report.allocations ?? [];
  const avgScore = allocations.length
    ? Math.round((allocations.reduce((s, a) => s + a.score_total, 0) / allocations.length) * 100)
    : 0;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <div className="page-header">
          <div>
            <div className="page-title">Matching Engine</div>
            <div className="page-subtitle">Algorithmically allocate supply to demand</div>
          </div>
          {result && (
            <span className="badge badge-green">● RUN COMPLETE</span>
          )}
        </div>

        <div className="page-body">
          {/* Engine banner */}
          <div className="engine-banner">
            <div>
              <div className="engine-title">⚡ Priority-Weighted Greedy Matching v2.0</div>
              <div className="engine-sub">
                {supplyCount != null ? `${supplyCount} donations available` : '…'} ·{' '}
                {demandCount != null ? `${demandCount} demand requests open` : '…'} ·{' '}
                Weights: urgency 35% | perishability 30% | vulnerability 20% | demand gap 10% | distance 5%
              </div>
            </div>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleRun}
              disabled={running || supplyCount === 0 || demandCount === 0}
            >
              {running ? <span className="spinner" /> : '⚡'}
              {running ? 'Running…' : 'Run Allocation Engine'}
            </button>
          </div>

          {/* Pre-run empty state */}
          {!result && !running && (
            <div className="card">
              <div className="card-body">
                <div className="empty">
                  <div className="empty-icon">🧩</div>
                  <div className="empty-title">Ready to Match Supply to Demand</div>
                  <div className="empty-sub">
                    The engine scores every donation-demand pair across 5 weighted factors
                    and greedily builds the optimal allocation plan.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Running indicator */}
          {running && (
            <div className="card">
              <div className="card-body">
                <div className="empty">
                  <div style={{ fontSize: 44, marginBottom: 14 }}>⚡</div>
                  <div className="empty-title">Running allocation engine…</div>
                  <div className="empty-sub" style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center', marginTop: 12 }}>
                    <span className="spinner" /> Scoring pairs and building allocation plan
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {result && summary && (
            <>
              {/* Summary KPIs */}
              <div className="kpi-grid" style={{ marginBottom: 22 }}>
                <div className="kpi-card accent">
                  <div className="kpi-label">Allocations Made</div>
                  <div className="kpi-value green">{summary.total_allocations}</div>
                  <div className="kpi-unit">matched pairs</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Recipients Served</div>
                  <div className="kpi-value">{summary.unique_recipients_served}</div>
                  <div className="kpi-unit">{summary.estimated_people_served} people</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Items Matched</div>
                  <div className="kpi-value amber">{summary.total_items_matched}</div>
                  <div className="kpi-unit">units / lbs / meals</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Efficiency Score</div>
                  <div className="kpi-value blue">{summary.efficiency_score}%</div>
                  <div className="kpi-unit">urgency-weighted</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Perishables Rescued</div>
                  <div className="kpi-value">{summary.waste_prevented_units}</div>
                  <div className="kpi-unit">units before expiry</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Avg Match Score</div>
                  <div className="kpi-value">{avgScore}%</div>
                  <div className="kpi-unit">composite score</div>
                </div>
              </div>

              {summary.unmet_demand_count > 0 && (
                <div className="alert alert-warning">
                  ⚠️ {summary.unmet_demand_count} demand request{summary.unmet_demand_count > 1 ? 's' : ''} could not be fully matched — insufficient supply in matching categories.
                </div>
              )}

              {summary.unallocated_supply_count > 0 && (
                <div className="alert alert-info">
                  ℹ️ {summary.unallocated_supply_count} donation{summary.unallocated_supply_count > 1 ? 's' : ''} have remaining supply. Check for donations expiring in under 3 days with no matching demand.
                </div>
              )}

              <div className="section-header">
                <div className="section-title">🎯 Allocation Results</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                  Sorted by composite score ↓ · Click to expand score breakdown
                </div>
              </div>

              {allocations.map((alloc, idx) => {
                const tier = scoreTier(alloc.score_total);
                const scoreDisplay = Math.round(alloc.score_total * 100);
                const expanded = expandedId === `${alloc.donation_id}-${alloc.demand_request_id}-${idx}`;
                const key = `${alloc.donation_id}-${alloc.demand_request_id}-${idx}`;

                return (
                  <div key={key} className={`match-card tier-${tier}`}>
                    <div
                      className="match-header"
                      onClick={() => setExpandedId(expanded ? null : key)}
                    >
                      <div className={`match-score tier-${tier}`}>{scoreDisplay}</div>
                      <div className="match-meta">
                        <div className="match-title">
                          {alloc.donation_id.slice(0,8)}… → {alloc.demand_request_id.slice(0,8)}…
                        </div>
                        <div className="match-sub">
                          {alloc.unit} ·{' '}
                          {alloc.estimated_distance_km >= 0 ? `${alloc.estimated_distance_km.toFixed(1)} km` : 'distance unknown'}
                        </div>
                      </div>
                      <div>
                        <div className="match-qty">{alloc.allocated_quantity}</div>
                        <div className="match-unit">{alloc.unit}</div>
                      </div>
                      <div className="match-caret">{expanded ? '▲' : '▼'}</div>
                    </div>

                    {expanded && (
                      <div className="match-body">
                        <div className="match-explanation">{alloc.explanation}</div>
                        <ScoreBreakdown
                          scoreUrgency={alloc.score_urgency}
                          scorePerishability={alloc.score_perishability}
                          scoreVulnerability={alloc.score_vulnerability}
                          scoreDemandGap={alloc.score_demand_gap}
                          scoreDistance={alloc.score_distance}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
