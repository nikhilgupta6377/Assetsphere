# AssetSphere — Enterprise IT & Infrastructure Asset Lifecycle Management System

**AssetSphere** is an enterprise-grade IT and Infrastructure Asset Lifecycle Management System configured exclusively for the Chennai Plant.

The demonstration environment is configured for **Dixon Technologies' Chennai Plant**. Backend authorization and data access are restricted to Chennai; existing records assigned to other plants remain in the database but are unavailable through the application.

## Application Configuration

The ASP.NET Core 8 API in `AssetSphere.API` is the backend started by the project scripts. It uses Entity Framework Core with Microsoft SQL Server and serves the API consumed by the React frontend. On startup, it applies the included initial migration to a new database; when the existing `AssetSphere_Chennai` database already has its `plants` table, it preserves that schema and seeds any missing Chennai catalog/demo records. The application uses SQL Server as its only database.

The Development configuration connects to the local SQL Server database using Windows Authentication. To use a different instance or authentication method, set `ConnectionStrings:DefaultConnection` with .NET user-secrets or the `ConnectionStrings__DefaultConnection` environment variable. Configure a JWT signing secret of at least 32 bytes with .NET user-secrets (`dotnet user-secrets set "Jwt:Key" "<local-secret>"`). `npm run dev` starts both the .NET API and Vite; Vite proxies `/api` requests to `http://localhost:5000`.

For license-renewal approval emails, configure the existing SMTP settings (`Smtp:Host`, `Smtp:Port`, `Smtp:Username`, `Smtp:Password`, and `Smtp:FromEmail`) through .NET user-secrets or environment variables such as `Smtp__Host`. Approval requests and in-app notifications are still created if email delivery fails; failed deliveries are logged and retried.

## Dynamic technical specifications

Admins and IT Support can add, edit, order, enable, disable, and remove technical specification fields from **Settings → Technical Specification Fields**. Supported field types are Text, Number, Dropdown, Date, and Checkbox. Definitions, options, validation rules, and status are stored in SQL Server; field values are stored per asset in `asset_specifications.custom_specs_json`.

Removing a field archives its definition instead of deleting it. Disabling or removing a field hides it from new/edit forms while previously saved asset values remain available on asset details. Enabled required fields and their configured validation rules are enforced by the API on asset creation and specification updates.

On first startup with an empty field configuration, values in the legacy asset specification columns are copied into dynamic field definitions and each asset's JSON values. Existing columns and their data are left intact; administrators can manage the migrated fields in Settings.

The API exposes authenticated field reads at `/api/technical-specifications` and administrator-only create, update, enable/disable, and soft-delete operations at the same route.

---

## 1. System Architecture

AssetSphere uses a full-stack, enterprise-ready client-server architecture:

```
┌────────────────────────────────────────────────────────┐
│                   Vite + React 19                      │
│        (Tailwind CSS v4, Lucide Icons, Recharts)       │
└───────────────────────────▲────────────────────────────┘
                            │ REST / JSON (Bearer Token)
┌───────────────────────────▼────────────────────────────┐
│                ASP.NET Core 8 Web API                  │
│       - JWT Authentication & Chennai-Only Access       │
│       - Entity Framework Core + SQL Server             │
│       - Asset, audit, license & reporting APIs          │
└───────────────────────────▲────────────────────────────┘
                            │ Entity Framework Core migrations
┌───────────────────────────▼────────────────────────────┐
│             Existing SQL Server Database               │
│                 (AssetSphere_Chennai)                  │
└────────────────────────────────────────────────────────┘
```

---

## 2. Demo User Roles & Role-Based Access Control (RBAC)

The system seeds 8 Chennai-authorized demo roles for local development:

| Role | Primary Capabilities |
| :--- | :--- |
| **Admin** | Chennai Plant administration, master settings, and audit logs. |
| **IT Support** | Chennai Plant asset lifecycle management, allocations, returns, and configurations. |
| **IT Manager** | Maintenance, procurement, and operational approvals. |
| **IT Supervisor** | Same permissions as IT Manager. Demo login: `it.supervisor@dixon.demo` / `itsupervisor123`. |
| **IT Engineer** | Asset assignments, maintenance, and technical operations. |
| **Store Manager** | Inventory, procurement, and asset custody. |
| **Employee** | Employee asset custody and software license access. |
| **Approver** | Physical verification and discrepancy reports for Chennai Plant. |

