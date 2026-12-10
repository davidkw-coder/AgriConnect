# Administrator management API

All administrator endpoints require an active admin token in `Authorization: Bearer <admin-token>`.

## Categories

- `GET /api/admin/categories` lists categories, product counts, visibility, URL slugs, and parent categories.
- `POST /api/admin/categories` creates a category.
- `PUT /api/admin/categories/:categoryId` updates its name, slug, description, visibility, and parent.
- `PATCH /api/admin/categories/:categoryId/visibility` accepts `{"active":false}` or `{"active":true}`.
- `DELETE /api/admin/categories/:categoryId` deletes a category only when no products use it; otherwise it returns HTTP 409 and the category should be hidden instead.

Example create/update body:

```json
{
  "name": "Vegetables",
  "slug": "vegetables",
  "description": "Fresh vegetables from local farms.",
  "active": true,
  "parentCategoryId": null
}
```

The public `GET /api/marketplace/categories` endpoint and farmer product forms list only active categories. Products attached to a hidden category are excluded from public listings and cannot be saved or inquired about, but remain visible to their farmer and administrators.

## Users

- `GET /api/admin/users?role=FARMER` lists farmers.
- `GET /api/admin/users?role=BUYER` lists buyers.
- `GET /api/admin/farmers` is a farmer-only list alias.
- `GET /api/admin/buyers` is a buyer-only list alias.
- `GET /api/admin/users` lists all users. Optional `status`, `limit`, and `offset` filters are supported.
- `PATCH /api/admin/users/:userId/status` accepts `{"status":"suspended"}`, `{"status":"inactive"}`, or `{"status":"active"}`. Use `active` to reactivate an account.

## Products and moderation

- `GET /api/admin/products?status=all&limit=50&offset=0` lists listings. `status` may be `all`, `available`, `unavailable`, or `archived`.
- `PATCH /api/admin/products/:productId/moderation` disables or restores a listing.

Disable a listing:

```json
{
  "action": "disable",
  "reason": "Listing violates marketplace rules"
}
```

Restore an archived listing:

```json
{
  "action": "restore",
  "reason": "The listing was reviewed and is acceptable"
}
```

Disabling archives the listing and marks it unavailable, keeping inquiry history. The action is recorded in `moderation_actions`.

## Product reports

Any authenticated user can report a non-archived listing:

```http
POST /api/marketplace/products/PRODUCT_ID/reports
```

```json
{
  "reason": "misleading",
  "description": "The listing details do not match the product."
}
```

Allowed reason values are `inappropriate`, `misleading`, `spam`, `prohibited`, and `other`.

Admins can review reports using:

- `GET /api/admin/reports?status=pending&limit=50&offset=0`
- `PATCH /api/admin/reports/:reportId` with `{"status":"reviewed"}`, `{"status":"resolved"}`, or `{"status":"dismissed"}`. The `pending` status is also accepted to reopen a report.

## Platform statistics

```http
GET /api/admin/stats
```

Returns aggregate counts for user roles and account statuses, product availability and archives, inquiries, and pending reports.
