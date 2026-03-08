import { createClient } from '@supabase/supabase-js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const email = url.searchParams.get('invitee_email');
  const eventEndTime = url.searchParams.get('event_end_time'); // Calendly passes this
  const siteUrl = env.SITE_URL || 'https://franchise.magikid.com';

  if (email) {
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
    const { data: leads } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email)
      .order('created_at', { ascending: false })
      .limit(1);
    if (leads && leads.length > 0) {
      const update = { status: 'meeting_scheduled' };
      if (eventEndTime) update.meeting_at = new Date(eventEndTime).toISOString();
      await supabase.from('leads').update(update).eq('id', leads[0].id);
    }
  }

  return new Response(null, {
    status: 302,
    headers: { Location: `${siteUrl}/?meeting=booked` },
  });
}
