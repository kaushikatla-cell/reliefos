import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status') ?? 'open,partially_fulfilled';
  const statuses    = statusParam.split(',').map(s => s.trim());

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('demand_requests')
    .select(`
      *,
      recipients(id, name, address, neighborhood, household_size, vulnerability_score, location_lat, location_lng),
      item_categories(name, icon)
    `)
    .in('status', statuses)
    .order('urgency', { ascending: false })
    .order('requested_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ demands: data ?? [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const required = ['recipient_id', 'item_name', 'quantity_needed', 'unit', 'urgency'] as const;
    for (const field of required) {
      if (body[field] == null || body[field] === '') {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    const urgency = parseInt(body.urgency);
    if (urgency < 1 || urgency > 5) {
      return NextResponse.json({ error: 'urgency must be 1–5' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Verify recipient exists
    const { data: recip } = await supabase
      .from('recipients')
      .select('id')
      .eq('id', body.recipient_id)
      .single();

    if (!recip) {
      return NextResponse.json({ error: 'Recipient not found' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('demand_requests')
      .insert({
        recipient_id:    String(body.recipient_id),
        category_id:     body.category_id     ?? null,
        item_name:       String(body.item_name),
        quantity_needed: parseFloat(body.quantity_needed),
        unit:            String(body.unit),
        urgency,
        urgency_reason:  body.urgency_reason  ?? null,
        needed_by:       body.needed_by       ?? null,
        notes:           body.notes           ?? null,
        status:          'open',
        quantity_fulfilled: 0,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ demand: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}
