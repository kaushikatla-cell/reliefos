import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status') ?? 'available,partially_allocated';
  const limit       = Math.min(parseInt(searchParams.get('limit') ?? '100'), 500);
  const statuses    = statusParam.split(',').map(s => s.trim());

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('donations')
    .select('*, donors(name, donor_type), item_categories(name, icon, unit)')
    .in('status', statuses)
    .order('expires_at', { ascending: true })
    .limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ donations: data ?? [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const required = ['item_name', 'quantity', 'unit', 'perishability_days'] as const;
    for (const field of required) {
      if (body[field] == null || body[field] === '') {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    const qty = parseFloat(body.quantity);
    if (isNaN(qty) || qty <= 0) {
      return NextResponse.json({ error: 'quantity must be a positive number' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('donations')
      .insert({
        donor_id:            body.donor_id         ?? null,
        category_id:         body.category_id      ?? null,
        item_name:           String(body.item_name),
        quantity:            qty,
        unit:                String(body.unit),
        estimated_value_usd: parseFloat(body.estimated_value_usd ?? 0) || 0,
        perishability_days:  parseInt(body.perishability_days),
        received_at:         body.received_at      ?? new Date().toISOString(),
        pickup_address:      body.pickup_address   ?? null,
        pickup_lat:          body.pickup_lat       ? parseFloat(body.pickup_lat)  : null,
        pickup_lng:          body.pickup_lng       ? parseFloat(body.pickup_lng)  : null,
        notes:               body.notes            ?? null,
        status:              'available',
        quantity_allocated:  0,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ donation: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}
