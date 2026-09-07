-- private.holds_seat is called from inside the room policies, and a policy is
-- evaluated as the querying role. Being security definer decides what the
-- function may read once it is running; it does not grant the right to call
-- it. Without this, every select against rooms failed with
-- "permission denied for function holds_seat".
--
-- Granting execute does not put the function on the API. PostgREST only
-- exposes the schemas it is configured with, and private is not one of them,
-- so /rest/v1/rpc/holds_seat stays a 404.

grant usage on schema private to authenticated;
grant execute on function private.holds_seat(uuid) to authenticated;
