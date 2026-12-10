# Buyer product search and filtering

Product search and details are public so visitors can browse before signing in. Submitting inquiries and viewing inquiry history still requires a buyer token.

## Search products

```http
GET http://localhost:5000/api/marketplace/products?search=red%20beans
```

`search` matches product names. Search text is trimmed and limited to 150 characters.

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
