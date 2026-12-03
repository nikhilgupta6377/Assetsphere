using System.Reflection;
using System.Text.Json;
using System.Text.RegularExpressions;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Data;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(
        ApplicationDbContext db,
        bool seedDemoUsers,
        CancellationToken cancellationToken = default)
    {
        var hasExistingSchema = await db.Database.CanConnectAsync(cancellationToken) &&
            await db.Database.SqlQueryRaw<int>(
                "SELECT CASE WHEN OBJECT_ID(N'dbo.plants', N'U') IS NULL THEN 0 ELSE 1 END AS [Value]")
                .SingleAsync(cancellationToken) == 1;
        var hasAppliedMigrations = hasExistingSchema &&
            (await db.Database.GetAppliedMigrationsAsync(cancellationToken)).Any();
        if (!hasExistingSchema || hasAppliedMigrations)
            await db.Database.MigrateAsync(cancellationToken);

        await EnsureUserManagementSchemaAsync(db, cancellationToken);

        var usersWithLegacyRoles = await db.Users.ToListAsync(cancellationToken);
        foreach (var user in usersWithLegacyRoles)
        {
            user.Role = user.Role switch
            {
                "Admin" or "Super Admin" => "Admin",
                "IT Manager" => "IT Manager",
                _ => "IT Supporter"
            };
            if (user.Role != "Admin" && user.PlantId is null)
                user.PlantId = PlantScope.PlantId;
        }

        var legacyRoleEmployees = await db.Employees
            .Where(employee => employee.Designation == "IT Administrator")
            .ToListAsync(cancellationToken);
        foreach (var employee in legacyRoleEmployees)
            employee.Designation = "IT Support";

        if (usersWithLegacyRoles.Count > 0 || legacyRoleEmployees.Count > 0)
            await db.SaveChangesAsync(cancellationToken);

        await db.Database.ExecuteSqlRawAsync(
            """
            IF OBJECT_ID(N'dbo.technical_specification_fields', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.technical_specification_fields
                (
                    id nvarchar(50) NOT NULL CONSTRAINT PK_technical_specification_fields PRIMARY KEY,
                    field_key nvarchar(100) NOT NULL,
                    label nvarchar(200) NOT NULL,
                    field_type nvarchar(20) NOT NULL,
                    options_json nvarchar(max) NULL,
                    is_required bit NOT NULL CONSTRAINT DF_technical_specification_fields_required DEFAULT (0),
                    validation_rules_json nvarchar(max) NULL,
                    display_order int NOT NULL CONSTRAINT DF_technical_specification_fields_order DEFAULT (0),
                    is_enabled bit NOT NULL CONSTRAINT DF_technical_specification_fields_enabled DEFAULT (1),
                    is_deleted bit NOT NULL CONSTRAINT DF_technical_specification_fields_deleted DEFAULT (0),
                    created_at datetime2 NOT NULL CONSTRAINT DF_technical_specification_fields_created DEFAULT (SYSUTCDATETIME()),
                    updated_at datetime2 NOT NULL CONSTRAINT DF_technical_specification_fields_updated DEFAULT (SYSUTCDATETIME()),
                    CONSTRAINT UQ_technical_specification_fields_key UNIQUE (field_key)
                );
            END
            """,
            cancellationToken);

        await db.Database.ExecuteSqlRawAsync(
            """
            IF OBJECT_ID(N'dbo.category_technical_specification_fields', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.category_technical_specification_fields
                (
                    category_id nvarchar(50) NOT NULL,
                    field_id nvarchar(50) NOT NULL,
                    label nvarchar(200) NOT NULL,
                    field_type nvarchar(20) NOT NULL,
                    options_json nvarchar(max) NULL,
                    is_required bit NOT NULL CONSTRAINT DF_category_technical_spec_fields_required DEFAULT (0),
                    validation_rules_json nvarchar(max) NULL,
                    display_order int NOT NULL CONSTRAINT DF_category_technical_spec_fields_order DEFAULT (0),
                    is_enabled bit NOT NULL CONSTRAINT DF_category_technical_spec_fields_enabled DEFAULT (1),
                    is_deleted bit NOT NULL CONSTRAINT DF_category_technical_spec_fields_deleted DEFAULT (0),
                    created_at datetime2 NOT NULL CONSTRAINT DF_category_technical_spec_fields_created DEFAULT (SYSUTCDATETIME()),
                    updated_at datetime2 NOT NULL CONSTRAINT DF_category_technical_spec_fields_updated DEFAULT (SYSUTCDATETIME()),
                    CONSTRAINT PK_category_technical_specification_fields PRIMARY KEY (category_id, field_id),
                    CONSTRAINT FK_category_technical_spec_fields_category FOREIGN KEY (category_id)
                        REFERENCES dbo.asset_categories (id),
                    CONSTRAINT FK_category_technical_spec_fields_field FOREIGN KEY (field_id)
                        REFERENCES dbo.technical_specification_fields (id)
                );
                CREATE INDEX idx_category_technical_specification_fields_field
                    ON dbo.category_technical_specification_fields (field_id);
            END
            """,
            cancellationToken);

        await db.Database.ExecuteSqlRawAsync(
            """
            IF OBJECT_ID(N'dbo.maintenance_approval_settings', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.maintenance_approval_settings
                (
                    plant_id nvarchar(50) NOT NULL CONSTRAINT PK_maintenance_approval_settings PRIMARY KEY,
                    approver_email nvarchar(254) NOT NULL,
                    updated_by_user_id nvarchar(50) NULL,
                    updated_at datetime2 NOT NULL
                );
            END

            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_status') IS NULL
                ALTER TABLE dbo.maintenance_tickets
                    ADD approval_status nvarchar(20) NOT NULL
                        CONSTRAINT DF_maintenance_tickets_approval_status DEFAULT ('Approved');
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_approver_user_id') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_approver_user_id nvarchar(50) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_approver_email') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_approver_email nvarchar(254) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_token_hash') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_token_hash nvarchar(64) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_token_expires_at') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_token_expires_at datetime2 NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_comments') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_comments nvarchar(2000) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_decision_by_user_id') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_decision_by_user_id nvarchar(50) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_decision_by_email') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_decision_by_email nvarchar(254) NULL;
            IF COL_LENGTH(N'dbo.maintenance_tickets', N'approval_decided_at') IS NULL
                ALTER TABLE dbo.maintenance_tickets ADD approval_decided_at datetime2 NULL;
            IF NOT EXISTS
            (
                SELECT 1 FROM sys.indexes
                WHERE name = N'idx_maintenance_approval_status'
                    AND object_id = OBJECT_ID(N'dbo.maintenance_tickets')
            )
                CREATE INDEX idx_maintenance_approval_status
                    ON dbo.maintenance_tickets (approval_status);
            """,
            cancellationToken);

        await db.Database.ExecuteSqlRawAsync(
            """
            IF OBJECT_ID(N'dbo.license_renewal_approval_requests', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.license_renewal_approval_requests
                (
                    id nvarchar(80) NOT NULL CONSTRAINT PK_license_renewal_approval_requests PRIMARY KEY,
                    license_id nvarchar(80) NOT NULL,
                    expiry_date date NOT NULL,
                    status nvarchar(20) NOT NULL CONSTRAINT DF_license_renewal_approval_requests_status DEFAULT ('Pending'),
                    requested_at datetime2 NOT NULL,
                    decision_by_user_id nvarchar(50) NULL,
                    decided_at datetime2 NULL,
                    decision_remarks nvarchar(1000) NULL,
                    email_sent_at datetime2 NULL,
                    email_sent_to nvarchar(max) NULL,
                    email_error nvarchar(1000) NULL,
                    CONSTRAINT UQ_license_renewal_approval_expiry UNIQUE (license_id, expiry_date),
                    CONSTRAINT FK_license_renewal_approval_license FOREIGN KEY (license_id)
                        REFERENCES dbo.software_licenses (id),
                    CONSTRAINT FK_license_renewal_approval_decision_user FOREIGN KEY (decision_by_user_id)
                        REFERENCES dbo.users (id)
                );
                CREATE INDEX idx_license_renewal_approval_status
                    ON dbo.license_renewal_approval_requests (status);
            END
            """,
            cancellationToken);

        await MigrateLegacySpecificationValuesAsync(db, cancellationToken);

        if (!await db.Plants.AnyAsync(plant => plant.Id == "plant-chennai", cancellationToken))
        {
            db.Plants.Add(new Plant
            {
                Id = "plant-chennai",
                Code = "CHE",
                Name = "Chennai Plant",
                Address = "Plot 4A, SIPCOT Industrial Park, Oragadam",
                City = "Chennai",
                State = "Tamil Nadu",
                ContactPerson = "M. Senthil Kumar",
                Phone = "+91 44 2715 8000"
            });
        }

        if (!await db.Departments.AnyAsync(item => item.Id == "dept-it-che", cancellationToken))
        {
            db.Departments.Add(new Department
            {
                Id = "dept-it-che",
                Name = "IT Department",
                Code = "IT",
                PlantId = "plant-chennai",
                HeadName = "V. Ramanathan"
            });
        }

        if (seedDemoUsers)
        {
            var demoUsers = new[]
            {
                new User
                {
                    Id = "usr-admin",
                    EmployeeId = "USR-ADMIN",
                    Email = "admin@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
                    FullName = "Siddharth Varma (Admin)",
                    Role = "Admin",
                    IsActive = true,
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-itadmin",
                    EmployeeId = "USR-ITADMIN",
                    Email = "it.admin@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("itadmin123"),
                    FullName = "Vikramaditya Rao",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-itmanager",
                    EmployeeId = "USR-ITMANAGER",
                    Email = "it.manager@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("itmanager123"),
                    FullName = "Aarav Menon",
                    Role = "IT Manager",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-itsupervisor",
                    EmployeeId = "USR-ITSUPERVISOR",
                    Email = "it.supervisor@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("itsupervisor123"),
                    FullName = "Nithin Kumar",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-itengineer",
                    EmployeeId = "USR-ITENGINEER",
                    Email = "it.engineer@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("itengineer123"),
                    FullName = "Karthik Iyer",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-storemanager",
                    EmployeeId = "USR-STOREMANAGER",
                    Email = "store.manager@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("storemanager123"),
                    FullName = "Madhav Krishnan",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-employee",
                    EmployeeId = "EMP-CHE-001",
                    Email = "rahul.sharma@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("employee123"),
                    FullName = "Rahul Sharma",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-auditor",
                    EmployeeId = "USR-APPROVER",
                    Email = "approver@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("approver123"),
                    FullName = "Meenakshi Sundaram",
                    Role = "IT Supporter",
                    IsActive = true,
                    PlantId = PlantScope.PlantId,
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                }
            };
            foreach (var user in demoUsers)
            {
                if (!await db.Users.AnyAsync(
                    item => item.Id == user.Id || item.Email == user.Email,
                    cancellationToken))
                    db.Users.Add(user);
            }

            var existingApprover = await db.Users
                .FirstOrDefaultAsync(item => item.Id == "usr-auditor" || item.Email == "auditor@dixon.demo", cancellationToken);
            if (existingApprover != null)
            {
                existingApprover.Email = "approver@dixon.demo";
                existingApprover.PasswordHash = BCrypt.Net.BCrypt.HashPassword("approver123");
                existingApprover.Role = "IT Supporter";
                existingApprover.IsActive = true;
                existingApprover.PlantId = PlantScope.PlantId;
                existingApprover.UpdatedAt = DateTime.UtcNow;
            }
        }

        if (!await db.AssetCategories.AnyAsync(cancellationToken))
        {
            db.AssetCategories.AddRange(
                new AssetCategory { Id = "cat-laptop", Name = "Laptop", Code = "LAPTOP", Type = "IT", Prefix = "DX-IT", Description = "Enterprise laptops and mobile workstations", Icon = "Laptop" },
                new AssetCategory { Id = "cat-desktop", Name = "Desktop", Code = "DESKTOP", Type = "IT", Prefix = "DX-IT", Description = "Office and manufacturing desktop computers", Icon = "Monitor" },
                new AssetCategory { Id = "cat-server", Name = "Server", Code = "SERVER", Type = "IT", Prefix = "DX-IT", Description = "Rackmount enterprise servers", Icon = "Server" },
                new AssetCategory { Id = "cat-monitor", Name = "Monitor", Code = "MONITOR", Type = "IT", Prefix = "DX-IT", Description = "Professional display panels", Icon = "Tv" },
                new AssetCategory { Id = "cat-network", Name = "Network Equipment", Code = "NETWORK", Type = "Network", Prefix = "DX-NET", Description = "Switches, routers, and access points", Icon = "Network" });
        }

        if (!await db.Locations.AnyAsync(item => item.PlantId == "plant-chennai", cancellationToken))
        {
            db.Locations.AddRange(
                new Location
                {
                    Id = "loc-che-dc",
                    PlantId = "plant-chennai",
                    Building = "Building A (Main Admin)",
                    Floor = "Ground Floor",
                    Room = "Main Data Center",
                    Rack = "Rack DC-01",
                    Description = "Primary plant server room and network core"
                },
                new Location
                {
                    Id = "loc-che-store",
                    PlantId = "plant-chennai",
                    Building = "Building A (Main Admin)",
                    Floor = "Ground Floor",
                    Room = "IT Stores Room 102",
                    Rack = "Bin A-1 to A-6",
                    IsStore = true,
                    Description = "New and unallocated IT assets store"
                });
        }

        if (!await db.Employees.AnyAsync(item => item.PlantId == "plant-chennai", cancellationToken))
        {
            db.Employees.AddRange(
                new Employee
                {
                    Id = "emp-rahul",
                    EmployeeId = "EMP-CHE-001",
                    FullName = "Rahul Sharma",
                    Email = "rahul.sharma@dixon.demo",
                    Department = "IT Department",
                    PlantId = "plant-chennai",
                    Designation = "IT Engineer",
                    Phone = "+91 90000 00001",
                    Status = "Active"
                },
                new Employee
                {
                    Id = "emp-priya",
                    EmployeeId = "EMP-CHE-002",
                    FullName = "Priya Nair",
                    Email = "priya.nair@dixon.demo",
                    Department = "IT Department",
                    PlantId = "plant-chennai",
                    Designation = "IT Support",
                    Phone = "+91 90000 00002",
                    Status = "Active"
                });
        }

        if (!await db.Vendors.AnyAsync(cancellationToken))
        {
            db.Vendors.AddRange(
                new Vendor
                {
                    Id = "ven-dell",
                    Name = "Dell Technologies India",
                    Code = "V-DELL",
                    ContactPerson = "Enterprise Sales",
                    Email = "enterprise.sales@dell-india.demo",
                    Phone = "+91 80 6690 0000",
                    Address = "Bengaluru, India",
                    CategoriesSupplied = "Laptop, Desktop, Server, Monitor",
                    Rating = 4.8m,
                    Status = "Active"
                },
                new Vendor
                {
                    Id = "ven-hp",
                    Name = "HP India Sales Pvt Ltd",
                    Code = "V-HP",
                    ContactPerson = "Corporate Sales",
                    Email = "corporate@hp-india.demo",
                    Phone = "+91 124 456 7000",
                    Address = "Gurugram, India",
                    CategoriesSupplied = "Laptop, Desktop, Printer",
                    Rating = 4.6m,
                    Status = "Active"
                });
        }

        if (!await db.AssetModels.AnyAsync(cancellationToken) &&
            await db.AssetCategories.AnyAsync(item => item.Id == "cat-laptop", cancellationToken) &&
            await db.AssetCategories.AnyAsync(item => item.Id == "cat-desktop", cancellationToken))
        {
            db.AssetModels.AddRange(
                new AssetModel
                {
                    Id = "mod-t14",
                    CategoryId = "cat-laptop",
                    Brand = "Lenovo",
                    ModelName = "ThinkPad T14 Gen 4",
                    Manufacturer = "Lenovo Inc."
                },
                new AssetModel
                {
                    Id = "mod-opt7010",
                    CategoryId = "cat-desktop",
                    Brand = "Dell",
                    ModelName = "OptiPlex 7010",
                    Manufacturer = "Dell Inc."
                });
        }

        if (!await db.SoftwareCategories.AnyAsync(cancellationToken))
        {
            db.SoftwareCategories.AddRange(
                new SoftwareCategory { Id = "scat-productivity", Name = "Productivity", Code = "PRODUCTIVITY", Icon = "Briefcase", CreatedAt = DateTime.UtcNow },
                new SoftwareCategory { Id = "scat-security", Name = "Security", Code = "SECURITY", Icon = "Shield", CreatedAt = DateTime.UtcNow },
                new SoftwareCategory { Id = "scat-development", Name = "Development", Code = "DEVELOPMENT", Icon = "Code", CreatedAt = DateTime.UtcNow });
        }

        await db.SaveChangesAsync(cancellationToken);
        await SyncUsersToEmployeesAsync(db, cancellationToken);
        await MigrateLegacyCategorySpecificationFieldsAsync(db, cancellationToken);
    }

    private static async Task SyncUsersToEmployeesAsync(
        ApplicationDbContext db,
        CancellationToken cancellationToken)
    {
        var employees = await db.Employees.ToListAsync(cancellationToken);
        var employeeById = new Dictionary<string, Employee>(StringComparer.OrdinalIgnoreCase);
        foreach (var employee in employees)
            employeeById.TryAdd(employee.EmployeeId, employee);
        var users = await db.Users
            .AsNoTracking()
            .Select(user => new
            {
                user.EmployeeId,
                user.FullName,
                user.Role,
                user.PlantId,
                user.IsActive,
                Department = user.Department == null ? null : user.Department.Name
            })
            .ToListAsync(cancellationToken);

        foreach (var user in users)
        {
            if (string.IsNullOrWhiteSpace(user.EmployeeId))
                continue;

            var status = user.IsActive ? "Active" : "Inactive";
            if (employeeById.TryGetValue(user.EmployeeId, out var employee))
            {
                if (!string.Equals(employee.Status, status, StringComparison.OrdinalIgnoreCase))
                    employee.Status = status;
                continue;
            }

            employee = new Employee
            {
                Id = $"emp-{Guid.NewGuid():N}",
                EmployeeId = user.EmployeeId,
                FullName = user.FullName,
                Department = user.Department,
                PlantId = user.PlantId ?? PlantScope.PlantId,
                Designation = user.Role,
                Status = status
            };
            db.Employees.Add(employee);
            employeeById.Add(user.EmployeeId, employee);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task EnsureUserManagementSchemaAsync(
        ApplicationDbContext db,
        CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlRawAsync(
            """
            IF COL_LENGTH(N'dbo.users', N'employee_id') IS NULL
                ALTER TABLE dbo.users ADD employee_id nvarchar(50) NULL;
            IF COL_LENGTH(N'dbo.users', N'is_active') IS NULL
                ALTER TABLE dbo.users ADD is_active bit NOT NULL
                    CONSTRAINT DF_users_is_active DEFAULT (1) WITH VALUES;

            IF EXISTS (
                SELECT 1
                FROM sys.columns
                WHERE object_id = OBJECT_ID(N'dbo.users')
                    AND name = N'email'
                    AND is_nullable = 0
            )
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE object_id = OBJECT_ID(N'dbo.users')
                        AND name = N'UQ_users_email'
                )
                    DROP INDEX UQ_users_email ON dbo.users;

                ALTER TABLE dbo.users ALTER COLUMN email nvarchar(200) NULL;
            END;

            IF COL_LENGTH(N'dbo.users', N'employee_id') IS NOT NULL
            BEGIN
                UPDATE user_account
                SET employee_id = employee.employee_id
                FROM dbo.users AS user_account
                INNER JOIN dbo.employees AS employee
                    ON employee.email = user_account.email
                WHERE user_account.employee_id IS NULL
                    AND user_account.email IS NOT NULL;

                UPDATE dbo.users
                SET employee_id = UPPER(CONCAT(N'USR-', REPLACE(id, N'usr-', N'')))
                WHERE employee_id IS NULL OR LTRIM(RTRIM(employee_id)) = N'';

                ALTER TABLE dbo.users ALTER COLUMN employee_id nvarchar(50) NOT NULL;
            END;

            IF EXISTS (
                SELECT 1 FROM sys.indexes
                WHERE object_id = OBJECT_ID(N'dbo.users')
                    AND name = N'UQ_users_email'
                    AND filter_definition IS NULL
            )
                DROP INDEX UQ_users_email ON dbo.users;
            IF NOT EXISTS (
                SELECT 1 FROM sys.indexes
                WHERE object_id = OBJECT_ID(N'dbo.users')
                    AND name = N'UQ_users_email'
                    AND filter_definition IS NOT NULL
            )
                CREATE UNIQUE INDEX UQ_users_email
                    ON dbo.users (email)
                    WHERE email IS NOT NULL;

            IF NOT EXISTS (
                SELECT 1 FROM sys.indexes
                WHERE object_id = OBJECT_ID(N'dbo.users')
                    AND name = N'UQ_users_employee_id'
            )
                CREATE UNIQUE INDEX UQ_users_employee_id
                    ON dbo.users (employee_id);

            IF OBJECT_ID(N'dbo.user_asset_categories', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.user_asset_categories
                (
                    user_id nvarchar(50) NOT NULL,
                    category_id nvarchar(50) NOT NULL,
                    created_at datetime2(0) NOT NULL
                        CONSTRAINT DF_user_asset_categories_created_at DEFAULT (SYSUTCDATETIME()),
                    CONSTRAINT PK_user_asset_categories PRIMARY KEY (user_id, category_id),
                    CONSTRAINT FK_user_asset_categories_user FOREIGN KEY (user_id)
                        REFERENCES dbo.users (id) ON DELETE CASCADE,
                    CONSTRAINT FK_user_asset_categories_category FOREIGN KEY (category_id)
                        REFERENCES dbo.asset_categories (id) ON DELETE CASCADE
                );
                CREATE INDEX IX_user_asset_categories_category_id
                    ON dbo.user_asset_categories (category_id);
            END;
            """,
            cancellationToken);
    }

    private static async Task MigrateLegacyCategorySpecificationFieldsAsync(
        ApplicationDbContext db,
        CancellationToken cancellationToken)
    {
        var executionStrategy = db.Database.CreateExecutionStrategy();
        await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable, cancellationToken);
            if (await db.CategoryTechnicalSpecificationFields.AnyAsync(cancellationToken))
            {
                await transaction.CommitAsync(cancellationToken);
                return;
            }

            var categories = await db.AssetCategories
                .AsNoTracking()
                .Select(category => category.Id)
                .ToListAsync(cancellationToken);
            var fields = await db.TechnicalSpecificationFields
                .AsNoTracking()
                .ToListAsync(cancellationToken);
            var now = DateTime.UtcNow;
            db.CategoryTechnicalSpecificationFields.AddRange(
                from categoryId in categories
                from field in fields
                select new CategoryTechnicalSpecificationField
                {
                    CategoryId = categoryId,
                    FieldId = field.Id,
                    Label = field.Label,
                    FieldType = field.FieldType,
                    OptionsJson = field.OptionsJson,
                    IsRequired = field.IsRequired,
                    ValidationRulesJson = field.ValidationRulesJson,
                    DisplayOrder = field.DisplayOrder,
                    IsEnabled = field.IsEnabled,
                    IsDeleted = field.IsDeleted,
                    CreatedAt = now,
                    UpdatedAt = now
                });
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
    }

    private static async Task MigrateLegacySpecificationValuesAsync(
        ApplicationDbContext db,
        CancellationToken cancellationToken)
    {
        var executionStrategy = db.Database.CreateExecutionStrategy();
        await executionStrategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable, cancellationToken);
            if (await db.TechnicalSpecificationFields.AnyAsync(cancellationToken))
            {
                await transaction.CommitAsync(cancellationToken);
                return;
            }

            var metadataProperties = typeof(AssetSpecification)
                .GetProperties(BindingFlags.Instance | BindingFlags.Public)
                .Where(property =>
                    property.Name != nameof(AssetSpecification.Id) &&
                    property.Name != nameof(AssetSpecification.AssetId) &&
                    property.Name != nameof(AssetSpecification.CustomSpecsJson) &&
                    (property.PropertyType == typeof(string) ||
                        Nullable.GetUnderlyingType(property.PropertyType) is not null))
                .OrderBy(property => property.Name, StringComparer.Ordinal)
                .ToArray();
            var existingSpecifications = await db.AssetSpecifications.ToListAsync(cancellationToken);
            var now = DateTime.UtcNow;
            var migratedFields = new List<(TechnicalSpecificationField Field, PropertyInfo Property)>();
            foreach (var property in metadataProperties)
            {
                var values = existingSpecifications
                    .Select(specification => property.GetValue(specification))
                    .Where(value => value is not null && (value is not string text || !string.IsNullOrWhiteSpace(text)))
                    .ToArray();
                if (values.Length == 0)
                    continue;

                var propertyType = Nullable.GetUnderlyingType(property.PropertyType) ?? property.PropertyType;
                var fieldType = propertyType == typeof(string) ? "Text" : "Number";
                var label = Regex.Replace(property.Name, "([a-z0-9])([A-Z])", "$1 $2");
                var field = new TechnicalSpecificationField
                {
                    Id = $"tsf-legacy-{Guid.NewGuid():N}",
                    FieldKey = $"legacy_{JsonNamingPolicy.SnakeCaseLower.ConvertName(property.Name)}",
                    Label = label,
                    FieldType = fieldType,
                    DisplayOrder = migratedFields.Count,
                    IsEnabled = true,
                    CreatedAt = now,
                    UpdatedAt = now
                };
                migratedFields.Add((field, property));
            }

            if (migratedFields.Count > 0)
            {
                foreach (var specification in existingSpecifications)
                {
                    var values = ParseExistingValues(specification.CustomSpecsJson);
                    var changed = false;
                    foreach (var (field, property) in migratedFields)
                    {
                        var value = property.GetValue(specification);
                        if (value is null || value is string text && string.IsNullOrWhiteSpace(text))
                            continue;
                        changed |= values.TryAdd(field.FieldKey, JsonSerializer.SerializeToElement(value));
                    }

                    if (changed)
                        specification.CustomSpecsJson = JsonSerializer.Serialize(values);
                }

                db.TechnicalSpecificationFields.AddRange(migratedFields.Select(item => item.Field));
                await db.SaveChangesAsync(cancellationToken);
            }

            await transaction.CommitAsync(cancellationToken);
        });
    }

    private static Dictionary<string, JsonElement> ParseExistingValues(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return new Dictionary<string, JsonElement>(StringComparer.Ordinal);

        using var document = JsonDocument.Parse(json);
        if (document.RootElement.ValueKind != JsonValueKind.Object)
            throw new InvalidOperationException("An asset's existing technical specifications are not a JSON object.");

        return document.RootElement.EnumerateObject()
            .ToDictionary(property => property.Name, property => property.Value.Clone(), StringComparer.Ordinal);
    }
}
