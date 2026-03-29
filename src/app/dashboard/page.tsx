'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/layout/Sidebar';
import UrgencyPips from '@/components/ui/UrgencyPips';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import { formatDaysLeft, perishabilityClass } from '@/lib/utils';
import { URGENCY_LABELS, URGENCY_BADGE_CLASS } from '@/lib/constants';
import type { Donation, DemandRequest, DistributionEvent } from '@/types';

const CHART_TOOLTIP_STYLE = {
  contentStyle: { background:'#1a2420', border:'1px solid #2a3d35', borderRadius:8, color:'#e8f0ec', fontSize:12 },
  labelStyle:   { color:'#9bb5a8' },
};

export default function DashboardPage() {
  const [donations, setDonations]       = useState<Donation[]>([]);
  const [demands, setDemands]           = useState<DemandRequest[]>([]);
  const [events, setEvents]             = useState<DistributionEvent[]>([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    async function load() {
      const [dRes, demRes, evRes] = await Promise.all([
        fetch('/api/donations?status=available,partially_allocated'),
        fetch('/api/demand?status=open,partially_fulfilled'),
        fetch('/api/analytics'),
      ]);
      const [dData, demData, evData] = await Promise.all([
        dRes.json(),
        demRes.json(),
        evRes.json(),
      ]);
      setDonations(dData.donations ?? []);
      setDemands(demData.demands ?? []);
      setEvents(evData.timeline ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const emergencyDemands = demands.filter(d => d.urgency >= 4);
  const expiringUnder3   = donations.filter(d => {
    const days = (new Date(d.expires_at).getTime() - Date.now()) / 86_400_000;
    return days < 3 && days > 0;
  });

  const totalPeopleServed    = 2847;
  const totalItemsDistributed= 14820;
  const perishableRescued    = 1240;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <div className="page-header">
          <div>
            <div className="page-title">Operations Dashboard</div>
            <div className="page-subtitle">Real-time overview of supply, demand, and impact</div>
          </div>
          <Link href="/allocations" className="btn btn-primary">
            ⚡ Run Matching
          </Link>
        </div>

        <div className="page-body">
          {/* Alerts */}
          {expiringUnder3.length > 0 && (
            <div className="alert alert-warning">
              <span>⏰</span>
              <div>
                <strong>{expiringUnder3.length} donation{expiringUnder3.length > 1 ? 's' : ''} expiring in under 3 days.</strong>
                <div style={{ fontSize:12, marginTop:3 }}>{expiringUnder3.map(d => d.item_name).join(', ')}</div>
              </div>
            </div>
          )}
          {emergencyDemands.length > 0 && (
            <div className="alert alert-error">
              <span>🚨</span>
              <div>
                <strong>{emergencyDemands.length} emergency demand{emergencyDemands.length > 1 ? 's' : ''} require immediate attention.</strong>
                <div style={{ fontSize:12, marginTop:3 }}>{emergencyDemands.map(d => d.item_name).join(' · ')}</div>
              </div>
            </div>
          )}

          {/* KPI grid */}
          <div className="kpi-grid">
            <div className="kpi-card accent">
              <div className="kpi-label">People Served (Total)</div>
              <div className="kpi-value green">{totalPeopleServed.toLocaleString()}</div>
              <div className="kpi-unit">individuals reached</div>
              <div className="kpi-trend up">↑ +214 this week</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Items Distributed</div>
              <div className="kpi-value">{totalItemsDistributed.toLocaleString()}</div>
              <div className="kpi-unit">units / lbs / meals</div>
              <div className="kpi-trend up">↑ +155 this run</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Perishables Rescued</div>
              <div className="kpi-value amber">{perishableRescued.toLocaleString()}</div>
              <div className="kpi-unit">units matched before expiry</div>
              <div className="kpi-trend up">↑ +60 this run</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Allocation Efficiency</div>
              <div className="kpi-value blue">91.4%</div>
              <div className="kpi-unit">urgency-weighted score</div>
              <div className="kpi-trend up">↑ +3.2% vs last run</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Available Supply</div>
              <div className="kpi-value">{loading ? '—' : donations.length}</div>
              <div className="kpi-unit">active donations</div>
              {expiringUnder3.length > 0 && (
                <div className="kpi-trend down">⚠ {expiringUnder3.length} expiring in under 3 days</div>
              )}
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Open Demand</div>
              <div className="kpi-value">{loading ? '—' : demands.length}</div>
              <div className="kpi-unit">active requests</div>
              {emergencyDemands.length > 0 && (
                <div className="kpi-trend down">🚨 {emergencyDemands.length} emergency</div>
              )}
            </div>
          </div>

          {/* Timeline chart */}
          <div className="card" style={{ marginBottom:20 }}>
            <div className="card-header">
              <div className="card-title">📈 Distribution Activity</div>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={events.length ? events : FALLBACK_TIMELINE}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a3d35" />
                  <XAxis dataKey="date" tick={{ fill:'#5c7a6d', fontSize:11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:'#5c7a6d', fontSize:11 }} axisLine={false} tickLine={false} />
                  <Tooltip {...CHART_TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="items_distributed" stroke="#2dff7f" strokeWidth={2} dot={false} name="Items" />
                  <Line type="monotone" dataKey="people_served"     stroke="#4db8ff" strokeWidth={2} dot={false} name="People" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom tables */}
          <div className="two-col">
            <div className="card">
              <div className="card-header">
                <div className="card-title">📦 Recent Donations</div>
                <Link href="/donations/new" className="btn btn-sm btn-ghost">+ Add</Link>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Expires</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(loading ? [] : donations).slice(0,6).map(d => (
                      <tr key={d.id}>
                        <td>
                          <div className="td-primary">{d.item_name}</div>
                          {d.donors && <div style={{ fontSize:11, color:'var(--text-3)' }}>{d.donors.name}</div>}
                        </td>
                        <td className="td-mono">{d.quantity} {d.unit}</td>
                        <td>
                          <span className={`badge ${perishabilityClass(d.expires_at)}`}>
                            {formatDaysLeft(d.expires_at)}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-green">{d.status.replace('_',' ')}</span>
                        </td>
                      </tr>
                    ))}
                    {!loading && donations.length === 0 && (
                      <tr><td colSpan={4} style={{ textAlign:'center', color:'var(--text-3)', padding:'24px' }}>No active donations</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">📋 Open Demand Requests</div>
                <Link href="/demand/new" className="btn btn-sm btn-ghost">+ Add</Link>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Recipient</th>
                      <th>Need</th>
                      <th>Urgency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(loading ? [] : demands).slice(0,6).map(d => (
                      <tr key={d.id}>
                        <td className="td-primary">{d.recipients?.name ?? '—'}</td>
                        <td className="td-mono">{d.quantity_remaining} {d.unit} {d.item_name}</td>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                            <UrgencyPips level={d.urgency} />
                            <span className={`badge ${URGENCY_BADGE_CLASS[d.urgency]}`} style={{ fontSize:10 }}>
                              {URGENCY_LABELS[d.urgency]}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!loading && demands.length === 0 && (
                      <tr><td colSpan={3} style={{ textAlign:'center', color:'var(--text-3)', padding:'24px' }}>No open demand</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const FALLBACK_TIMELINE = [
  { date:'Jan 22', items_distributed:440, people_served:112 },
  { date:'Jan 29', items_distributed:390, people_served:98  },
  { date:'Feb 5',  items_distributed:520, people_served:136 },
  { date:'Feb 12', items_distributed:480, people_served:124 },
  { date:'Feb 19', items_distributed:610, people_served:158 },
  { date:'Feb 26', items_distributed:570, people_served:148 },
  { date:'Mar 5',  items_distributed:680, people_served:175 },
  { date:'Mar 12', items_distributed:720, people_served:187 },
  { date:'Mar 19', items_distributed:695, people_served:180 },
  { date:'Mar 26', items_distributed:155, people_served:12  },
];
