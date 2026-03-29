import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { runMatchingEngine, type DonationInput, type DemandInput } from '@/lib/matching-engine';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseAdmin();

  try {
    const body = await request.json().catch(() => ({}));
    const eventName = body.event_name ?? `Distribution Run — ${new Date().toLocaleDateString()}`;

    // ── 1. Fetch available donations ────────────────────────
    const { data: donations, error: donErr } = await supabase
      .from('donations')
      .select('id, item_name, category_id, quantity_remaining, unit, perishability_days, expires_at, pickup_lat, pickup_lng, estimated_value_usd, quantity_allocated, quantity')
      .in('status', ['available', 'partially_allocated'])
      .gt('quantity_remaining', 0)
      .gt('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: true });

    if (donErr) throw donErr;
    if (!donations?.length) {
      return NextResponse.json({ error: 'No available donations to allocate.' }, { status: 400 });
    }

    // ── 2. Fetch open demand requests ───────────────────────
    const { data: demands, error: demErr } = await supabase
      .from('demand_requests')
      .select(`
        id, recipient_id, item_name, category_id,
        quantity_needed, quantity_fulfilled, quantity_remaining,
        unit, urgency, needed_by,
        recipients(id, name, location_lat, location_lng, household_size, vulnerability_score)
      `)
      .in('status', ['open', 'partially_fulfilled'])
      .gt('quantity_remaining', 0)
      .order('urgency', { ascending: false });

    if (demErr) throw demErr;
    if (!demands?.length) {
      return NextResponse.json({ error: 'No open demand requests.' }, { status: 400 });
    }

    // ── 3. Shape inputs ─────────────────────────────────────
    const donationInputs: DonationInput[] = donations.map((d: any) => ({
      id:                 d.id,
      item_name:          d.item_name,
      category_id:        d.category_id ?? '',
      quantity_remaining: d.quantity_remaining,
      unit:               d.unit,
      perishability_days: d.perishability_days,
      expires_at:         d.expires_at,
      pickup_lat:         d.pickup_lat,
      pickup_lng:         d.pickup_lng,
      estimated_value_usd: d.estimated_value_usd ?? 0,
    }));

    const demandInputs: DemandInput[] = demands.map((d: any) => ({
      id:                 d.id,
      recipient_id:       d.recipient_id,
      recipient_name:     d.recipients?.name ?? 'Unknown',
      item_name:          d.item_name,
      category_id:        d.category_id ?? '',
      quantity_needed:    d.quantity_needed,
      quantity_fulfilled: d.quantity_fulfilled,
      quantity_remaining: d.quantity_remaining,
      unit:               d.unit,
      urgency:            d.urgency,
      vulnerability_score: d.recipients?.vulnerability_score ?? 5,
      location_lat:       d.recipients?.location_lat ?? null,
      location_lng:       d.recipients?.location_lng ?? null,
      household_size:     d.recipients?.household_size ?? 1,
      needed_by:          d.needed_by,
    }));

    // ── 4. Run engine ────────────────────────────────────────
    const report = runMatchingEngine(donationInputs, demandInputs);

    if (!report.allocations.length) {
      return NextResponse.json({
        error: 'No compatible matches found. Ensure donations and demand requests share the same category and unit.',
      }, { status: 400 });
    }

    // ── 5. Persist distribution event ───────────────────────
    const { data: event, error: eventErr } = await supabase
      .from('distribution_events')
      .insert({
        name:                     eventName,
        status:                   'completed',
        run_at:                   new Date().toISOString(),
        completed_at:             new Date().toISOString(),
        total_allocations:        report.summary.total_allocations,
        total_items_distributed:  report.summary.total_items_matched,
        unique_recipients_served: report.summary.unique_recipients_served,
        estimated_people_served:  report.summary.estimated_people_served,
        waste_prevented_lbs:      report.summary.waste_prevented_units,
        efficiency_score:         report.summary.efficiency_score,
        algorithm_version:        report.algorithm_version,
      })
      .select()
      .single();

    if (eventErr) throw eventErr;

    // ── 6. Persist allocations ───────────────────────────────
    const allocationRows = report.allocations.map(a => ({
      distribution_event_id: event.id,
      donation_id:           a.donation_id,
      demand_request_id:     a.demand_request_id,
      allocated_quantity:    a.allocated_quantity,
      unit:                  a.unit,
      score_total:           a.score_total,
      score_urgency:         a.score_urgency,
      score_perishability:   a.score_perishability,
      score_distance:        a.score_distance,
      score_demand_gap:      a.score_demand_gap,
      score_vulnerability:   a.score_vulnerability,
      estimated_distance_km: a.estimated_distance_km,
    }));

    const { error: allocErr } = await supabase.from('allocations').insert(allocationRows);
    if (allocErr) throw allocErr;

    // ── 7. Update donation quantities (parallel) ─────────────
    const donationAllocMap: Record<string, number> = {};
    for (const a of report.allocations) {
      donationAllocMap[a.donation_id] = (donationAllocMap[a.donation_id] ?? 0) + a.allocated_quantity;
    }

    await Promise.all(
      Object.entries(donationAllocMap).map(async ([donationId, newlyAllocated]) => {
        const don = donations.find((d: any) => d.id === donationId);
        if (!don) return;
        const newTotalAllocated = (don.quantity_allocated ?? 0) + newlyAllocated;
        const newStatus = don.quantity - newTotalAllocated <= 0.001
          ? 'fully_allocated'
          : 'partially_allocated';
        await supabase
          .from('donations')
          .update({ quantity_allocated: newTotalAllocated, status: newStatus })
          .eq('id', donationId);
      })
    );

    // ── 8. Update demand quantities (parallel) ───────────────
    const demandFulfilledMap: Record<string, number> = {};
    for (const a of report.allocations) {
      demandFulfilledMap[a.demand_request_id] = (demandFulfilledMap[a.demand_request_id] ?? 0) + a.allocated_quantity;
    }

    await Promise.all(
      Object.entries(demandFulfilledMap).map(async ([demandId, newlyFulfilled]) => {
        const dem = demands.find((d: any) => d.id === demandId);
        if (!dem) return;
        const newFulfilled = dem.quantity_fulfilled + newlyFulfilled;
        const newStatus    = dem.quantity_needed - newFulfilled <= 0.001 ? 'fulfilled' : 'partially_fulfilled';
        await supabase
          .from('demand_requests')
          .update({
            quantity_fulfilled: newFulfilled,
            status:             newStatus,
            ...(newStatus === 'fulfilled' ? { fulfilled_at: new Date().toISOString() } : {}),
          })
          .eq('id', demandId);
      })
    );

    return NextResponse.json({
      event_id: event.id,
      report,
      message:  `Created ${report.allocations.length} allocations serving ${report.summary.unique_recipients_served} recipients (${report.summary.estimated_people_served} people).`,
    });

  } catch (err: any) {
    console.error('[allocations/run]', err);
    return NextResponse.json({ error: err.message ?? 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const supabase = getSupabaseAdmin();
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get('event_id');
  const limit   = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200);

  let query = supabase
    .from('allocations')
    .select(`
      *,
      donations(item_name, unit, expires_at, perishability_days),
      demand_requests(
        item_name, urgency, urgency_reason,
        recipients(name, address, household_size, neighborhood)
      ),
      distribution_events(name, run_at, efficiency_score)
    `)
    .order('score_total', { ascending: false })
    .limit(limit);

  if (eventId) query = query.eq('distribution_event_id', eventId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ allocations: data ?? [] });
}
