const terminal = new Set([
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered",
]);

export async function deliverNext(tx, messaging) {
  const [job] =
    await tx`select d.id,d.attempts,d.push_token_id,n.id as notification_id,t.token,t.invalidated_at,
       (not(n.category=any(coalesce(p.muted,'{}'))) and (n.category<>'promotions' or coalesce(p.promotions,false))) as allowed
       from public.notification_deliveries d join public.notifications n on n.id=d.notification_id
       join public.user_push_tokens t on t.id=d.push_token_id and t.user_id=n.user_id
       left join public.notification_preferences p on p.user_id=n.user_id
       where d.status='queued' and d.next_attempt_at<=now()
       order by d.next_attempt_at,d.id limit 1 for update of d,t skip locked`;
  if (!job) return false;
  if (!job.allowed || job.invalidated_at) {
    await tx`update public.notification_deliveries set status='skipped' where id=${job.id}`;
    return true;
  }
  let messageId;
  try {
    messageId = await messaging.send({
      token: job.token,
      data: { notificationId: String(job.notification_id) },
      webpush: { headers: { TTL: "3600", Urgency: "normal" } },
    });
  } catch (error) {
    const code =
      typeof error.code === "string" && /^messaging\/[a-z-]+$/.test(error.code)
        ? error.code
        : "provider-error";
    if (terminal.has(code))
      await tx`update public.user_push_tokens set invalidated_at=now() where id=${job.push_token_id}`;
    const exhausted = terminal.has(code) || job.attempts >= 7;
    await tx`update public.notification_deliveries set attempts=attempts+1,last_attempt_at=now(),error_code=${code},status=${exhausted ? "failed" : "queued"},
        next_attempt_at=now()+make_interval(secs=>${Math.min(3600, 60 * 2 ** job.attempts) + Math.floor(Math.random() * 30)}) where id=${job.id}`;
    return true;
  }
  await tx`update public.notification_deliveries set status='accepted',attempts=attempts+1,last_attempt_at=now(),delivered_to_provider_at=now(),provider_message_id=${messageId},error_code=null where id=${job.id}`;
  return true;
}
