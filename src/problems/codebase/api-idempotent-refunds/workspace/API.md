# Payments API reference

API version `2026-02-01`

The Payments API moves money on your account. This reference covers the two
endpoints a refund job needs: reading a charge and refunding it. It is a REST
API: resources have predictable URLs, request and response bodies are JSON,
and errors use standard HTTP status codes.

```
Base URL: https://api.payments.test
```

In the sandbox there is no base URL. Pass the path, for example
`/v1/refunds`, to `transport.request`. See [Sandbox](#sandbox) at the end.

## Authentication

Authenticate with your secret API key in the `Authorization` header:

```
Authorization: Bearer sk_test_sbx_9f3b2c71
```

API keys do not expire. A missing or wrong key is answered with `401`.

## Charges

### The charge object

```json
{
  "id": "ch_1002",
  "object": "charge",
  "amount": 12000,
  "amount_refunded": 4000,
  "currency": "usd",
  "refunded": false
}
```

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique identifier for the charge. |
| `object` | string | Always `"charge"`. |
| `amount` | integer | Amount charged, in the smallest currency unit (cents for usd). |
| `amount_refunded` | integer | Amount refunded so far, in cents. |
| `currency` | string | Three letter ISO currency code, lowercase. |
| `refunded` | boolean | `true` once the whole amount has been refunded. |

### Retrieve a charge

```
GET /v1/charges/{id}
```

Returns the charge object. `404 resource_missing` if there is no charge with
that id.

## Refunds

### The refund object

```json
{
  "id": "re_0004",
  "object": "refund",
  "charge": "ch_1004",
  "amount": 8000,
  "currency": "usd",
  "reason": "requested_by_customer",
  "status": "succeeded",
  "created": 42
}
```

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique identifier for the refund. |
| `object` | string | Always `"refund"`. |
| `charge` | string | The charge that was refunded. |
| `amount` | integer | Amount refunded, in cents. |
| `currency` | string | Same as the charge. |
| `reason` | string | `duplicate`, `fraudulent` or `requested_by_customer`. |
| `status` | string | Always `succeeded` in this version. |
| `created` | integer | When the refund was made. |

### Create a refund

```
POST /v1/refunds
```

Refunds part or all of a charge. A charge can be refunded several times, as
long as the total refunded never goes above the amount charged.

Body parameters:

| Parameter | Type | Description |
|---|---|---|
| `charge` | string | Required. The id of the charge to refund. |
| `amount` | integer | Required. How much to refund, in cents. A positive integer. |
| `reason` | string | Optional. `duplicate`, `fraudulent` or `requested_by_customer` (the default). |

Headers:

| Header | Description |
|---|---|
| `Idempotency-Key` | Optional but strongly recommended. See [Idempotent requests](#idempotent-requests). |

Example request:

```
POST /v1/refunds
Authorization: Bearer sk_test_sbx_9f3b2c71
Idempotency-Key: 5d1c8e0a-refund-4471
Content-Type: application/json

{"charge": "ch_1004", "amount": 8000, "reason": "requested_by_customer"}
```

Example response:

```
HTTP/1.1 200 OK
Request-Id: req_000014

{"id": "re_0004", "object": "refund", "charge": "ch_1004", "amount": 8000, "currency": "usd", "reason": "requested_by_customer", "status": "succeeded", "created": 42}
```

Errors:

| Status | `code` | When |
|---|---|---|
| 400 | `parameter_missing` | `charge` or `amount` is missing. |
| 400 | `parameter_invalid` | `amount` is not a positive integer, `reason` is not one of the three, or the `Idempotency-Key` is empty or over 255 characters. |
| 400 | `parameter_unknown` | The body has a field not listed above. |
| 400 | `amount_too_large` | `amount` is more than what is left to refund on the charge. |
| 404 | `resource_missing` | There is no such charge. |
| 409 | `idempotency_conflict` | The `Idempotency-Key` was already used with different parameters. |

## Idempotent requests

Networks fail. A request can time out, or come back as a `502`, after the API
has already made the refund. From the client's side that looks exactly like a
request that never arrived, and sending it again blindly refunds the customer
twice.

An idempotency key makes it safe to send a request again. Send a unique key
in the `Idempotency-Key` header. The first request with a given key is
processed and its result is saved. Every later request with the same key
gets the saved result back instead of being processed again, so whatever
happened to the first answer, the refund is made at most once.

```
HTTP/1.1 200 OK
Idempotent-Replayed: true
Request-Id: req_000015

{"id": "re_0004", "object": "refund", "charge": "ch_1004", "amount": 8000, ...}
```

- A replayed response carries the header `Idempotent-Replayed: true`.
- Only a request that made a refund is saved. A request that failed
  validation (a `4xx`), or that failed before it was processed (a `429` or a
  `5xx`), did nothing, and the same key can be sent again.
- A key is tied to the parameters it was first used with. The same key with
  a different body is answered with `409 idempotency_conflict`, and nothing
  is refunded. That usually means a bug, or that the same request was
  changed after it was sent: someone should look at it.
- Keys are up to 255 characters. We suggest a V4 UUID, or a value derived
  from your own id for the operation, so that a retry from a different
  process sends the same key.
- Keys are kept for at least 24 hours.

```
HTTP/1.1 409 Conflict
Request-Id: req_000031

{"error": {"type": "idempotency_error", "code": "idempotency_conflict", "message": "Keys for idempotent requests can only be used with the same parameters they were first used with."}}
```

## Errors

The API uses conventional HTTP status codes. A `2xx` is a success. A `4xx`
means something is wrong with the request, and sending it again unchanged
will fail the same way. A `5xx` means something went wrong on our side.

Error responses have a JSON body like this one:

```json
{
  "error": {
    "type": "invalid_request_error",
    "code": "amount_too_large",
    "message": "Refund amount (3000) is greater than the unrefunded amount on the charge (2500).",
    "param": "amount"
  }
}
```

| Status | `type` | Meaning | Safe to send again? |
|---|---|---|---|
| 400 | `invalid_request_error` | The request is wrong. See the codes under each endpoint. | No |
| 401 | `authentication_error` | Missing or invalid API key (`missing_api_key`, `invalid_api_key`). | No |
| 404 | `invalid_request_error` | No such object (`resource_missing`) or URL (`route_not_found`). | No |
| 405 | `invalid_request_error` | Wrong HTTP method for this URL. | No |
| 409 | `idempotency_error` | The idempotency key was used with other parameters. | No |
| 429 | `rate_limit_error` | Too many requests. | Yes, after `Retry-After` |
| 500 | `api_error` | Something went wrong on our end. | Yes, with the same idempotency key |
| 502 | none | Bad gateway, from our load balancer. The body is HTML, not JSON. | Yes, with the same idempotency key |
| 503 | `api_error` | The API is overloaded or briefly down. | Yes, with the same idempotency key |
| timeout | none | No response. The request may or may not have been processed. | Yes, with the same idempotency key |

Every response carries a `Request-Id` header. Include it when you contact
support about a request.

## Rate limits

Each API key may send a limited number of requests per second. Over the
limit, the API answers `429 Too Many Requests` with a `Retry-After` header:
the whole number of seconds to wait before sending anything else.

```
HTTP/1.1 429 Too Many Requests
Retry-After: 3

{"error": {"type": "rate_limit_error", "code": "rate_limited", "message": "Too many requests. Retry after 3 seconds."}}
```

A request sent before `Retry-After` has passed is answered with another
`429`, whatever endpoint it is for. For `5xx` responses and timeouts we
recommend exponential backoff with a cap, and giving up after a few attempts.

## Sandbox

`vendor.Sandbox` runs this API inside your process. It behaves as documented
above, with these differences:

- There is no network. Requests go through `transport.request(method, path,
  headers=None, params=None, json=None)`, which returns a `Response` with
  `status`, `headers` (a dict of strings) and `json` (the parsed body, or
  `None`), or raises `TransportTimeout` after `transport.timeout` seconds
  (10) without an answer.
- Time is the sandbox clock. It starts at 0 and only moves when someone calls
  `transport.sleep(seconds)`, or while a request times out. `created` and
  `Retry-After` are measured on it.
- Refund ids are numbered in the order refunds are made: `re_0001`,
  `re_0002`, and so on.
- `Sandbox(chaos=0.3)` makes about 30% of refund requests fail: some before
  anything happens (`429`, `500`, `503`, a timeout) and some after the refund
  is made (a `502` or a timeout). Which requests fail depends only on the
  `seed` and the request body, so a seed always fails the same ones.
  `GET /v1/charges/{id}` never fails on purpose.
- Rate limit `429`s come from chaos instead of from counting your requests,
  but sending again before `Retry-After` is up still gets another `429`.
