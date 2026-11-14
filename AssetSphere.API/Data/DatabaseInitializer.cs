using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Data;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(
        ApplicationDbContext db,
        bool seedDemoUsers,
        string legacyDatabasePath,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        var hasExistingSchema = await db.Database.CanConnectAsync(cancellationToken) &&
            await db.Database.SqlQueryRaw<int>(
                "SELECT CASE WHEN OBJECT_ID(N'dbo.plants', N'U') IS NULL THEN 0 ELSE 1 END AS [Value]")
                .SingleAsync(cancellationToken) == 1;
        if (!hasExistingSchema)
            await db.Database.MigrateAsync(cancellationToken);

        await SqliteDataImporter.ImportIfNeededAsync(db, legacyDatabasePath, logger, cancellationToken);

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
                    Email = "admin@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
                    FullName = "Siddharth Varma (Super Admin)",
                    Role = "Super Admin",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-itadmin",
                    Email = "it.admin@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("itadmin123"),
                    FullName = "Vikramaditya Rao",
                    Role = "IT Administrator",
                    PlantId = "plant-chennai",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "usr-auditor",
                    Email = "auditor@dixon.demo",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("auditor123"),
                    FullName = "Meenakshi Sundaram",
                    Role = "Auditor",
                    DepartmentId = "dept-it-che",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                }
            };
            foreach (var user in demoUsers)
            {
                if (!await db.Users.AnyAsync(item => item.Email == user.Email, cancellationToken))
                    db.Users.Add(user);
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
                    Designation = "IT Administrator",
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
                    Manufacturer = "Lenovo Inc.",
                    DefaultSpecsJson = """{"processor":"Intel Core i7","ram":"16GB","storage":"512GB SSD","os":"Windows 11 Pro"}"""
                },
                new AssetModel
                {
                    Id = "mod-opt7010",
                    CategoryId = "cat-desktop",
                    Brand = "Dell",
                    ModelName = "OptiPlex 7010",
                    Manufacturer = "Dell Inc.",
                    DefaultSpecsJson = """{"processor":"Intel Core i5","ram":"16GB","storage":"512GB SSD","os":"Windows 11 Pro"}"""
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
    }
}
