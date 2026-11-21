using System.Net.Mail;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/meta")]
public sealed class MetaController(
    ApplicationDbContext db,
    IActivityService activity) : ControllerBase
{
    [HttpGet("plants")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPlants(CancellationToken cancellationToken)
    {
        var plants = await db.Plants
            .Where(plant => plant.Id == PlantScope.PlantId)
            .OrderBy(plant => plant.Name)
            .Select(plant => new
            {
                plant.Id,
                plant.Code,
                plant.Name,
                plant.Address,
                plant.City,
                plant.State,
                plant.ContactPerson,
                plant.Phone,
                total_assets = db.Assets.Count(asset => asset.PlantId == plant.Id && !asset.IsDeleted),
                available_assets = db.Assets.Count(asset => asset.PlantId == plant.Id && asset.Status == "Available" && !asset.IsDeleted)
            })
            .ToListAsync(cancellationToken);
        return Ok(new { plants });
    }

    [HttpGet("departments")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDepartments(CancellationToken cancellationToken)
    {
        var departments = await db.Departments
            .Where(department => department.PlantId == PlantScope.PlantId)
            .OrderBy(department => department.Name)
            .Select(department => new
            {
                department.Id,
                department.Name,
                department.Code,
                department.PlantId,
                department.HeadName,
                plant_name = department.Plant == null ? null : department.Plant.Name
            })
            .ToListAsync(cancellationToken);
        return Ok(new { departments });
    }

    [HttpGet("locations")]
    [AllowAnonymous]
    public async Task<IActionResult> GetLocations(CancellationToken cancellationToken)
    {
        var locations = await db.Locations
            .Where(location => location.PlantId == PlantScope.PlantId)
            .OrderBy(location => location.Plant.Name)
            .ThenBy(location => location.Building)
            .ThenBy(location => location.Floor)
            .ThenBy(location => location.Room)
            .Select(location => new
            {
                location.Id,
                location.PlantId,
                location.Building,
                location.Floor,
                location.Room,
                location.Rack,
                location.IsStore,
                location.Description,
                plant_name = location.Plant.Name
            })
            .ToListAsync(cancellationToken);
        return Ok(new { locations });
    }

    [HttpPost("locations")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    public async Task<IActionResult> CreateLocation([FromBody] LocationRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.PlantId) ||
            string.IsNullOrWhiteSpace(request.Building) ||
            string.IsNullOrWhiteSpace(request.Floor) ||
            string.IsNullOrWhiteSpace(request.Room))
        {
            return BadRequest(new { error = "Plant, building, floor, and room are required" });
        }
        if (!request.PlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Only Chennai Plant is available in this system." });
        }

        var location = new Location
        {
            Id = $"loc-{Guid.NewGuid():N}",
            PlantId = PlantScope.PlantId,
            Building = request.Building.Trim(),
            Floor = request.Floor.Trim(),
            Room = request.Room.Trim(),
            Rack = request.Rack,
            IsStore = request.IsStore,
            Description = request.Description ?? string.Empty
        };
        db.Locations.Add(location);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("LOCATION_CREATED", "Location", location.Id, $"{location.Building} - {location.Room}", "New Chennai location created", cancellationToken);

        return StatusCode(StatusCodes.Status201Created, new
        {
            location = new
            {
                location.Id,
                location.PlantId,
                location.Building,
                location.Floor,
                location.Room,
                location.Rack,
                location.IsStore,
                location.Description,
                plant_name = "Chennai Plant"
            }
        });
    }

    [HttpGet("categories")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var categories = await db.AssetCategories
            .OrderBy(category => category.Type)
            .ThenBy(category => category.Name)
            .Select(category => new
            {
                category.Id,
                category.Name,
                category.Code,
                category.Type,
                category.Prefix,
                category.Description,
                category.Icon,
                total_assets = db.Assets.Count(asset => asset.CategoryId == category.Id && asset.PlantId == PlantScope.PlantId && !asset.IsDeleted),
                available_assets = db.Assets.Count(asset => asset.CategoryId == category.Id && asset.PlantId == PlantScope.PlantId && asset.Status == "Available" && !asset.IsDeleted)
            })
            .ToListAsync(cancellationToken);
        return Ok(new { categories });
    }

    [HttpPost("categories")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    public async Task<IActionResult> CreateCategory([FromBody] CategoryRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.Code) ||
            string.IsNullOrWhiteSpace(request.Type) ||
            string.IsNullOrWhiteSpace(request.Prefix))
        {
            return BadRequest(new { error = "Name, code, type, and prefix are required" });
        }

        var category = new AssetCategory
        {
            Id = $"cat-{new string(request.Code.ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray())}",
            Name = request.Name.Trim(),
            Code = request.Code.Trim().ToUpperInvariant(),
            Type = request.Type.Trim(),
            Prefix = request.Prefix.Trim().ToUpperInvariant(),
            Description = request.Description ?? string.Empty,
            Icon = request.Icon ?? "Box"
        };
        db.AssetCategories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("CATEGORY_CREATED", "Category", category.Id, category.Name, $"New category created: {category.Name} [{category.Prefix}]", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { category });
    }

    [HttpGet("models")]
    [AllowAnonymous]
    public async Task<IActionResult> GetModels([FromQuery(Name = "category_id")] string? categoryId, CancellationToken cancellationToken)
    {
        var query = db.AssetModels.AsQueryable();
        if (!string.IsNullOrWhiteSpace(categoryId))
        {
            query = query.Where(model => model.CategoryId == categoryId);
        }
        var models = await query
            .OrderBy(model => model.Brand)
            .ThenBy(model => model.ModelName)
            .Select(model => new
            {
                model.Id,
                model.CategoryId,
                model.Brand,
                model.ModelName,
                model.Manufacturer,
                model.DefaultSpecsJson,
                category_name = model.Category.Name
            })
            .ToListAsync(cancellationToken);
        return Ok(new { models });
    }

    [HttpGet("employees")]
    [AllowAnonymous]
    public async Task<IActionResult> GetEmployees(CancellationToken cancellationToken)
    {
        var employees = await db.Employees
            .Where(employee => employee.Status == "Active" && employee.PlantId == PlantScope.PlantId)
            .OrderBy(employee => employee.FullName)
            .Select(employee => new
            {
                employee.Id,
                employee.EmployeeId,
                employee.FullName,
                employee.Email,
                employee.Department,
                employee.PlantId,
                employee.Designation,
                employee.Phone,
                employee.Status,
                plant_name = employee.Plant.Name,
                assigned_asset_count = db.Assets.Count(asset => asset.AssignedToEmployeeId == employee.Id && !asset.IsDeleted)
            })
            .ToListAsync(cancellationToken);
        return Ok(new { employees });
    }

    [HttpPost("employees")]
    [Authorize(Roles = "Super Admin,IT Administrator")]
    public async Task<IActionResult> CreateEmployee([FromBody] EmployeeRequest request, CancellationToken cancellationToken)
    {
        var employeeId = request.EmployeeId?.Trim().ToUpperInvariant();
        var normalizedEmployeeId = employeeId?.ToLowerInvariant();
        var fullName = request.FullName?.Trim();
        var email = request.Email?.Trim().ToLowerInvariant();
        var department = request.Department?.Trim();
        var designation = request.Designation?.Trim();
        var phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();

        if (string.IsNullOrWhiteSpace(employeeId) ||
            string.IsNullOrWhiteSpace(fullName) ||
            string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(department) ||
            string.IsNullOrWhiteSpace(designation))
        {
            return BadRequest(new { error = "Employee ID, name, email, department, and designation are required." });
        }

        if (employeeId.Length > 50 || fullName.Length > 150 || email.Length > 200 ||
            department.Length > 150 || designation.Length > 150 || (phone?.Length ?? 0) > 50)
        {
            return BadRequest(new { error = "One or more employee fields exceed the maximum allowed length." });
        }

        if (!MailAddress.TryCreate(email, out var mailAddress) ||
            !mailAddress.Address.Equals(email, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { error = "Enter a valid email address." });
        }

        var employeeExists = await db.Employees.AnyAsync(employee =>
            employee.EmployeeId.ToLower() == normalizedEmployeeId ||
            employee.Email.ToLower() == email, cancellationToken);
        if (employeeExists)
        {
            return Conflict(new { error = "An employee with this ID or email already exists." });
        }

        var employee = new Employee
        {
            Id = $"emp-{Guid.NewGuid():N}",
            EmployeeId = employeeId,
            FullName = fullName,
            Email = email,
            Department = department,
            PlantId = PlantScope.PlantId,
            Designation = designation,
            Phone = phone,
            Status = "Active"
        };
        db.Employees.Add(employee);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("EMPLOYEE_CREATED", "Employee", employee.Id, employee.FullName, $"Employee {employee.EmployeeId} added to the directory", cancellationToken);

        return StatusCode(StatusCodes.Status201Created, new
        {
            employee = new
            {
                employee.Id,
                employee.EmployeeId,
                employee.FullName,
                employee.Email,
                employee.Department,
                employee.PlantId,
                employee.Designation,
                employee.Phone,
                employee.Status,
                plant_name = "Chennai Plant",
                assigned_asset_count = 0
            }
        });
    }

    [HttpGet("vendors")]
    [AllowAnonymous]
    public async Task<IActionResult> GetVendors(CancellationToken cancellationToken)
    {
        var vendors = await db.Vendors
            .OrderBy(vendor => vendor.Name)
            .Select(vendor => new
            {
                vendor.Id,
                vendor.Name,
                vendor.Code,
                vendor.ContactPerson,
                vendor.Email,
                vendor.Phone,
                vendor.Address,
                vendor.CategoriesSupplied,
                vendor.Rating,
                vendor.Status,
                supplied_assets_count = db.Assets.Count(asset => asset.VendorId == vendor.Id && asset.PlantId == PlantScope.PlantId && !asset.IsDeleted),
                total_purchase_orders = db.PurchaseOrders.Count(order => order.VendorId == vendor.Id && order.PlantId == PlantScope.PlantId)
            })
            .ToListAsync(cancellationToken);
        return Ok(new { vendors });
    }

    [HttpPost("vendors")]
    [Authorize(Roles = "Super Admin,IT Administrator,Store Manager")]
    public async Task<IActionResult> CreateVendor([FromBody] VendorRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Code))
        {
            return BadRequest(new { error = "Name and code are required" });
        }

        var vendor = new Vendor
        {
            Id = $"ven-{new string(request.Code.ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray())}",
            Name = request.Name.Trim(),
            Code = request.Code.Trim().ToUpperInvariant(),
            ContactPerson = request.ContactPerson ?? string.Empty,
            Email = request.Email ?? string.Empty,
            Phone = request.Phone ?? string.Empty,
            Address = request.Address ?? string.Empty,
            CategoriesSupplied = request.CategoriesSupplied ?? string.Empty,
            Rating = 5.0m,
            Status = "Active"
        };
        db.Vendors.Add(vendor);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("VENDOR_CREATED", "Vendor", vendor.Id, vendor.Name, $"Vendor {vendor.Name} registered", cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { vendor });
    }

    private async Task LogAsync(string action, string type, string id, string reference, string remarks, CancellationToken cancellationToken)
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        await activity.LogAsync(
            userId,
            User.Identity?.Name ?? userId,
            action,
            type,
            id,
            reference,
            remarks: remarks,
            cancellationToken: cancellationToken);
    }

    public sealed record LocationRequest(
        string? PlantId,
        string? Building,
        string? Floor,
        string? Room,
        string? Rack,
        bool IsStore,
        string? Description);

    public sealed record CategoryRequest(
        string? Name,
        string? Code,
        string? Type,
        string? Prefix,
        string? Description,
        string? Icon);

    public sealed record EmployeeRequest(
        string? EmployeeId,
        string? FullName,
        string? Email,
        string? Department,
        string? Designation,
        string? Phone);

    public sealed record VendorRequest(
        string? Name,
        string? Code,
        string? ContactPerson,
        string? Email,
        string? Phone,
        string? Address,
        string? CategoriesSupplied);
}
