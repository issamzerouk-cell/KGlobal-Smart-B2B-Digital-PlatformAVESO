-- KAVESO subscription request review by the designated application owner.
-- Requests are not payments; approval must not be treated as payment confirmation.
-- Apply after 20261219_company_review_admin.sql and monetization migrations.

create or replace function public.protect_subscription_request_review()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if not public.is_kaveso_app_owner() then
      raise exception 'Only the KAVESO application owner may review subscription requests';
    end if;
    if new.user_id is distinct from old.user_id
      or new.company_id is distinct from old.company_id
      or new.plan_id is distinct from old.plan_id
      or new.requested_payment_method is distinct from old.requested_payment_method
      or new.user_note is distinct from old.user_note
      or new.created_at is distinct from old.created_at then
      raise exception 'Only the subscription request status may be changed during review';
    end if;
    if new.status not in ('under_review','approved','rejected','cancelled') then
      raise exception 'Invalid subscription request review status';
    end if;
    new.updated_at = now();
  end if;
  return new;
end;
$$;

revoke all on function public.protect_subscription_request_review() from public;

drop trigger if exists protect_subscription_request_review_trigger on public.subscription_requests;
create trigger protect_subscription_request_review_trigger
before update on public.subscription_requests
for each row execute function public.protect_subscription_request_review();

drop policy if exists "KAVESO owner views all subscription requests" on public.subscription_requests;
create policy "KAVESO owner views all subscription requests"
  on public.subscription_requests for select to authenticated
  using (public.is_kaveso_app_owner());

drop policy if exists "KAVESO owner reviews subscription requests" on public.subscription_requests;
create policy "KAVESO owner reviews subscription requests"
  on public.subscription_requests for update to authenticated
  using (public.is_kaveso_app_owner())
  with check (public.is_kaveso_app_owner());

grant select, update (status) on public.subscription_requests to authenticated;

create or replace function public.kaveso_notify_subscription_request_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status then
    insert into public.kaveso_notifications
      (recipient_user_id, type, title, message, related_table, related_id)
    values
      (new.user_id, 'subscription_request_status', 'Subscription request updated',
       'Your KAVESO plan request status is now ' || replace(new.status, '_', ' ') || '.',
       'subscription_requests', new.id::text);
  end if;
  return new;
end;
$$;

revoke all on function public.kaveso_notify_subscription_request_status() from public;

drop trigger if exists kaveso_subscription_request_status_notify on public.subscription_requests;
create trigger kaveso_subscription_request_status_notify
after update of status on public.subscription_requests
for each row execute function public.kaveso_notify_subscription_request_status();
