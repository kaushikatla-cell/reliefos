'use client';

import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import type { AnalyticsSummary, TimelinePoint, NeighborhoodPoint } from '@/types';

const TOOLTIP = {
  contentStyle: { background:'#1a2420', border:'1px solid #2a3d35', borderRadius:8, color:'#e8f0ec', fontSize:12 },
  labelStyle:   { color:'#9bb5a8' },
};

const PIE_COLORS = ['#2dff7f','#4db8ff','#ffb340','#a78bfa','#ff5757','#5cf0b0'];

export default function AnalyticsPage() {
  const [summary, setSummary]       = useState<AnalyticsSummary | null>(null);
  const [timeline, setTimeline]     = useState<TimelinePoint[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<NeighborhoodPoint[]>([]);
  const [range, setRange]           = useState(30);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then(r => r.json())
      .then(d => {
        setSummary(d.summary ?? null);
        setTimeline(d.timeline ?? []);
        setNeighborhoods(d.neighborhood_coverage ?? []);
      })
      .finally(() => setLoading(false));
  }, [range]);

  const maxPeople = Math.max(...neighborhoods.map(n => n.people), 1);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <div className="page-header">
          <div>
            <div className="page-title">Impact Analytics</div>
            <div className="page-subtitle">Metrics, trends, and community reach</div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {[7, 30, 90].map(d => (
              <button
                key={d}
                className={`btn btn-sm ${range === d ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setRange(d)}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="page-body">
          {/* KPI grid */}
          <div className="kpi-grid">
            <div className="kpi-card accent">
              <div className="kpi-label">Impact Value</div>
              <div className="kpi-value green">
                ${loading ? '—' : ((summary?.total_value_received_usd ?? 0) / 1000).toFixed(1)}K
              </div>
              <div className="kpi-unit">estimated value distributed</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">People Served</div>
              <div className="kpi-value">{loading ? '—' : (summary?.total_people_served ?? 0).toLocaleString()}</div>
              <div className="kpi-unit">individuals this period</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Perishables Rescued</div>
              <div className="kpi-value amber">{loading ? '—' : summary?.total_waste_prevented_units ?? 0}</div>
              <div className="kpi-unit">units matched before expiry</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Avg Efficiency</div>
              <div className="kpi-value blue">{loading ? '—' : (summary?.average_efficiency_score ?? 0).toFixed(1)}%</div>
              <div className="kpi-unit">over {summary?.total_distributions_run ?? 0} runs</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Waste Rate</div>
              <div className="kpi-value">{loading ? '—' : (summary?.waste_rate_percent ?? 0).toFixed(1)}%</div>
              <div className="kpi-unit">donations expired unused</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Total Allocations</div>
              <div className="kpi-value">{loading ? '—' : summary?.total_allocations ?? 0}</div>
              <div className="kpi-unit">matched pairs created</div>
            </div>
          </div>

          {/* Charts row */}
          <div className="two-col" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">📊 Items Distributed Over Time</div>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={timeline.length ? timeline : FALLBACK_TIMELINE}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3d35" />
                    <XAxis dataKey="date" tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP} />
                    <Bar dataKey="items_distributed" fill="#2dff7f" radius={[4,4,0,0]} name="Items" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">📈 People Served Trend</div>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={timeline.length ? timeline : FALLBACK_TIMELINE}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3d35" />
                    <XAxis dataKey="date" tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP} />
                    <Line type="monotone" dataKey="people_served" stroke="#4db8ff" strokeWidth={2} dot={false} name="People" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Efficiency + Neighborhood */}
          <div className="two-col" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">⚡ Efficiency Score Trend</div>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={timeline.length ? timeline : FALLBACK_TIMELINE}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2a3d35" />
                    <XAxis dataKey="date" tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0,100]} tick={{ fill:'#5c7a6d', fontSize:10 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TOOLTIP} formatter={(v: number) => `${v.toFixed(1)}%`} />
                    <Line type="monotone" dataKey="efficiency_score" stroke="#ffb340" strokeWidth={2} dot={false} name="Efficiency" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">🥧 Category Mix</div>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={CAT_PIE}
                      cx="50%"
                      cy="50%"
                      outerRadius={75}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {CAT_PIE.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip {...TOOLTIP} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Neighborhood coverage */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">🏘️ Neighborhood Coverage</div>
              <div style={{ fontSize:12, color:'var(--text-3)', fontFamily:'var(--font-mono)' }}>
                % of estimated demand met this period
              </div>
            </div>
            <div className="card-body">
              {(neighborhoods.length ? neighborhoods : FALLBACK_HOODS).map(n => {
                const pct = Math.min(100, Math.round((n.people / maxPeople) * 100));
                const cls = pct >= 80 ? 'green' : pct >= 50 ? 'amber' : 'red';
                return (
                  <div key={n.name} style={{ marginBottom: 14 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                      <div style={{ fontSize:13, fontWeight:500, color:'var(--text)' }}>{n.name}</div>
                      <div style={{ fontSize:12, color:'var(--text-3)', fontFamily:'var(--font-mono)' }}>
                        {n.people} people
                      </div>
                    </div>
                    <div className="progress">
                      <div className={`progress-fill ${cls}`} style={{ width:`${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const FALLBACK_TIMELINE = [
  { date:'Jan 29', items_distributed:390, people_served:98,  efficiency_score:84 },
  { date:'Feb 5',  items_distributed:520, people_served:136, efficiency_score:87 },
  { date:'Feb 12', items_distributed:480, people_served:124, efficiency_score:85 },
  { date:'Feb 19', items_distributed:610, people_served:158, efficiency_score:90 },
  { date:'Feb 26', items_distributed:570, people_served:148, efficiency_score:88 },
  { date:'Mar 5',  items_distributed:680, people_served:175, efficiency_score:92 },
  { date:'Mar 12', items_distributed:720, people_served:187, efficiency_score:91 },
  { date:'Mar 19', items_distributed:695, people_served:180, efficiency_score:89 },
  { date:'Mar 26', items_distributed:155, people_served:12,  efficiency_score:100 },
];

const FALLBACK_HOODS: NeighborhoodPoint[] = [
  { name:'Tenderloin',        people:312 },
  { name:'Mission District',  people:248 },
  { name:'Chinatown',         people:187 },
  { name:'Visitacion Valley', people:156 },
  { name:'SoMa',              people:134 },
  { name:'Bayview',           people:98  },
];

const CAT_PIE = [
  { name:'Produce', value:42 },
  { name:'Canned',  value:28 },
  { name:'Dry',     value:19 },
  { name:'Bread',   value:15 },
  { name:'Dairy',   value:10 },
  { name:'Other',   value:8  },
];
