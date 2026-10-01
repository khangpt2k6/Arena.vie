# Orders API reference

API version `2026-01-15`

The Orders API gives read access to the orders on your account. It is a REST
API: resources have predictable URLs, request and response bodies are JSON,
and errors use standard HTTP status codes.

```
Base URL: https://api.orders.test
```

In the sandbox there is no base URL. Pass the path, for example `/v1/orders`,
to `transport.request`. See [Sandbox](#sandbox) at the end.

## Authentication

The API uses OAuth 2.0 client credentials. Exchange your client id and secret
for an access token at `POST /oauth/token`, then send the token on every
`/v1` request:

```
Authorization: Bearer tok_0001
```

A `/v1` request without a valid token is answered with `401`.

### POST /oauth/token

Body parameters:

| Parameter | Type | Description |
|---|---|---|
| `grant_type` | string | Required. Always `client_credentials`. |
| `client_id` | string | Required. Your client id. |
| `client_secret` | string | Required. Your client secret. |

Example request:

```
POST /oauth/token
Content-Type: application/json

{"grant_type": "client_credentials", "client_id": "ck_test_51Hx8a", "client_secret": "cs_test_9d2f6c"}
```

Example response:

```
HTTP/1.1 200 OK
Content-Type: application/json
Request-Id: req_000001

{"access_token": "tok_0001", "token_type": "bearer", "expires_in": 300}
```

A token expires `expires_in` seconds after it is issued. A request made with
an expired token is answered with `401` and the code `token_expired`: get a
new token and send the request again.

The token endpoint is not rate limited. Errors: `400 unsupported_grant_type`,
`401 invalid_client`.

## Orders

### The order object

```json
{
  "id": "ord_0042",
  "object": "order",
  "created": 1767262011,
  "amount": 4599,
  "currency": "usd",
  "status": "paid"
}
```

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique identifier for the order. |
| `object` | string | Always `"order"`. |
| `created` | integer | When the order was placed, as a Unix timestamp in seconds. |
| `amount` | integer | Order total in the smallest currency unit (cents for usd). |
| `currency` | string | Three letter ISO currency code, lowercase. |
| `status` | string | `paid`, `fulfilled` or `refunded`. |

### Retrieve an order

```
GET /v1/orders/{id}
```

Returns the order object. `404 resource_missing` if there is no order with
that id.

```
GET /v1/orders/ord_0042
Authorization: Bearer tok_0001
```

```
HTTP/1.1 200 OK
Request-Id: req_000002

{"id": "ord_0042", "object": "order", "created": 1767262011, "amount": 4599, "currency": "usd", "status": "paid"}
```

### List orders

```
GET /v1/orders
```

Returns a page of orders, oldest first (ascending `created`).

Query parameters:

| Parameter | Description |
|---|---|
| `limit` | Optional. How many orders per page, from 1 to 100. Default 10. |
| `starting_after` | Optional. A cursor for pagination: the `id` of the last order on the previous page. |
| `created[gte]` | Optional. Only return orders created at or after this Unix timestamp. |

Any other parameter is an error: `400 parameter_unknown`.

Example request:

```
GET /v1/orders?limit=2&created[gte]=1767312000
Authorization: Bearer tok_0001
```

Example response:

```
HTTP/1.1 200 OK
Request-Id: req_000003

{
  "object": "list",
  "url": "/v1/orders",
  "has_more": true,
  "data": [
    {"id": "ord_0091", "object": "order", "created": 1767312411, "amount": 1250, "currency": "usd", "status": "paid"},
    {"id": "ord_0092", "object": "order", "created": 1767313290, "amount": 8800, "currency": "usd", "status": "fulfilled"}
  ]
}
```

## Pagination

List endpoints return one page at a time, using cursors rather than page
numbers.

| Field | Description |
|---|---|
| `data` | The objects on this page, in list order. |
| `has_more` | `true` if there are more objects after this page. |

To get the next page, send the same request again, with the same filters and
`limit`, and add `starting_after` set to the `id` of the last object in
`data`. Stop when `has_more` is `false`.

```
GET /v1/orders?limit=2&created[gte]=1767312000&starting_after=ord_0092
```

`starting_after` has to be the id of an object in the same list, with the
same filters. Anything else is `400 resource_missing`.

## Errors

The API uses conventional HTTP status codes. A `2xx` is a success. A `4xx`
means something is wrong with the request, and sending it again unchanged
will fail the same way. A `5xx` means something went wrong on our side.

Error responses have a JSON body like this one:

```json
{
  "error": {
    "type": "invalid_request_error",
    "code": "parameter_invalid",
    "message": "limit must be between 1 and 100.",
    "param": "limit"
  }
}
```

| Status | `type` | `code` | Meaning | Retry? |
|---|---|---|---|---|
| 400 | `invalid_request_error` | `parameter_invalid`, `parameter_unknown`, `resource_missing`, `unsupported_grant_type` | The request is malformed or refers to something that is not there. | No |
| 401 | `authentication_error` | `token_expired` | The access token has expired. | Yes, once, with a new token |
| 401 | `authentication_error` | `invalid_token`, `missing_token`, `invalid_client` | The token or the credentials are not valid. | No |
| 404 | `invalid_request_error` | `resource_missing`, `route_not_found` | No such object, or no such URL. | No |
| 405 | `invalid_request_error` | `method_not_allowed` | Wrong HTTP method for this URL. | No |
| 429 | `rate_limit_error` | `rate_limited` | Too many requests. | Yes, after `Retry-After` |
| 500 | `api_error` | `internal_error` | Something went wrong on our end. | Yes, with backoff |
| 502 | none | none | Bad gateway, from our load balancer. The body is HTML, not JSON. | Yes, with backoff |
| 503 | `api_error` | `service_unavailable` | The API is overloaded or briefly down. | Yes, with backoff |

Every response carries a `Request-Id` header. Include it when you contact
support about a request.

## Rate limits

Each client may send a limited number of requests per second. Over the
limit, the API answers `429 Too Many Requests` with a `Retry-After` header:
the whole number of seconds to wait before sending anything else.

```
HTTP/1.1 429 Too Many Requests
Retry-After: 3
Request-Id: req_000017

{"error": {"type": "rate_limit_error", "code": "rate_limited", "message": "Too many requests. Retry after 3 seconds."}}
```

A request sent before `Retry-After` has passed is answered with another
`429` and counts against your limit again. Waiting longer than `Retry-After`
is allowed, but it is time you did not have to spend.

For `5xx` responses we recommend exponential backoff with a cap, and giving
up after a few attempts.

## Sandbox

`vendor.Sandbox` runs this API inside your process. It behaves as documented
above, with these differences:

- There is no network. Requests go through `transport.request(method, path,
  headers=None, params=None, json=None)`, which returns a `Response` with
  `status`, `headers` (a dict of strings) and `json` (the parsed body, or
  `None`).
- Time is the sandbox clock. It starts at 0 and only moves when someone calls
  `transport.sleep(seconds)`. Token lifetimes and `Retry-After` are measured
  on it.
- `Sandbox(chaos=0.3)` makes about 30% of `/v1` requests fail with `429`,
  `500`, `502` or `503`. Which requests fail depends only on the `seed`, so a
  seed always fails the same ones. The token endpoint never fails on purpose.
- Rate limit `429`s come from chaos instead of from counting your requests,
  but sending again before `Retry-After` is up still gets another `429`.
