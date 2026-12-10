# Buyer product search and filtering

Product search and details are public so visitors can browse before signing in. Submitting inquiries and viewing inquiry history still requires a buyer token.

## Search products

```http
GET http://localhost:5000/api/marketplace/products?search=red%20beans
```

`search` matches product names. Search text is trimmed and limited to 150 characters.

`GET /api/marketplace/categories` lists active categories available to filter products. Hidden categories and their listings are excluded from public search.

## Available filters

| Query parameter | Example | Validation |
|---|---|---|
| `search` | `search=red%20beans` | Text, up to 150 characters |
| `categoryId` | `categoryId=1` | Positive integer |
| `district` | `district=Kayonza` | Text, up to 100 characters |
| `minPrice` | `minPrice=1000` | Non-negative RWF amount, at most 2 decimal places |
| `maxPrice` | `maxPrice=5000.50` | Non-negative RWF amount, at most 2 decimal places |
| `limit` | `limit=20` | Integer from 1 to 100; default 20 |
| `offset` | `offset=0` | Non-negative integer; default 0 |

## Combine filters

```http
GET http://localhost:5000/api/marketplace/products?search=beans&categoryId=1&district=Kayonza&minPrice=1000&maxPrice=5000&limit=20&offset=0
```

Filters work together. The result includes only non-archived products marked available with stock above zero, listed by active farmers. The response contains `total`, `limit`, and `offset` for pagination. Invalid values, including `minPrice` greater than `maxPrice`, return HTTP 400 with an explanation.

## Single product

```http
GET http://localhost:5000/api/marketplace/products/PRODUCT_ID
```

Only available, non-archived products from active farmer accounts can be viewed in the marketplace.

## Saved products

The following buyer-authenticated endpoints manage the current buyer's saved products:

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/marketplace/saved-products` | List the buyer's saved products |
| PUT | `/api/marketplace/saved-products/:productId` | Save an available marketplace product (idempotent) |
| DELETE | `/api/marketplace/saved-products/:productId` | Remove a saved product |

Saving is restricted to currently available listings. Existing saved records remain visible if a listing later becomes unavailable or archived.

## Purchase inquiry conversations

Buyers can read and send messages only for their own inquiries:

| Method | Path | Purpose |
|---|---|---|
| PATCH | `/api/marketplace/inquiries/:inquiryId/close` | Close the buyer's inquiry |
| GET | `/api/marketplace/inquiries/:inquiryId/messages` | Read the inquiry message thread |
| POST | `/api/marketplace/inquiries/:inquiryId/messages` | Send a message in the thread |

Send a message as JSON: `{"message":"Could you confirm the pickup time?"}`. Messages are limited to 5,000 characters. Closed inquiries remain readable but no longer accept new messages.
