import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const supabase = getSupabaseAdmin();
  const { searchParams } = new URL(request.url);
  const rangeDays = Math.min(parseInt(searchParams.get('range') ?? '30'), 365);

  const since = new Date();
  since.setDate(since.getDate() - rangeDays);
  const sinceISO = since.toISOString();

  try {
    const [donRes, distRes, allocRes, recipRes] = await Promise.all([
      supabase
        .from('donations')
        .select('id, quantity, estimated_value_usd, perishability_days, status, received_at')
        .gte('received_at', sinceISO),

      supabase
        .from('distribution_events')
        .select('*')
        .eq('status', 'completed')
        .gte('completed_at', sinceISO)
        .order('completed_at', { ascending: true }),

      supabase
        .from('allocations')
        .select('allocated_quantity, score_total, estimated_distance_km')
        .gte('created_at', sinceISO),

      supabase
        .from('recipients')
        .select('id, household_size, neighborhood, last_served_at')
        .not('last_served_at', 'is', null),
    ]);

    const donations  = donRes.data  ?? [];
    const events     = distRes.data ?? [];
    const allocations= allocRes.data?? [];
    const recipients = recipRes.data?? [];

    // Aggregates
    const totalDonationsReceived  = donations.length;
    const totalItemsReceived      = donations.reduce((s, d) => s + (d.quantity ?? 0), 0);
    const totalValueReceived      = donations.reduce((s, d) => s + (d.estimated_value_usd ?? 0), 0);
    const totalItemsDistributed   = events.reduce((s, e) => s + (e.total_items_distributed ?? 0), 0);
    const totalPeopleServed       = events.reduce((s, e) => s + (e.estimated_people_served ?? 0), 0);
    const totalWastePrevented     = events.reduce((s, e) => s + (e.waste_prevented_lbs ?? 0), 0);
    const avgEfficiency           = events.length
      ? events.reduce((s, e) => s + (e.efficiency_score ?? 0), 0) / events.length
      : 0;
    const wastedCount             = donations.filter(d => d.status === 'wasted' || d.status === 'expired').length;
    const wasteRate               = totalDonationsReceived > 0 ? (wastedCount / totalDonationsReceived) * 100 : 0;
    const avgMatchScore           = allocations.length
      ? allocations.reduce((s, a) => s + (a.score_total ?? 0), 0) / allocations.length
      : 0;

    const timeline = events.map(e => ({
      date:              e.completed_at?.split('T')[0] ?? '',
      items_distributed: e.total_items_distributed  ?? 0,
      people_served:     e.estimated_people_served  ?? 0,
      efficiency_score:  e.efficiency_score         ?? 0,
    }));

    const neighborhoodMap: Record<string, number> = {};
    for (const r of recipients) {
      const n = r.neighborhood ?? 'Unknown';
      neighborhoodMap[n] = (neighborhoodMap[n] ?? 0) + (r.household_size ?? 1);
    }
    const neighborhood_coverage = Object.entries(neighborhoodMap)
      .map(([name, people]) => ({ name, people }))
      .sort((a, b) => b.people - a.people);

    return NextResponse.json({
      summary: {
        total_donations_received:   totalDonationsReceived,
        total_items_received:       Math.round(totalItemsReceived),
        total_value_received_usd:   Math.round(totalValueReceived),
        total_items_distributed:    Math.round(totalItemsDistributed),
        total_people_served:        totalPeopleServed,
        total_distributions_run:    events.length,
        total_waste_prevented_units:Math.round(totalWastePrevented),
        average_efficiency_score:   Math.round(avgEfficiency * 10) / 10,
        average_match_score:        Math.round(avgMatchScore * 1000) / 1000,
        waste_rate_percent:         Math.round(wasteRate * 10) / 10,
        total_allocations:          allocations.length,
      },
      timeline,
      neighborhood_coverage,
      range_days: rangeDays,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
