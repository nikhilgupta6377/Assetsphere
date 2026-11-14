# AssetSphere Backend Migration Mapping

This historical mapping records the former Express API surface and compares it with the ASP.NET Core implementation and frontend `src/services/api.js`. The legacy Express source files have been removed.

## Implementation status

The ASP.NET Core 8 project contains the route families mapped below, including software licenses. The root npm scripts start the .NET API and Vite frontend, and Vite proxies `/api` to the API. The pre-created `AssetSphere_Chennai` SQL Server database is the target; the application must not create or migrate its schema, and this migration does not copy data from SQLite. The API build and a SQL-backed plants request have been verified; that does not validate every workflow against populated data.

| Existing Node module / API prefix | ASP.NET Core destination | Migrated API surface |
|---|---|---|
| `authRoutes.ts` — `/api/auth` | `AuthController`, auth service | `GET /demo-users`, `POST /login`, `GET /me`; BCrypt-compatible password verification, JWT sessions, existing role names. |
| `metaRoutes.ts` — `/api/meta` | `MetaController`, master-data services | `GET /plants`, `/departments`, `/locations`, `/categories`, `/models`, `/employees`, `/vendors`; `POST /locations`, `/categories`, `/vendors`. Responses remain wrapped in their existing collections. |
| `assetRoutes.ts` — `/api/assets` | `AssetsController`, asset service/repository | List/filter/page/sort, Excel/CSV export, QR lookup, asset detail/history, QR image, create/update, retirement/disposal. |
| `assignmentRoutes.ts` — `/api/assignments` | `AssignmentsController`, assignment service | List, direct assignment, return/handover, asset state and history updates. |
| `requestRoutes.ts` — `/api/requests` | `RequestsController`, request service | List/detail, availability summary, matching assets, create, approve/reject, allocate. |
| `transferRoutes.ts` — `/api/transfers` | `TransfersController`, transfer service | List, initiate, dispatch, receive. Unlike the prior Chennai-only Express runtime (which blocked this router), the migrated API must support **only internal Chennai location/department transfers**; both plants and both locations are validated as Chennai. |
| `maintenanceRoutes.ts` — `/api/maintenance` | `MaintenanceController`, maintenance service | List, create, update/resolve; preserve linked asset state changes and ticket history. |
| `procurementRoutes.ts` — `/api/procurement` | `ProcurementController`, procurement service | List/detail/create orders and receive line items into serialized assets, specifications, and stock. |
| `auditRoutes.ts` — `/api/audits` | `AuditsController`, audit service | List/detail, create audit session and expected items, scan/verify, complete. |
| `dashboardRoutes.ts` — `/api/dashboard` | `DashboardController`, reporting service | `/stats`, `/charts`, `/widgets`, scoped to Chennai. Replace the source's hard-coded monthly trend series with SQL-backed data rather than carrying mock trend values forward. |
| `reportRoutes.ts` — `/api/reports` | `ReportsController`, reporting service | `/catalog`, `/query`, all existing report IDs with Chennai-only data. |
| `licenseRoutes.ts` — `/api/licenses` | `LicensesController`, license service/repository | Dashboard, categories, inventory/detail/key, create/update/archive, assignments/release/reassign, renewals, compliance, requests/review/allocation, asset/employee lookups, report catalog/data/Excel export. |
| `notificationRoutes.ts` — `/api/notifications` | `NotificationsController`, notification service | List/unread count, mark one read, mark all read; filter to the current user and Chennai-linked notifications. |
| `activityRoutes.ts` — `/api/activity` and `/api/search` | `ActivityController` and `SearchController` | `/activity/logs` and `/search/global` with Chennai record scope. |
| `server.ts` health route | `Program.cs` health endpoint | `GET /api/health`. |

## Shared platform mapping

| Existing implementation | ASP.NET Core implementation |
|---|---|
| SQLite schema and `db.prepare` calls | Existing SQL Server tables mapped by `ApplicationDbContext`, explicit EF configurations, repositories, and services. |
| Express middleware and route-level roles | ASP.NET Core middleware, JWT bearer authentication, authorization policies/role checks, and Chennai scope enforcement. |
| `logActivity` / `createNotification` | Shared activity and notification services using the existing SQL tables and transaction scope. |
| SQLite transactions | EF Core database transactions and concurrency-safe business operations. |
| Express JSON/API responses | DTOs and snake_case JSON serialization to retain existing frontend property names and response shapes. |
| Vite frontend same-origin `/api` calls | Configurable API base URL plus CORS restricted to the local Vite origin. |

## Explicit scope notes

- Existing backend APIs do not include employee CRUD, department CRUD, user CRUD, or an AssetBot endpoint. The migration will not claim to implement those absent APIs or substitute dummy endpoints.
- The existing AssetBot integrates through frontend code and existing dashboard/maintenance/license APIs; preserve those real existing integrations without a fake backend response.
- The existing transfer route source has inter-plant behavior. Only Chennai-internal transfers are valid in the requested target system.
- Query/body plant values other than `plant-chennai` are rejected; list and report queries are always scoped to Chennai.
