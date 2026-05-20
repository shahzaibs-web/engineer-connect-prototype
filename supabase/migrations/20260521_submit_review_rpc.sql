create or replace function public.submit_review(
  p_job_id uuid,
  p_engineer_id uuid,
  p_rating integer,
  p_tags text[] default '{}'::text[],
  p_comment text default null
)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  new_review public.reviews;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if p_job_id is null or p_engineer_id is null then
    raise exception 'Missing job or engineer';
  end if;

  if not exists (
    select 1
    from public.jobs
    where id = p_job_id
      and customer_id = auth.uid()
      and engineer_id = p_engineer_id
      and status in ('completed', 'done', 'closed')
  ) then
    raise exception 'Review not allowed for this job';
  end if;

  insert into public.reviews (
    job_id,
    engineer_id,
    customer_id,
    rating,
    tags,
    comment
  )
  values (
    p_job_id,
    p_engineer_id,
    auth.uid(),
    p_rating,
    coalesce(p_tags, '{}'::text[]),
    nullif(btrim(p_comment), '')
  )
  returning * into new_review;

  return new_review;
end;
$$;

grant execute on function public.submit_review(uuid, uuid, integer, text[], text) to authenticated;