---

## 3. Chennai Plant Scope

The application exposes only the Chennai Plant (`plant-chennai`). Plant switching and asset transfer workflows are unavailable. Non-Chennai users cannot sign in, and API queries and record references are restricted to Chennai.

---

---

## 4. Key Functional Modules

### 4.0 Unified Enterprise Dashboard (Assets & Software Licenses Combined)
- **Consolidated Financial Telemetry**: Real-time aggregated IT portfolio value combining physical hardware valuations (Capex) with digital software subscriptions and perpetual license spend.
- **Unified KPI Ribbon**: Instant visibility into Total Hardware Assets (In-Stock vs Assigned), Software Titles & Purchased Seats, Hardware Utilization %, Available License Seats, Pending Maintenance, and Upcoming Expiries.
- **Multi-Stream Capital & Operating Expenditure Analysis**: Interactive Recharts Area visualization tracking monthly Hardware Procurement, Software Subscriptions, and Maintenance Repairs.
- **Chennai Plant Hardware & Software Deployment**: Unified view of Chennai hardware assets and software license seats.
- **Dual Health Donut Charts**: Operational hardware status ratios alongside software license seat capacity.
- **Unified Action Queues**: Tri-column queue combining Active Custody & Allocations, Diagnostic repair tickets, and a combined 60-day Expiry Watchlist (Hardware Warranties + Software Renewals).

### 4.1 Master Asset Inventory
- **Atomic Identification**: Assets receive sequential, un-duplicated asset tag IDs (`DX-IT-000001` to `DX-IT-XXXXXX`) generated via transaction locks.
- **Dynamic Specifications**: Category-dependent hardware specs (CPU, RAM, Storage, Screen, GPU for Laptops/Workstations; Rack Units, IP, MAC, Form Factor for Servers/Switches).
- **Multi-Column Filtering**: Instant filtering by department, asset category, status, condition, and keyword search within Chennai.
- **Excel Export**: Instant export of filtered views to Microsoft Excel (.xlsx) files.

### 4.2 Asset Custody & Allocation Ledger
- **Direct Asset Allocation**: IT Support and Engineers directly assign assets to employees and departments with atomic state updates.
- **Return & Handover Assessment**: Process asset returns with physical condition grading and return location assignment.

### 4.3 QR Code Label Generation & Camera Scanning
- **High-Density QR Tags**: Printable enterprise asset stickers adhering to 2"x1" standard labels featuring Dixon Technologies header, QR code, asset ID, model, and serial number.
- **Browser Camera Scanning**: Real-time barcode/QR scanner powered by `html5-qrcode` with continuous scanning, audio feedback, and camera switcher.
- **Instant Manual Fallback**: Rapid asset lookup input for barcode wedge scanners or manual entry.

### 4.4 Maintenance & Diagnostic Ticketing
- **Cost & Downtime Tracking**: Record vendor repair costs, replacement components, issue diagnosis, and technician notes.
- **Automatic Status Locking**: Automatically shifts asset status to `Under Maintenance` and restores it to `Available` or `Damaged` upon ticket resolution.

### 4.5 Chennai-Only Operations
- Plant scope is fixed to Chennai across navigation, forms, reports, and backend API requests.
- Asset transfer workflows are not exposed in this Chennai-only edition.

### 4.6 Procurement & Bulk Asset Creation
- **Purchase Order Tracking**: Record vendor POs, unit costs, and delivery expectations.
- **One-Click Receiving**: Instantly unpacks PO line items into serialized, tag-assigned physical inventory assets in `Available` status.

### 4.7 Reports & Analytics
- Pre-built reports: Complete Asset Register, Asset Allocation & Custody Report, Warranty Expiration Schedule, Maintenance History, Idle Assets, Scrap Register, and Valuation Schedule.
- Live data preview table with instant Excel (.xlsx) and CSV downloads.

