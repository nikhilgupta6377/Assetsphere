# AssetSphere Chennai SQL Server Compatibility Report

## Inspection scope (pre-import baseline)

Read-only inspection was completed against `localhost`, database `AssetSphere_Chennai`, using Windows Authentication. The connected instance reports Microsoft SQL Server 2025 Developer Edition, version `17.0.1155.3`.

No schema statements, seed operations, deletes, updates, or inserts were executed during this inspection. The original SQLite database was opened read-only.

## Schema compatibility

- The SQL Server database contains 27 application tables, matching the 27 non-system tables in the SQLite source.
- All 27 table names and all column names and order match the source schema.
- Each table has a single-column primary key on `id`.
- SQL Server has 54 foreign-key constraints, the expected uniqueness constraints, and the source application's non-unique indexes.
- The target includes SQL Server defaults for common status, timestamp, bit, and numeric columns.
- SQLite `TEXT` date/timestamps are represented with SQL Server `date`/`datetime2`; SQLite `REAL` monetary columns use SQL Server `decimal(18,2)`; SQLite integer flags use `bit`. Application mappings must use `DateOnly`, `DateTime`, `decimal`, and `bool` accordingly.
- The target has no `__EFMigrationsHistory` table. Since the existing table/column layout is compatible, the backend should map the existing schema and must not apply schema-creating EF migrations.

## Chennai scope and existing data

The target `plants` table contains exactly one plant: `plant-chennai` (`CHE`, Chennai Plant). Target plant-scoped master data currently includes 4 departments, 6 locations, and 8 employees. All 8 employees belong to Chennai. One target employee (`emp-1027`) is not present in the SQLite source and must be preserved.

Existing target master IDs match the verified Chennai/source master records for:

| Table | Target records | Verified source records |
|---|---:|---:|
| Departments | 4 | 4 |
| Locations | 6 | 6 |
| Asset categories | 18 | 18 |
| Asset models | 17 | 17 |
| Vendors | 8 | 8 |
| Software categories | 9 | 9 |
| Chennai-authorized source users | 7 total target users | 3 eligible source users |

The target already contains all 7 user IDs from the source. Its existing rows assign plant-scoped roles to Chennai; the 3 source accounts eligible for a source-data copy also already match by ID. Existing SQL Server users are not to be overwritten.

Before the import, the target had no operational assets, assignments, requests, maintenance tickets, purchase orders, audits, software licenses, or license assignments. The SQLite source has records for four plants, so it must not be copied wholesale.

## Source data eligibility findings

The source contains 4 plants, 12 departments, 20 locations, 30 employees, and 144 assets. Only records verified as Chennai-owned are candidates for the one-time data import.

| Entity | Chennai candidates | Import qualification |
|---|---:|---|
| Assets | 48 | All are Chennai assets; their department, location, and current employee references were verified as Chennai. |
| Asset specifications | 48 | Linked only to the 48 verified Chennai assets. |
| Asset assignment history | 5 | 3 entries reference employees belonging to Pune, Noida, and Bengaluru; exclude those 3. |
| Asset requests | 2 | Both have Chennai `plant_id`, but both reference the Pune department `dept-eng-pun`; excluded rather than imported with a bad reference. |
| Asset request allocations | 0 | No source rows. |
| Asset transfers | 0 | Source has 4 transfer records, all inter-plant; none qualify for migration. |
| Maintenance tickets | 1 | Linked to a verified Chennai asset. |
| Purchase orders and items | 1 order, 1 item | Chennai-scoped. |
| Audit sessions and items | 1 session, 8 items | Chennai-scoped; linked asset/location/employee checks passed. |
| Asset disposals | 0 | No Chennai source rows. |
| Software licenses | 4 | Chennai-scoped. |
| License assignments | 21 marked Chennai | 9 reference Noida/Bengaluru licenses; exclude those 9, leaving 12 verified Chennai assignments. |
| License renewals | 2 | Linked to Chennai licenses. |
| License requests | 1 | Has Chennai `plant_id`, but references Pune license `lic-autocad-2024`; excluded. |

Activity logs and notifications require relation-based scope filtering during import; they must not be copied solely because they appear in the source database. Existing master data and all pre-existing SQL Server rows must be left intact. The mismatch findings above are why an unfiltered copy or a simple `plant_id` predicate is insufficient.

## Safe implementation decision

The schema is compatible without changes. Map the existing 27 tables with EF Core 8, do not call `EnsureCreated`, and do not generate or apply migrations against this database.

## Import execution (2026-11-14)

The original SQLite database was opened read-only. Eligible records were inserted into `AssetSphere_Chennai` in one serializable SQL transaction. Inserts were conditional on the source ID not already existing; no existing target row was updated or deleted. SQL Server foreign-key constraints remained enabled. The import completed successfully:

| Table | Imported |
|---|---:|
| Assets | 48 |
| Asset specifications | 48 |
| Asset assignment history | 2 |
| Maintenance tickets | 1 |
| Purchase orders and items | 1 order, 1 item |
| Audit sessions and items | 1 session, 8 items |
| Software licenses | 4 |
| License assignments | 12 |
| License renewals | 2 |
| Relation-scoped activity logs | 3 |

No asset requests were imported because both source requests point to a Pune department. The software-license request was excluded because it points to a Pune license. Three cross-plant asset assignments, nine cross-plant license assignments, all four inter-plant transfers, and all seven notifications without a Chennai-specific record link were also excluded. Existing users, employees, and master records were preserved. The SQLite source still contains all 144 original assets and was not modified.

Post-import SQL checks confirmed 48 Chennai assets, 2 Chennai asset assignments, 1 maintenance ticket, 1 purchase order, 1 audit session, 4 software licenses, and 12 license assignments. Checks found no non-Chennai employee links in the imported asset assignments and no non-Chennai license links in the imported license assignments.
