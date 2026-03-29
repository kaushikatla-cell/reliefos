import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'ANTHROPIC_API_KEY is not configured. Add it to .env.local.' },
      { status: 503 }
    );
  }

  try {
    const { summary, allocations, orgName = 'the organization' } = await request.json();
    if (!summary) return NextResponse.json({ error: 'summary is required' }, { status: 400 });

    const Anthropic = (await import('@anthropic-ai/sdk')).default;
    const client = new Anthropic({ apiKey });

    const allocationDetails = (allocations ?? []).slice(0, 10).map((a: any) =>
      `• ${a.donation_id} → ${a.demand_request_id}: ${a.allocated_quantity} ${a.unit}, score ${Math.round(a.score_total * 100)}%`
    ).join('\n') || 'No allocation detail available.';

    const prompt = `You are the impact storytelling engine for ReliefOS, a nonprofit distribution intelligence platform.

Write a concise, warm, donor-ready impact narrative (3–4 sentences, under 120 words) based on the following distribution run data. Make the numbers feel human and real. No bullet points. Pure prose.

Organization: ${orgName}

Distribution summary:
- Allocations made: ${summary.total_allocations}
- Items matched: ${summary.total_items_matched}
- Recipients served: ${summary.unique_recipients_served}
- People served: ${summary.estimated_people_served}
- Efficiency score: ${summary.efficiency_score}%
- Perishable units rescued: ${summary.waste_prevented_units}
- Unmet demand requests: ${summary.unmet_demand_count}

Top allocations:
${allocationDetails}

Write the impact narrative now.`;

    const res = await client.messages.create({
      model:      'claude-opus-4-6',
      max_tokens: 300,
      messages:   [{ role: 'user', content: prompt }],
    });

    const narrative = res.content[0].type === 'text' ? res.content[0].text : '';

    const captionRes = await client.messages.create({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 80,
      messages:   [{
        role: 'user',
        content: `Based on this: "${narrative}"\n\nWrite one punchy social media caption (max 220 chars). Start with an emoji. No hashtags.`,
      }],
    });
    const caption = captionRes.content[0].type === 'text' ? captionRes.content[0].text : '';

    return NextResponse.json({ narrative, caption, generated_at: new Date().toISOString() });
  } catch (err: any) {
    console.error('[impact-narrative]', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}