### 4.8 Software License Management
- **License Dashboard**: Live KPIs tracking software products, total and used seats, available seats, expiry, and renewal status alongside Recharts visual analytics.
- **License Inventory**: Complete software registry supporting spreadsheet import for Software Name, License Key, PO No, Total Seats, Used Seats, and Expiry Date. `.xlsx` imports update matching Software Name + PO No records without deleting unrelated licenses; product keys stay masked except for authorized reveal.
- **Spreadsheet import**: Use the Admin-only **Import .xlsx** action in License Inventory. The first worksheet must contain `Software Name`, `License Key`, `PO No`, `Total Seats`, `Used Seats`, and `Expiry Date` headers; blank Used Seats are treated as zero. Up to 500 rows are accepted per import.
- **Software Categories**: Predefined enterprise categories (Operating Systems, Office & Productivity, Antivirus & Security, Development Tools, Database Software, Design & Engineering, Cloud & SaaS, ERP & Business Applications) with custom category creation.
- **Seat Assignment & Custody**: Atomic assignment to employees and/or hardware devices with real-time seat availability validation, automatic seat count synchronization, reassignment, and release workflows.
- **Expiry & Renewal Workflow**: Proactive expiration tracking (Expired, 7d, 15d, 30d, 60d). Within 30 days of expiry, a scheduled process creates one approval request per license expiry cycle and notifies all Chennai IT Support users in-app and by email; renewal execution is blocked until an administrator approves it. Approved renewals record the new expiry, cost, PO, and invoice while maintaining renewal history.
- **Automated Compliance Engine**: Scans for over-assigned seats, expired licenses in active use, idle capacity, and licenses assigned to inactive employees with one-click remediation.
- **Software Requisition Portal**: Self-service portal for employees to submit software license requests with priority and business justification, manager approval/rejection, and one-click seat allocation.
- **Hardware & Staff Integration**: Real-time "Software Licenses" tab on hardware asset details (`AssetDetail.jsx`), employee software license custody modal (`Employees.jsx`), and full global search integration (`⌘K`).
### 4.10 ASSET-BOT — 3D Robot Mascot & IT Companion
- **3D Procedural Mesh Character**: White metallic body with Dixon electric blue accents, chrome trims, articulated neck and arms, glowing cyan LED visor, pulsing chest core, and dual antigravity hover thruster rings rendered via Three.js.
- **Expressive LED Faceplate**: Dynamic canvas-driven LED eye expressions featuring natural blinking, happy curved eyes (`^ ^`), inquisitive looking, alert warning rings, and sleeping states.
- **Micro-Interactions & Kinematics**:
  - Cursor tracking: Head and body smoothly track user cursor movements across the screen.
  - Natural floating hover with sine-wave breathing and ground contact shadow.
  - Sleep mode: Enters gentle sleep state after 45 seconds of user inactivity, waking up when motion is detected.
- **Contextual Notifications & Greetings**: Connected to real live database telemetry (maintenance count, license expiries, pending requisitions, and audits).
- **Interactive Companion Gadget**:
  - *Make Me Smile*: Triggers celebration arpeggios, bouncing double-hop, and uplifting IT compliments.
  - *Good Morning*: Delivers an operational morning pulse digest for the Chennai Plant.
  - *Live Telemetry Pulse*: Real-time status cards of active assets, maintenance, and license renewals.
  - *Tech Humor*: Clean, curated sysadmin and hardware jokes with punchline reveal.
  - *Sound Synthesizer*: Zero-asset procedural Web Audio API audio effects with persistent mute toggle.
  - *Collapsible & Minimizable*: Sleek pill minimize button so it never obstructs critical UI or operations.

---

## 5. REST API Documentation

### Authentication & Users
- `POST /api/auth/login` — Authenticate and obtain JWT token
- `GET /api/auth/me` — Retrieve active user profile

### Inventory & Lifecycle
- `GET /api/assets` — Filtered asset inventory list with pagination
- `GET /api/assets/:id` — Complete asset dossier (specs, assignments, and maintenance)
- `POST /api/assets` — Register new physical asset with specifications
- `PUT /api/assets/:id` — Update asset metadata, location, or condition
- `POST /api/assets/:id/retire` — Mark asset as retired/disposed with salvage value
- `GET /api/assets/:id/qr` — Generate high-resolution PNG QR code data URL
- `GET /api/assets/export/excel` — Stream filtered inventory to Excel spreadsheet

### Requisitions & Custody
- `GET /api/requests` — Requisition list with status filters
- `GET /api/requests/availability` — Category stock availability metrics
- `POST /api/requests` — Submit new hardware request
- `POST /api/requests/:id/review` — Approve or reject requisition
- `POST /api/requests/:id/allocate` — Atomically assign available asset to request
- `GET /api/assignments` — Active and historical custody ledger
- `POST /api/assignments` — Create direct asset assignment
- `POST /api/assignments/:id/return` — Process return with condition assessment

### Maintenance
- `GET /api/maintenance` — Maintenance tickets board
- `POST /api/maintenance` — Create diagnostic ticket
- `PUT /api/maintenance/:id` — Resolve ticket, record costs, and restore asset

### Procurement & Audits
- `GET /api/procurement/orders` — Purchase orders list
- `POST /api/procurement/orders` — Create new PO
- `POST /api/procurement/orders/:id/receive` — Bulk unpack PO items into inventory
- `GET /api/audits/sessions` — Audit sessions and progress metrics
- `POST /api/audits/sessions` — Initialize new audit session
- `POST /api/audits/sessions/:id/scan` — Verify scanned asset tag against session location
- `POST /api/audits/sessions/:id/complete` — Finalize session and lock discrepancy log

### Software License Management
- `GET /api/licenses/dashboard` — License KPIs, charts, upcoming expirations, and recent activities
- `GET /api/licenses/categories` — List software categories
- `POST /api/licenses/categories` — Create custom software category
- `GET /api/licenses` — Filtered license inventory with pagination
- `GET /api/licenses/:id` — Full license dossier with assignment history and renewal records
- `GET /api/licenses/:id/key` — Reveal masked product key (authorized roles only, logged to audit trail)
- `POST /api/licenses` — Register new software license with seat counts and vendor PO details
- `POST /api/licenses/import/spreadsheet` — Import or update license rows from an `.xlsx` worksheet
- `PUT /api/licenses/:id` — Update license attributes and seat counts
- `DELETE /api/licenses/:id` — Archive license record
- `GET /api/licenses/assignments/all` — Custody ledger with status, employee, and device filters
- `POST /api/licenses/assignments` — Atomically assign software seat to employee and/or device
- `POST /api/licenses/assignments/:id/release` — Release seat back to inventory with condition notes
- `POST /api/licenses/assignments/:id/reassign` — Reassign active license seat to another employee/device
- `GET /api/licenses/renewals/list` — Categorized expiry windows (Expired, 7d, 15d, 30d, 60d)
- `PUT /api/licenses/renewals/approvals/:approvalId/review` — IT Support approval or rejection of an expiring license renewal
- `POST /api/licenses/:id/renew` — Execute renewal after approval when the current expiry is within 30 days; record new expiry and costs
- `GET /api/licenses/compliance/audit` — Automated compliance scanner and findings ledger
- `GET /api/licenses/requests/list` — Software license requests list
- `POST /api/licenses/requests` — Submit software license requisition
- `POST /api/licenses/requests/:id/review` — Approve or reject software requisition
- `POST /api/licenses/requests/:id/allocate` — Allocate seat directly from approved software requisition
- `GET /api/licenses/by-asset/:assetId` — Installed licenses on a hardware asset
- `GET /api/licenses/by-employee/:employeeId` — Assigned licenses for an employee
- `GET /api/licenses/reports/catalog` — List 9 available software license reports
- `GET /api/licenses/reports/data` — Query software license report dataset with live preview
- `GET /api/licenses/reports/export/excel` — Stream software license report to Excel (.xlsx)

### Analytics, Logs & Search
- `GET /api/dashboard/stats` — Real-time Chennai KPIs, status counts, and monthly expenditures
- `GET /api/reports/:id/preview` — Query report preview records
- `GET /api/reports/:id/export` — Download report in Excel or CSV
- `GET /api/search` — Global search across assets, employees, tickets, requests, licenses, and locations
- `GET /api/notifications` — Retrieve user notifications
- `GET /api/activity-logs` — Immutable enterprise audit trail

---

## 6. Development & Build Scripts

```bash
# Install dependencies
npm install

# Start the .NET API and Vite React frontend (requires local SQL Server)
npm run dev

# Start only the .NET API
npm run dev:api

# Start only the Vite frontend
npm run dev:web

# Build the React + Vite frontend
npm run build
```

Before the first run, start SQL Server and configure a JWT signing key of at least 32 bytes:

```bash
dotnet user-secrets set "Jwt:Key" "<local-secret>" --project AssetSphere.API
npm run dev
```

By default, the API uses Windows Authentication and the `AssetSphere_Chennai` database on `localhost`. Override it with `ConnectionStrings__DefaultConnection` when needed. The API listens on port 5000; Swagger is available at `/swagger` in Development.
