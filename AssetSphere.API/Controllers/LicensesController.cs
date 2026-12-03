using System.Globalization;
using System.Security.Claims;
using System.Text;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/licenses")]
[Authorize]
public sealed class LicensesController(
    ApplicationDbContext db,
    IActivityService activity) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var licenses = await db.SoftwareLicenses
            .Include(item => item.Category)
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId)
            .ToListAsync(cancellationToken);
        var assignments = await db.LicenseAssignments
            .Where(item => item.PlantId == PlantScope.PlantId && item.Status == "Active")
            .ToListAsync(cancellationToken);
        var totalSeats = licenses.Sum(item => item.TotalPurchased);
        var expiredLicenseIds = licenses.Where(item => item.ExpiryDate < today)
            .Select(item => item.Id).ToHashSet(StringComparer.Ordinal);
        var expiredAssigned = assignments.Count(item => expiredLicenseIds.Contains(item.LicenseId));
        var overAssigned = licenses.Count(item => item.AssignedCount > item.TotalPurchased);
        var summary = new
        {
            total_products = licenses.Select(item => item.SoftwareName).Distinct().Count(),
            total_license_records = licenses.Count,
            total_purchased = totalSeats,
            assigned_licenses = licenses.Sum(item => item.AssignedCount),
            available_licenses = licenses.Sum(item => item.AvailableCount),
            expired_licenses = licenses.Count(item => item.ExpiryDate < today || item.Status == "Expired"),
            expiring_soon = licenses.Count(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(30)),
            renewal_pending = licenses.Count(item => item.Status == "Renewal Pending"),
            total_spend = licenses.Sum(item => item.Cost),
            compliance_percentage = totalSeats == 0 ? 100 : Math.Clamp((int)Math.Round(
                (totalSeats - (overAssigned * 5 + expiredAssigned * 2)) * 100d / totalSeats), 0, 100)
        };
        var byCategory = await db.SoftwareCategories
            .Select(category => new
            {
                category.Name,
                category.Code,
                license_count = db.SoftwareLicenses.Count(item =>
                    item.CategoryId == category.Id && !item.IsDeleted && item.PlantId == PlantScope.PlantId),
                total_seats = db.SoftwareLicenses.Where(item =>
                    item.CategoryId == category.Id && !item.IsDeleted && item.PlantId == PlantScope.PlantId)
                    .Sum(item => (int?)item.TotalPurchased) ?? 0,
                assigned_seats = db.SoftwareLicenses.Where(item =>
                    item.CategoryId == category.Id && !item.IsDeleted && item.PlantId == PlantScope.PlantId)
                    .Sum(item => (int?)item.AssignedCount) ?? 0,
                available_seats = db.SoftwareLicenses.Where(item =>
                    item.CategoryId == category.Id && !item.IsDeleted && item.PlantId == PlantScope.PlantId)
                    .Sum(item => (int?)item.AvailableCount) ?? 0
            })
            .Where(item => item.total_seats > 0)
            .OrderByDescending(item => item.total_seats)
            .ToListAsync(cancellationToken);
        var recentActivities = await db.ActivityLogs
            .Where(item => item.EntityType.StartsWith("License") || item.EntityType == "SoftwareLicense")
            .OrderByDescending(item => item.Timestamp)
            .Take(6)
            .Select(item => new
            {
                item.Id,
                item.UserName,
                item.Action,
                item.EntityReference,
                item.Remarks,
                item.Timestamp
            })
            .ToListAsync(cancellationToken);
        var upcomingExpiries = await db.SoftwareLicenses
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId &&
                item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(30))
            .OrderBy(item => item.ExpiryDate)
            .Take(5)
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.Version,
                item.Publisher,
                category_name = item.Category.Name,
                plant_name = item.Plant == null ? null : item.Plant.Name,
                item.ExpiryDate,
                item.Status,
                item.Cost,
                item.AssignedCount,
                days_left = EF.Functions.DateDiffDay(today, item.ExpiryDate!.Value)
            })
            .ToListAsync(cancellationToken);

        return Ok(new
        {
            summary,
            charts = new
            {
                by_category = byCategory,
                assigned_vs_available = new[]
                {
                    new { name = "Assigned", value = summary.assigned_licenses, color = "#3b82f6" },
                    new { name = "Available", value = summary.available_licenses, color = "#10b981" }
                },
                by_department = assignments
                    .GroupBy(item => item.DepartmentId ?? "unassigned")
                    .Select(group => new
                    {
                        name = group.Key == "unassigned" ? "Unassigned / IT Pool" : group.Key,
                        assigned_count = group.Count()
                    })
                    .OrderByDescending(item => item.assigned_count)
                    .Take(6),
                expiry_timeline = licenses.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(180))
                    .GroupBy(item => item.ExpiryDate!.Value.ToString("yyyy-MM", CultureInfo.InvariantCulture))
                    .Select(group => new
                    {
                        month_year = group.Key,
                        count = group.Count(),
                        renewal_cost = group.Sum(item => item.Cost)
                    }).OrderBy(item => item.month_year),
                top_software = licenses.GroupBy(item => new { item.SoftwareName, item.Version, item.Publisher, item.Category.Name })
                    .Select(group => new
                    {
                        software_name = group.Key.SoftwareName,
                        version = group.Key.Version,
                        publisher = group.Key.Publisher,
                        category_name = group.Key.Name,
                        total_seats = group.Sum(item => item.TotalPurchased),
                        assigned_seats = group.Sum(item => item.AssignedCount),
                        available_seats = group.Sum(item => item.AvailableCount)
                    }).OrderByDescending(item => item.assigned_seats).Take(6)
            },
            upcoming_expiries = upcomingExpiries,
            recent_activities = recentActivities
        });
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var categories = await db.SoftwareCategories
            .OrderBy(item => item.Name)
            .Select(item => new
            {
                item.Id,
                item.Name,
                item.Code,
                item.Description,
                item.Icon,
                total_licenses = db.SoftwareLicenses.Count(license =>
                    license.CategoryId == item.Id && license.PlantId == PlantScope.PlantId && !license.IsDeleted),
                total_seats = db.SoftwareLicenses.Where(license =>
                    license.CategoryId == item.Id && license.PlantId == PlantScope.PlantId && !license.IsDeleted)
                    .Sum(license => (int?)license.TotalPurchased) ?? 0,
                assigned_seats = db.SoftwareLicenses.Where(license =>
                    license.CategoryId == item.Id && license.PlantId == PlantScope.PlantId && !license.IsDeleted)
                    .Sum(license => (int?)license.AssignedCount) ?? 0,
                available_seats = db.SoftwareLicenses.Where(license =>
                    license.CategoryId == item.Id && license.PlantId == PlantScope.PlantId && !license.IsDeleted)
                    .Sum(license => (int?)license.AvailableCount) ?? 0
            })
            .ToListAsync(cancellationToken);
        return Ok(new { categories });
    }

    [HttpPost("categories")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateCategory(
        [FromBody] CreateSoftwareCategoryRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Code))
            return BadRequest(new { error = "Name and code are required" });
        var name = request.Name.Trim();
        var code = request.Code.Trim().ToUpperInvariant();
        if (await db.SoftwareCategories.AnyAsync(item => item.Name == name || item.Code == code, cancellationToken))
            return Conflict(new { error = "A category with this name or code already exists" });
        var category = new SoftwareCategory
        {
            Id = $"scat-{Guid.NewGuid():N}",
            Name = name,
            Code = code,
            Description = request.Description,
            Icon = request.Icon ?? "FolderTree",
            CreatedAt = DateTime.UtcNow
        };
        db.SoftwareCategories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Created Software Category", "SoftwareCategory", category.Id, category.Name, cancellationToken);
        return Created($"/api/licenses/categories", new { id = category.Id, message = "Software category created successfully" });
    }

    [HttpGet]
    public async Task<IActionResult> GetLicenses(
        [FromQuery(Name = "category_id")] string? categoryId,
        [FromQuery] string? status,
        [FromQuery(Name = "license_model")] string? licenseModel,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 25,
        CancellationToken cancellationToken = default)
    {
        var query = db.SoftwareLicenses
            .AsNoTracking()
            .Include(item => item.Category)
            .Include(item => item.Plant)
            .Include(item => item.Department)
            .Include(item => item.ResponsibleAdmin)
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId);
        if (categoryId is not null and not "all")
            query = query.Where(item => item.CategoryId == categoryId);
        if (status is not null and not "all")
            query = query.Where(item => item.Status == status);
        if (licenseModel is not null and not "all")
            query = query.Where(item => item.LicenseModel == licenseModel);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(item => item.SoftwareName.Contains(term) ||
                item.LicenseCode.Contains(term) || item.Publisher.Contains(term) ||
                (item.PoNumber != null && item.PoNumber.Contains(term)) ||
                (item.InvoiceNumber != null && item.InvoiceNumber.Contains(term)) ||
                (item.VendorName != null && item.VendorName.Contains(term)));
        }

        var total = await query.CountAsync(cancellationToken);
        var pageNumber = Math.Max(1, page);
        var pageSize = Math.Clamp(limit, 1, 200);
        var licenseRecords = await query.OrderByDescending(item => item.CreatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);
        var licenses = licenseRecords.Select(item => LicenseResponse(item, true)).ToList();
        return Ok(new { licenses, total, page = pageNumber, totalPages = (int)Math.Ceiling(total / (double)pageSize) });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetLicense(string id, CancellationToken cancellationToken)
    {
        var licenseRecord = await db.SoftwareLicenses.AsNoTracking()
            .Include(item => item.Category)
            .Include(item => item.Plant)
            .Include(item => item.Department)
            .Include(item => item.ResponsibleAdmin)
            .FirstOrDefaultAsync(item => item.Id == id && !item.IsDeleted &&
                item.PlantId == PlantScope.PlantId, cancellationToken);
        var license = licenseRecord is null ? null : LicenseResponse(licenseRecord, true);
        if (license is null)
            return NotFound(new { error = "Software license record not found" });
        var assignments = await db.LicenseAssignments.Where(item =>
                item.LicenseId == id && item.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.AssignmentDate)
            .Select(item => new
            {
                item.Id,
                item.LicenseId,
                item.EmployeeId,
                item.AssetId,
                item.PlantId,
                item.DepartmentId,
                item.AssignmentDate,
                item.ExpiryDate,
                item.AssignedByUserId,
                item.Remarks,
                item.Status,
                employee_name = item.Employee == null ? null : item.Employee.FullName,
                employee_code = item.Employee == null ? null : item.Employee.EmployeeId,
                employee_dept = item.Employee == null ? null : item.Employee.Department,
                employee_email = item.Employee == null ? null : item.Employee.Email,
                asset_number = item.Asset == null ? null : item.Asset.AssetNumber,
                asset_name = item.Asset == null ? null : item.Asset.Name,
                asset_brand = item.Asset == null ? null : item.Asset.Brand,
                asset_model = item.Asset == null ? null : item.Asset.Model,
                plant_name = item.Plant.Name,
                assigned_by_name = item.AssignedByUser.FullName
            }).ToListAsync(cancellationToken);
        var renewals = await db.LicenseRenewals.Where(item =>
                item.LicenseId == id && item.License.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.RenewalDate)
            .Select(item => new
            {
                item.Id,
                item.LicenseId,
                item.PreviousExpiryDate,
                item.NewExpiryDate,
                item.RenewalDate,
                item.Cost,
                item.VendorId,
                item.PoNumber,
                item.InvoiceNumber,
                item.RenewalStatus,
                item.RenewedByUserId,
                item.Remarks,
                vendor_name = item.Vendor == null ? null : item.Vendor.Name,
                renewed_by_name = item.RenewedByUser.FullName
            }).ToListAsync(cancellationToken);
        return Ok(new { license, assignments, renewals });
    }

    [HttpGet("{id}/key")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetLicenseKey(string id, CancellationToken cancellationToken)
    {
        var license = await db.SoftwareLicenses
            .Where(item => item.Id == id && !item.IsDeleted && item.PlantId == PlantScope.PlantId)
            .Select(item => new { item.LicenseKey, item.SoftwareName, item.LicenseCode })
            .FirstOrDefaultAsync(cancellationToken);
        if (license is null)
            return NotFound(new { error = "License not found" });
        await LogAsync("Revealed Product Key", "SoftwareLicense", id,
            $"{license.LicenseCode} - {license.SoftwareName}", cancellationToken,
            "Authorized user unmasked sensitive license product key");
        return Ok(new { license_key = license.LicenseKey });
    }

    [HttpPost("import/spreadsheet")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(10_000_000)]
    public async Task<IActionResult> ImportSpreadsheet(
        [FromForm] IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { error = "Choose a non-empty .xlsx spreadsheet to import." });
        if (!Path.GetExtension(file.FileName).Equals(".xlsx", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "Only .xlsx spreadsheets are supported." });

        using var stream = file.OpenReadStream();
        using var workbook = new XLWorkbook(stream);
        var worksheet = workbook.Worksheets.FirstOrDefault();
        if (worksheet is null)
            return BadRequest(new { error = "The spreadsheet does not contain a worksheet." });

        var columns = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var cell in worksheet.Row(1).CellsUsed())
        {
            var header = NormalizeHeader(cell.GetString());
            if (!string.IsNullOrEmpty(header) && !columns.TryAdd(header, cell.Address.ColumnNumber))
                return BadRequest(new { error = $"The spreadsheet contains a duplicate '{cell.GetString()}' column." });
        }

        var requiredHeaders = new[]
        {
            "softwarename", "licensekey", "pono", "totalseats", "usedseats", "expirydate"
        };
        var missingHeaders = requiredHeaders.Where(header => !columns.ContainsKey(header)).ToArray();
        if (missingHeaders.Length > 0)
            return BadRequest(new
            {
                error = $"Missing spreadsheet columns: {string.Join(", ", missingHeaders.Select(FormatHeaderName))}."
            });

        var lastRow = worksheet.LastRowUsed()?.RowNumber() ?? 1;
        if (lastRow < 2)
            return BadRequest(new { error = "The spreadsheet has headers but no license rows." });
        if (lastRow - 1 > 500)
            return BadRequest(new { error = "Import up to 500 license rows at a time." });

        var rows = new List<ImportedLicenseRow>();
        var importKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        for (var rowNumber = 2; rowNumber <= lastRow; rowNumber++)
        {
            var row = worksheet.Row(rowNumber);
            if (!row.CellsUsed().Any())
                continue;

            var softwareName = ReadCellText(row.Cell(columns["softwarename"]));
            if (string.IsNullOrWhiteSpace(softwareName))
                return BadRequest(new { error = $"Row {rowNumber}: Software Name is required." });
            if (softwareName.Length > 250)
                return BadRequest(new { error = $"Row {rowNumber}: Software Name must be 250 characters or fewer." });

            var totalCell = row.Cell(columns["totalseats"]);
            if (!TryReadSeatCount(totalCell, out var totalSeats) || totalSeats < 1)
                return BadRequest(new { error = $"Row {rowNumber}: Total Seats must be a positive whole number." });

            var usedCell = row.Cell(columns["usedseats"]);
            if (!TryReadSeatCount(usedCell, out var usedSeats, allowEmpty: true) ||
                usedSeats < 0 || usedSeats > totalSeats)
                return BadRequest(new { error = $"Row {rowNumber}: Used Seats must be between 0 and Total Seats." });

            DateOnly? expiryDate;
            try
            {
                expiryDate = ReadExpiryDate(row.Cell(columns["expirydate"]));
            }
            catch (FormatException)
            {
                return BadRequest(new { error = $"Row {rowNumber}: Expiry Date must use dd-MM-yyyy or yyyy-MM-dd." });
            }

            var poNumber = ReadCellText(row.Cell(columns["pono"]));
            var licenseKey = ReadCellText(row.Cell(columns["licensekey"]));
            if (poNumber.Length > 50)
                return BadRequest(new { error = $"Row {rowNumber}: PO No must be 50 characters or fewer." });
            if (licenseKey.Length > 500)
                return BadRequest(new { error = $"Row {rowNumber}: License Key must be 500 characters or fewer." });
            var importKey = $"{softwareName.Trim()}\u001f{poNumber}";
            if (!importKeys.Add(importKey))
                return BadRequest(new { error = $"Row {rowNumber}: Software Name and PO No appear more than once in this spreadsheet." });

            rows.Add(new ImportedLicenseRow(
                rowNumber,
                softwareName.Trim(),
                licenseKey,
                string.IsNullOrWhiteSpace(poNumber) ? null : poNumber,
                totalSeats,
                usedSeats,
                expiryDate));
        }

        if (rows.Count == 0)
            return BadRequest(new { error = "The spreadsheet does not contain any license rows." });

        var licenses = await db.SoftwareLicenses
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId)
            .ToListAsync(cancellationToken);
        var groupedExisting = licenses.GroupBy(
            item => $"{item.SoftwareName.Trim()}\u001f{item.PoNumber?.Trim() ?? ""}",
            StringComparer.OrdinalIgnoreCase);
        var existingByImportKey = groupedExisting.ToDictionary(group => group.Key, group => group.ToList(),
            StringComparer.OrdinalIgnoreCase);
        var activeAssignments = await db.LicenseAssignments
            .Where(item => item.PlantId == PlantScope.PlantId && item.Status == "Active")
            .GroupBy(item => item.LicenseId)
            .Select(group => new { LicenseId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.LicenseId, item => item.Count, cancellationToken);

        foreach (var row in rows)
        {
            var key = $"{row.SoftwareName}\u001f{row.PoNumber ?? ""}";
            if (existingByImportKey.TryGetValue(key, out var matches) && matches.Count > 1)
                return BadRequest(new { error = $"Row {row.RowNumber}: Multiple active records already match this Software Name and PO No." });
            if (matches is { Count: 1 } && activeAssignments.GetValueOrDefault(matches[0].Id) > row.UsedSeats)
                return BadRequest(new { error = $"Row {row.RowNumber}: Used Seats cannot be lower than its active employee/device assignments." });
        }

        var category = await db.SoftwareCategories
            .FirstOrDefaultAsync(item => item.Name == "Uncategorized", cancellationToken);
        if (category is null)
        {
            var categoryCode = await db.SoftwareCategories.AnyAsync(
                item => item.Code == "UNCATEGORIZED", cancellationToken)
                ? $"UNCAT-{Guid.NewGuid():N}".Substring(0, 30)
                : "UNCATEGORIZED";
            category = new SoftwareCategory
            {
                Id = $"scat-{Guid.NewGuid():N}",
                Name = "Uncategorized",
                Code = categoryCode,
                Icon = "FolderTree",
                CreatedAt = DateTime.UtcNow
            };
            db.SoftwareCategories.Add(category);
        }

        var latestCode = await db.SoftwareLicenses
            .Where(item => item.LicenseCode.StartsWith("DX-LIC-"))
            .Select(item => item.LicenseCode)
            .ToListAsync(cancellationToken);
        var nextCode = latestCode
            .Select(code => int.TryParse(code.AsSpan("DX-LIC-".Length), out var number) ? number : 0)
            .DefaultIfEmpty()
            .Max();
        var userId = CurrentUserId();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var processed = new List<(SoftwareLicense License, bool Created, ImportedLicenseRow Row)>();

        foreach (var row in rows)
        {
            var key = $"{row.SoftwareName}\u001f{row.PoNumber ?? ""}";
            var license = existingByImportKey.TryGetValue(key, out var matches) && matches.Count == 1
                ? matches[0]
                : null;
            var created = license is null;
            if (license is null)
            {
                license = new SoftwareLicense
                {
                    Id = $"lic-{Guid.NewGuid():N}",
                    LicenseCode = $"DX-LIC-{++nextCode:0000}",
                    SoftwareName = row.SoftwareName,
                    CategoryId = category.Id,
                    Publisher = "Not specified",
                    Version = "Not specified",
                    LicenseType = "Commercial",
                    LicenseModel = row.ExpiryDate.HasValue ? "Subscription" : "Per Seat",
                    LicenseKey = "UNASSIGNED-VOL-KEY",
                    PurchaseDate = today,
                    PlantId = PlantScope.PlantId,
                    ResponsibleAdminId = userId,
                    CreatedAt = DateTime.UtcNow
                };
                db.SoftwareLicenses.Add(license);
                licenses.Add(license);
                existingByImportKey[key] = [license];
            }

            license.SoftwareName = row.SoftwareName;
            license.LicenseKey = string.IsNullOrWhiteSpace(row.LicenseKey)
                ? license.LicenseKey
                : row.LicenseKey;
            license.PoNumber = row.PoNumber;
            license.TotalPurchased = row.TotalSeats;
            license.AssignedCount = row.UsedSeats;
            license.AvailableCount = row.TotalSeats - row.UsedSeats;
            license.ExpiryDate = row.ExpiryDate;
            license.Status = CalculateStatus(row.ExpiryDate);
            license.UpdatedAt = DateTime.UtcNow;
            processed.Add((license, created, row));
        }

        await db.SaveChangesAsync(cancellationToken);
        foreach (var item in processed)
        {
            await LogAsync(
                item.Created ? "Imported Software License" : "Updated Software License from Spreadsheet",
                "SoftwareLicense",
                item.License.Id,
                $"{item.License.LicenseCode} - {item.License.SoftwareName}",
                cancellationToken,
                $"Spreadsheet import: {item.Row.UsedSeats}/{item.Row.TotalSeats} seats; PO {item.Row.PoNumber ?? "not specified"}");
        }

        return Ok(new
        {
            imported = processed.Count,
            created = processed.Count(item => item.Created),
            updated = processed.Count(item => !item.Created),
            message = "Spreadsheet imported. Existing dashboards and unrelated license records were preserved."
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateLicense(
        [FromBody] CreateSoftwareLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.SoftwareName) ||
            string.IsNullOrWhiteSpace(request.CategoryId) ||
            string.IsNullOrWhiteSpace(request.Publisher) ||
            string.IsNullOrWhiteSpace(request.Version))
            return BadRequest(new { error = "Required fields: software_name, category_id, publisher, version, purchase_date" });
        if (!await db.SoftwareCategories.AnyAsync(item => item.Id == request.CategoryId, cancellationToken))
            return BadRequest(new { error = "Software category not found" });

        var total = Math.Max(1, request.TotalPurchased ?? 1);
        var usedSeats = request.UsedSeats ?? 0;
        if (usedSeats < 0 || usedSeats > total)
            return BadRequest(new { error = "Used seats must be between 0 and total purchased seats." });

        var latestCode = await db.SoftwareLicenses
            .Where(item => item.LicenseCode.StartsWith("DX-LIC-"))
            .OrderByDescending(item => item.LicenseCode)
            .Select(item => item.LicenseCode)
            .FirstOrDefaultAsync(cancellationToken);
        var next = latestCode is not null && int.TryParse(latestCode.AsSpan("DX-LIC-".Length), out var number)
            ? number + 1
            : 1;
        var userId = CurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(item => item.Id == userId, cancellationToken);
        if (user is null)
            return Unauthorized(new { error = "Authenticated user not found." });
        var plantId = request.PlantId ?? user.PlantId ?? PlantScope.PlantId;
        EnsureChennaiPlant(plantId);
        var license = new SoftwareLicense
        {
            Id = $"lic-{Guid.NewGuid():N}",
            LicenseCode = $"DX-LIC-{next:0000}",
            SoftwareName = request.SoftwareName.Trim(),
            CategoryId = request.CategoryId,
            Publisher = request.Publisher.Trim(),
            Version = request.Version.Trim(),
            LicenseType = request.LicenseType ?? "Commercial",
            LicenseModel = request.LicenseModel ?? "Per User",
            LicenseKey = request.LicenseKey ?? "UNASSIGNED-VOL-KEY",
            Description = request.Description,
            TotalPurchased = total,
            AssignedCount = usedSeats,
            AvailableCount = total - usedSeats,
            PurchaseDate = request.PurchaseDate ?? DateOnly.FromDateTime(DateTime.UtcNow),
            ActivationDate = request.ActivationDate ?? request.PurchaseDate,
            ExpiryDate = request.ExpiryDate,
            RenewalDate = request.RenewalDate,
            Cost = request.Cost ?? 0,
            VendorId = request.VendorId,
            VendorName = request.VendorName,
            InvoiceNumber = request.InvoiceNumber,
            PoNumber = request.PoNumber,
            PlantId = plantId,
            DepartmentId = request.DepartmentId,
            CostCenter = request.CostCenter,
            ResponsibleAdminId = userId,
            Status = CalculateStatus(request.ExpiryDate),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        db.SoftwareLicenses.Add(license);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Registered Software License", "SoftwareLicense", license.Id,
            $"{license.LicenseCode} - {license.SoftwareName} ({total} seats)", cancellationToken,
            $"Registered {total} seats of {license.SoftwareName} v{license.Version}");
        return Created($"/api/licenses/{license.Id}", new
        {
            id = license.Id,
            license_code = license.LicenseCode,
            message = "Software license registered successfully"
        });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateLicense(
        string id,
        [FromBody] UpdateSoftwareLicenseRequest request,
        CancellationToken cancellationToken)
    {
        var license = await db.SoftwareLicenses.FirstOrDefaultAsync(
            item => item.Id == id && !item.IsDeleted && item.PlantId == PlantScope.PlantId,
            cancellationToken);
        if (license is null)
            return NotFound(new { error = "Software license not found" });
        if (request.SoftwareName is not null) license.SoftwareName = request.SoftwareName.Trim();
        if (request.CategoryId is not null) license.CategoryId = request.CategoryId;
        if (request.Publisher is not null) license.Publisher = request.Publisher.Trim();
        if (request.Version is not null) license.Version = request.Version.Trim();
        if (request.LicenseType is not null) license.LicenseType = request.LicenseType;
        if (request.LicenseModel is not null) license.LicenseModel = request.LicenseModel;
        if (request.LicenseKey is not null) license.LicenseKey = request.LicenseKey;
        if (request.Description is not null) license.Description = request.Description;
        if (request.TotalPurchased.HasValue || request.UsedSeats.HasValue)
        {
            var totalSeats = request.TotalPurchased ?? license.TotalPurchased;
            var usedSeats = request.UsedSeats ?? license.AssignedCount;
            if (totalSeats < 1 || usedSeats < 0 || usedSeats > totalSeats)
                return BadRequest(new { error = "Used seats must be between 0 and total seats." });
            if (request.UsedSeats.HasValue)
            {
                var activeAssignmentCount = await db.LicenseAssignments.CountAsync(item =>
                    item.LicenseId == id && item.PlantId == PlantScope.PlantId && item.Status == "Active",
                    cancellationToken);
                if (usedSeats < activeAssignmentCount)
                    return BadRequest(new { error = "Used seats cannot be lower than active employee/device assignments." });
            }
            license.TotalPurchased = totalSeats;
            license.AssignedCount = usedSeats;
            license.AvailableCount = totalSeats - usedSeats;
        }
        if (request.PurchaseDate.HasValue) license.PurchaseDate = request.PurchaseDate.Value;
        if (request.ActivationDate.HasValue) license.ActivationDate = request.ActivationDate.Value;
        if (request.ExpiryDate.HasValue) license.ExpiryDate = request.ExpiryDate;
        if (request.RenewalDate.HasValue) license.RenewalDate = request.RenewalDate;
        if (request.Cost.HasValue) license.Cost = request.Cost.Value;
        if (request.VendorId is not null) license.VendorId = request.VendorId;
        if (request.VendorName is not null) license.VendorName = request.VendorName;
        if (request.InvoiceNumber is not null) license.InvoiceNumber = request.InvoiceNumber;
        if (request.PoNumber is not null) license.PoNumber = request.PoNumber;
        if (request.DepartmentId is not null) license.DepartmentId = request.DepartmentId;
        if (request.CostCenter is not null) license.CostCenter = request.CostCenter;
        license.Status = request.Status ?? CalculateStatus(license.ExpiryDate);
        license.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Updated Software License", "SoftwareLicense", id,
            $"{license.LicenseCode} - {license.SoftwareName}", cancellationToken);
        return Ok(new { message = "Software license updated successfully" });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ArchiveLicense(string id, CancellationToken cancellationToken)
    {
        var license = await db.SoftwareLicenses.FirstOrDefaultAsync(
            item => item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (license is null)
            return NotFound(new { error = "License record not found" });
        license.IsDeleted = true;
        license.Status = "Archived";
        license.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Archived Software License", "SoftwareLicense", id,
            $"{license.LicenseCode} - {license.SoftwareName}", cancellationToken,
            "License record archived; active assignments retained in audit trail");
        return Ok(new { message = "Software license archived successfully" });
    }

    [HttpGet("assignments/all")]
    public async Task<IActionResult> GetAssignments(
        [FromQuery(Name = "license_id")] string? licenseId,
        [FromQuery(Name = "employee_id")] string? employeeId,
        [FromQuery(Name = "asset_id")] string? assetId,
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var query = db.LicenseAssignments.AsNoTracking()
            .Where(item => item.PlantId == PlantScope.PlantId &&
                item.License.PlantId == PlantScope.PlantId);
        if (!string.IsNullOrWhiteSpace(licenseId)) query = query.Where(item => item.LicenseId == licenseId);
        if (!string.IsNullOrWhiteSpace(employeeId)) query = query.Where(item => item.EmployeeId == employeeId);
        if (!string.IsNullOrWhiteSpace(assetId)) query = query.Where(item => item.AssetId == assetId);
        if (status is not null and not "all") query = query.Where(item => item.Status == status);
        var assignments = await query.OrderByDescending(item => item.AssignmentDate)
            .Select(item => new
            {
                item.Id,
                item.LicenseId,
                item.EmployeeId,
                item.AssetId,
                item.PlantId,
                item.DepartmentId,
                item.AssignmentDate,
                item.ExpiryDate,
                item.AssignedByUserId,
                item.Remarks,
                item.Status,
                item.ReleasedAt,
                item.ReleasedByUserId,
                item.ReleaseRemarks,
                item.License.SoftwareName,
                item.License.LicenseCode,
                item.License.Version,
                item.License.Publisher,
                category_name = item.License.Category.Name,
                employee_name = item.Employee == null ? null : item.Employee.FullName,
                employee_code = item.Employee == null ? null : item.Employee.EmployeeId,
                employee_dept = item.Employee == null ? null : item.Employee.Department,
                employee_email = item.Employee == null ? null : item.Employee.Email,
                asset_number = item.Asset == null ? null : item.Asset.AssetNumber,
                asset_name = item.Asset == null ? null : item.Asset.Name,
                asset_brand = item.Asset == null ? null : item.Asset.Brand,
                asset_model = item.Asset == null ? null : item.Asset.Model,
                plant_name = item.Plant.Name,
                assigned_by_name = item.AssignedByUser.FullName
            }).ToListAsync(cancellationToken);
        return Ok(new { assignments });
    }

    [HttpPost("assignments")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateAssignment(
        [FromBody] CreateLicenseAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.LicenseId) ||
            (string.IsNullOrWhiteSpace(request.EmployeeId) && string.IsNullOrWhiteSpace(request.AssetId)))
            return BadRequest(new { error = "License and either an Employee or a Device (Asset) are required for assignment." });
        var license = await db.SoftwareLicenses.FirstOrDefaultAsync(
            item => item.Id == request.LicenseId && !item.IsDeleted &&
                item.PlantId == PlantScope.PlantId, cancellationToken);
        if (license is null) return NotFound(new { error = "Software license record not found" });
        if (license.AvailableCount <= 0) return Conflict(new { error = $"No available seats remaining for {license.SoftwareName}." });
        var duplicate = await db.LicenseAssignments.AnyAsync(item => item.LicenseId == license.Id &&
            item.Status == "Active" &&
            ((request.EmployeeId != null && item.EmployeeId == request.EmployeeId) ||
             (request.AssetId != null && item.AssetId == request.AssetId)), cancellationToken);
        if (duplicate) return Conflict(new { error = "This employee or device already has an active seat assigned for this software license." });
        var plantId = request.PlantId ?? license.PlantId ?? PlantScope.PlantId;
        EnsureChennaiPlant(plantId);
        var assignment = new LicenseAssignment
        {
            Id = $"lasg-{Guid.NewGuid():N}",
            LicenseId = license.Id,
            EmployeeId = request.EmployeeId,
            AssetId = request.AssetId,
            PlantId = plantId,
            DepartmentId = request.DepartmentId,
            AssignmentDate = request.AssignmentDate ?? DateOnly.FromDateTime(DateTime.UtcNow),
            ExpiryDate = request.ExpiryDate ?? license.ExpiryDate,
            AssignedByUserId = CurrentUserId(),
            Remarks = request.Remarks,
            Status = "Active",
            CreatedAt = DateTime.UtcNow
        };
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.LicenseAssignments.Add(assignment);
        license.AssignedCount++;
        license.AvailableCount--;
        license.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Assigned Software License", "LicenseAssignment", assignment.Id,
            $"{license.LicenseCode} -> Emp: {assignment.EmployeeId ?? "None"} / Asset: {assignment.AssetId ?? "None"}",
            cancellationToken, request.Remarks ?? "Allocated license seat to user/device");
        await transaction.CommitAsync(cancellationToken);
        return Created($"/api/licenses/assignments/{assignment.Id}",
            new { id = assignment.Id, message = "License seat allocated successfully" });
    }

    [HttpPost("assignments/{id}/release")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReleaseAssignment(
        string id,
        [FromBody] ReleaseLicenseAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        var assignment = await db.LicenseAssignments
            .Include(item => item.License)
            .FirstOrDefaultAsync(item => item.Id == id &&
                item.PlantId == PlantScope.PlantId &&
                item.License.PlantId == PlantScope.PlantId, cancellationToken);
        if (assignment is null) return NotFound(new { error = "Assignment record not found" });
        if (assignment.Status != "Active") return Conflict(new { error = $"Assignment is already {assignment.Status}" });
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        assignment.Status = "Released";
        assignment.ReleasedAt = DateTime.UtcNow;
        assignment.ReleasedByUserId = CurrentUserId();
        assignment.ReleaseRemarks = request.ReleaseRemarks ?? "License seat returned to inventory";
        assignment.License.AssignedCount = Math.Max(0, assignment.License.AssignedCount - 1);
        assignment.License.AvailableCount = Math.Min(assignment.License.TotalPurchased, assignment.License.AvailableCount + 1);
        assignment.License.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Released Software License", "LicenseAssignment", id,
            $"Released seat for License ID {assignment.LicenseId}", cancellationToken, assignment.ReleaseRemarks);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { message = "License seat released and returned to available inventory" });
    }

    [HttpPost("assignments/{id}/reassign")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Reassign(
        string id,
        [FromBody] ReassignLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.NewEmployeeId) && string.IsNullOrWhiteSpace(request.NewAssetId))
            return BadRequest(new { error = "Target employee or device is required for reassignment" });
        var previous = await db.LicenseAssignments.FirstOrDefaultAsync(
            item => item.Id == id && item.Status == "Active" &&
                item.PlantId == PlantScope.PlantId &&
                item.License.PlantId == PlantScope.PlantId, cancellationToken);
        if (previous is null) return NotFound(new { error = "Active assignment not found" });
        var nextAssignment = new LicenseAssignment
        {
            Id = $"lasg-{Guid.NewGuid():N}",
            LicenseId = previous.LicenseId,
            EmployeeId = request.NewEmployeeId,
            AssetId = request.NewAssetId,
            PlantId = previous.PlantId,
            DepartmentId = previous.DepartmentId,
            AssignmentDate = DateOnly.FromDateTime(DateTime.UtcNow),
            ExpiryDate = previous.ExpiryDate,
            AssignedByUserId = CurrentUserId(),
            Remarks = request.ReassignRemarks ?? "Reassigned from previous user/device",
            Status = "Active",
            CreatedAt = DateTime.UtcNow
        };
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        previous.Status = "Reassigned";
        previous.ReleasedAt = DateTime.UtcNow;
        previous.ReleasedByUserId = CurrentUserId();
        previous.ReleaseRemarks = $"Reassigned: {request.ReassignRemarks ?? "License transfer"}";
        db.LicenseAssignments.Add(nextAssignment);
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Reassigned Software License", "LicenseAssignment", nextAssignment.Id,
            $"Reassigned License {previous.LicenseId} to Emp: {nextAssignment.EmployeeId ?? "None"} / Asset: {nextAssignment.AssetId ?? "None"}",
            cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { id = nextAssignment.Id, message = "License successfully reassigned" });
    }

    [HttpGet("renewals/list")]
    public async Task<IActionResult> GetRenewals(
        [FromQuery] string? filter,
        CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var query = db.SoftwareLicenses.AsNoTracking()
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId);
        if (filter == "pending")
        {
            query = query.Where(item => item.Status == "Renewal Pending");
        }
        else
        {
            query = query.Where(item => item.ExpiryDate != null);
            query = filter switch
            {
                "expired" => query.Where(item => item.ExpiryDate < today),
                "7days" => query.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(7)),
                "15days" => query.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(15)),
                "30days" => query.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(30)),
                "60days" => query.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(60)),
                "active" => query.Where(item => item.ExpiryDate > today.AddDays(60)),
                _ => query
            };
        }
        var items = await query.OrderBy(item => item.ExpiryDate)
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.CategoryId,
                category_name = item.Category.Name,
                item.PlantId,
                plant_name = item.Plant == null ? null : item.Plant.Name,
                item.ExpiryDate,
                days_remaining = EF.Functions.DateDiffDay(today, item.ExpiryDate!.Value),
                past_renewals_count = db.LicenseRenewals.Count(renewal => renewal.LicenseId == item.Id),
                renewal_approval = db.LicenseRenewalApprovalRequests
                    .Where(approval => approval.LicenseId == item.Id && approval.ExpiryDate == item.ExpiryDate)
                    .Select(approval => new
                    {
                        id = approval.Id,
                        status = approval.Status,
                        approval.DecisionRemarks
                    })
                    .FirstOrDefault(),
                item.Status,
                item.Cost,
                item.AssignedCount
            }).ToListAsync(cancellationToken);
        return Ok(new { items });
    }

    [HttpPost("{id}/renew")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Renew(
        string id,
        [FromBody] RenewLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (!request.NewExpiryDate.HasValue)
            return BadRequest(new { error = "New expiry date is required for license renewal" });
        var license = await db.SoftwareLicenses.Include(item => item.LicenseAssignments)
            .FirstOrDefaultAsync(item => item.Id == id && !item.IsDeleted &&
                item.PlantId == PlantScope.PlantId, cancellationToken);
        if (license is null) return NotFound(new { error = "Software license record not found" });
        var renewalDate = DateOnly.FromDateTime(DateTime.UtcNow);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        LicenseRenewalApprovalRequest? approval = null;
        if (license.ExpiryDate is { } currentExpiry &&
            currentExpiry >= renewalDate &&
            currentExpiry <= renewalDate.AddDays(30))
        {
            approval = await db.LicenseRenewalApprovalRequests.FirstOrDefaultAsync(
                item => item.LicenseId == id && item.ExpiryDate == currentExpiry,
                cancellationToken);
            if (approval?.Status != "Approved")
                return Conflict(new { error = "This license renewal requires IT Support approval before it can be executed." });
        }

        var renewal = new LicenseRenewal
        {
            Id = $"rnw-{Guid.NewGuid():N}",
            LicenseId = id,
            PreviousExpiryDate = license.ExpiryDate,
            NewExpiryDate = request.NewExpiryDate.Value,
            RenewalDate = renewalDate,
            Cost = request.Cost ?? 0,
            VendorId = request.VendorId ?? license.VendorId,
            PoNumber = request.PoNumber ?? license.PoNumber,
            InvoiceNumber = request.InvoiceNumber ?? license.InvoiceNumber,
            RenewalStatus = "Completed",
            RenewedByUserId = CurrentUserId(),
            Remarks = request.Remarks ?? "Authorized license renewal executed",
            CreatedAt = DateTime.UtcNow
        };
        db.LicenseRenewals.Add(renewal);
        license.ExpiryDate = renewal.NewExpiryDate;
        license.RenewalDate = renewalDate;
        license.Status = "Active";
        license.Cost += renewal.Cost;
        license.PoNumber = request.PoNumber ?? license.PoNumber;
        license.InvoiceNumber = request.InvoiceNumber ?? license.InvoiceNumber;
        license.UpdatedAt = DateTime.UtcNow;
        if (approval is not null)
            approval.Status = "Completed";
        foreach (var assignment in license.LicenseAssignments.Where(item => item.Status == "Active"))
            assignment.ExpiryDate = renewal.NewExpiryDate;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync("Renewed Software License", "LicenseRenewal", renewal.Id,
            $"{license.LicenseCode} - {license.SoftwareName} extended to {renewal.NewExpiryDate}",
            cancellationToken, $"Renewed at cost: {renewal.Cost}");
        await activity.NotifyAsync(null, "Software License Renewed",
            $"{license.SoftwareName} ({license.LicenseCode}) has been renewed until {renewal.NewExpiryDate}.",
            "success", "/licenses/inventory", cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { message = "Software license renewed successfully" });
    }

    [HttpPut("renewals/approvals/{approvalId}/review")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReviewRenewalApproval(
        string approvalId,
        [FromBody] ReviewLicenseRenewalApprovalRequest request,
        CancellationToken cancellationToken)
    {
        var decision = request.Decision?.Trim();
        if (decision is not ("Approved" or "Rejected"))
            return BadRequest(new { error = "Decision must be Approved or Rejected." });
        var remarks = request.Remarks?.Trim();
        if (remarks?.Length > 1000)
            return BadRequest(new { error = "Remarks cannot exceed 1000 characters." });

        var approval = await db.LicenseRenewalApprovalRequests
            .Include(item => item.License)
            .FirstOrDefaultAsync(item => item.Id == approvalId &&
                item.License.PlantId == PlantScope.PlantId, cancellationToken);
        if (approval is null)
            return NotFound(new { error = "License renewal approval request not found." });
        if (approval.Status != "Pending")
            return Conflict(new { error = "This renewal approval request has already been reviewed." });

        approval.Status = decision;
        approval.DecisionByUserId = CurrentUserId();
        approval.DecidedAt = DateTime.UtcNow;
        approval.DecisionRemarks = remarks;
        approval.License.Status = decision == "Approved" ? "Renewal Approved" : "Renewal Rejected";
        approval.License.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await LogAsync(
            $"License Renewal {decision}",
            "LicenseRenewalApproval",
            approval.Id,
            $"{approval.License.LicenseCode} - {approval.License.SoftwareName} renewal {decision.ToLowerInvariant()}.",
            cancellationToken,
            approval.DecisionRemarks);
        return Ok(new { id = approval.Id, status = approval.Status });
    }

    [HttpGet("compliance/audit")]
    public async Task<IActionResult> Compliance(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var licenses = db.SoftwareLicenses.AsNoTracking()
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId);
        var overAssigned = await licenses.Where(item => item.AssignedCount > item.TotalPurchased)
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.Version,
                item.TotalPurchased,
                item.AssignedCount,
                excess_seats = item.AssignedCount - item.TotalPurchased,
                plant_name = item.Plant == null ? null : item.Plant.Name
            }).ToListAsync(cancellationToken);
        var expired = await db.LicenseAssignments.AsNoTracking()
            .Where(item => item.Status == "Active" && item.License.ExpiryDate < today && !item.License.IsDeleted &&
                item.PlantId == PlantScope.PlantId && item.License.PlantId == PlantScope.PlantId)
            .Select(item => new
            {
                assignment_id = item.Id,
                item.License.LicenseCode,
                item.License.SoftwareName,
                expiry_date = item.License.ExpiryDate,
                employee_name = item.Employee == null ? null : item.Employee.FullName,
                employee_code = item.Employee == null ? null : item.Employee.EmployeeId,
                asset_number = item.Asset == null ? null : item.Asset.AssetNumber,
                asset_name = item.Asset == null ? null : item.Asset.Name,
                plant_name = item.Plant.Name
            }).ToListAsync(cancellationToken);
        var unused = await licenses.Where(item => item.AssignedCount == 0 && item.TotalPurchased > 0)
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.TotalPurchased,
                item.Cost,
                item.PurchaseDate,
                plant_name = item.Plant == null ? null : item.Plant.Name
            }).ToListAsync(cancellationToken);
        var inactive = await db.LicenseAssignments.AsNoTracking()
            .Where(item => item.Status == "Active" && item.Employee != null &&
                item.Employee.Status != "Active" && !item.License.IsDeleted &&
                item.PlantId == PlantScope.PlantId && item.License.PlantId == PlantScope.PlantId)
            .Select(item => new
            {
                assignment_id = item.Id,
                item.License.LicenseCode,
                item.License.SoftwareName,
                employee_name = item.Employee!.FullName,
                employee_code = item.Employee.EmployeeId,
                employee_status = item.Employee.Status,
                plant_name = item.Plant.Name
            }).ToListAsync(cancellationToken);
        var expiring = await licenses.Where(item => item.ExpiryDate >= today && item.ExpiryDate <= today.AddDays(30))
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.ExpiryDate,
                item.AssignedCount,
                days_remaining = EF.Functions.DateDiffDay(today, item.ExpiryDate!.Value),
                plant_name = item.Plant == null ? null : item.Plant.Name
            }).ToListAsync(cancellationToken);
        var missingDocs = await licenses.Where(item => item.InvoiceNumber == null || item.PoNumber == null || item.Cost <= 0)
            .Select(item => new
            {
                item.Id,
                item.LicenseCode,
                item.SoftwareName,
                item.Publisher,
                plant_name = item.Plant == null ? null : item.Plant.Name
            }).ToListAsync(cancellationToken);
        var findingsCount = overAssigned.Count + expired.Count + unused.Count + inactive.Count + expiring.Count + missingDocs.Count;
        var overallStatus = overAssigned.Count > 0 || expired.Count > 0 ? "Non-Compliant" :
            findingsCount > 0 ? "Warning" : "Compliant";
        return Ok(new
        {
            overall_status = overallStatus,
            summary = new
            {
                total_findings = findingsCount,
                over_assigned_count = overAssigned.Count,
                expired_assigned_count = expired.Count,
                unused_count = unused.Count,
                inactive_employee_count = inactive.Count,
                expiring_soon_count = expiring.Count,
                missing_doc_count = missingDocs.Count
            },
            findings = new
            {
                over_assigned = overAssigned,
                expired_still_assigned = expired,
                unused_licenses = unused,
                inactive_employee_assignments = inactive,
                expiring_soon = expiring,
                missing_documentation = missingDocs
            }
        });
    }

    [HttpGet("requests/list")]
    public async Task<IActionResult> GetRequests(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var query = db.LicenseRequests.AsNoTracking()
            .Where(item => item.PlantId == PlantScope.PlantId);
        if (status is not null and not "all") query = query.Where(item => item.Status == status);
        var requests = await query.OrderByDescending(item => item.CreatedAt)
            .Select(item => new
            {
                item.Id,
                item.RequestNumber,
                item.RequesterUserId,
                item.EmployeeId,
                item.SoftwareName,
                item.CategoryId,
                item.LicenseId,
                item.AssetId,
                item.PlantId,
                item.DepartmentId,
                item.Purpose,
                item.Priority,
                item.Status,
                item.RejectionRemarks,
                item.ApprovedByUserId,
                item.ApprovedAt,
                item.Remarks,
                item.CreatedAt,
                item.UpdatedAt,
                category_name = item.Category == null ? null : item.Category.Name,
                employee_name = item.Employee == null ? null : item.Employee.FullName,
                employee_code = item.Employee == null ? null : item.Employee.EmployeeId,
                asset_number = item.Asset == null ? null : item.Asset.AssetNumber,
                asset_name = item.Asset == null ? null : item.Asset.Name,
                plant_name = item.Plant.Name,
                requester_name = item.RequesterUser.FullName,
                approved_by_name = item.ApprovedByUser == null ? null : item.ApprovedByUser.FullName
            }).ToListAsync(cancellationToken);
        return Ok(new { requests });
    }

    [HttpPost("requests")]
    public async Task<IActionResult> CreateRequest(
        [FromBody] CreateLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.SoftwareName) || string.IsNullOrWhiteSpace(request.Purpose))
            return BadRequest(new { error = "Software name and business purpose are required." });
        var userId = CurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(item => item.Id == userId, cancellationToken);
        if (user is null) return Unauthorized(new { error = "Authenticated user not found." });
        var employeeId = request.EmployeeId;
        var plantId = user.PlantId ?? PlantScope.PlantId;
        EnsureChennaiPlant(plantId);
        var count = await db.LicenseRequests.CountAsync(
            item => item.PlantId == PlantScope.PlantId, cancellationToken);
        var item = new LicenseRequest
        {
            Id = $"sreq-{Guid.NewGuid():N}",
            RequestNumber = $"SLR-{DateTime.UtcNow.Year}-{count + 1:0000}",
            RequesterUserId = userId,
            EmployeeId = employeeId,
            SoftwareName = request.SoftwareName.Trim(),
            CategoryId = request.CategoryId,
            AssetId = request.AssetId,
            PlantId = plantId,
            DepartmentId = user.DepartmentId,
            Purpose = request.Purpose.Trim(),
            Priority = request.Priority ?? "Medium",
            Status = "Requested",
            Remarks = request.Remarks,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        db.LicenseRequests.Add(item);
        await db.SaveChangesAsync(cancellationToken);
        await activity.NotifyAsync(null, "New Software License Requisition",
            $"{user.FullName} submitted a request for {item.SoftwareName} ({item.Priority} priority).",
            "info", "/licenses/requests", cancellationToken);
        await LogAsync("Submitted License Request", "LicenseRequest", item.Id,
            $"{item.RequestNumber} - {item.SoftwareName}", cancellationToken);
        return Created($"/api/licenses/requests/{item.Id}",
            new { id = item.Id, request_number = item.RequestNumber, message = "Software license requisition submitted successfully" });
    }

    [HttpPut("requests/{id}/review")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReviewRequest(
        string id,
        [FromBody] ReviewLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (request.Decision is not ("Approve" or "Reject"))
            return BadRequest(new { error = "Decision must be Approve or Reject" });
        var item = await db.LicenseRequests.FirstOrDefaultAsync(candidate =>
            candidate.Id == id && candidate.PlantId == PlantScope.PlantId, cancellationToken);
        if (item is null) return NotFound(new { error = "Requisition not found" });
        item.Status = request.Decision == "Approve" ? "Approved" : "Rejected";
        item.ApprovedByUserId = CurrentUserId();
        item.ApprovedAt = DateTime.UtcNow;
        item.RejectionRemarks = item.Status == "Rejected" ? request.RejectionRemarks ?? request.Remarks : null;
        item.Remarks = request.Remarks ?? item.Remarks;
        item.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await activity.NotifyAsync(item.RequesterUserId, $"Software License Request {item.Status}",
            $"Your request for {item.SoftwareName} has been {item.Status.ToLowerInvariant()} by IT Management.",
            item.Status == "Approved" ? "success" : "alert", "/licenses/requests", cancellationToken);
        await LogAsync($"{item.Status} License Request", "LicenseRequest", id,
            $"{item.RequestNumber} - {item.SoftwareName}", cancellationToken);
        return Ok(new { message = $"Requisition {item.Status.ToLowerInvariant()} successfully" });
    }

    [HttpPost("requests/{id}/allocate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AllocateRequest(
        string id,
        [FromBody] AllocateLicenseRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.LicenseId))
            return BadRequest(new { error = "License ID is required for allocation" });
        var item = await db.LicenseRequests.FirstOrDefaultAsync(candidate =>
            candidate.Id == id && candidate.PlantId == PlantScope.PlantId, cancellationToken);
        if (item is null) return NotFound(new { error = "Requisition not found" });
        if (item.Status != "Approved") return Conflict(new { error = "Request must be in Approved state to allocate a license" });
        var license = await db.SoftwareLicenses.FirstOrDefaultAsync(
            candidate => candidate.Id == request.LicenseId && !candidate.IsDeleted &&
                candidate.PlantId == PlantScope.PlantId, cancellationToken);
        if (license is null) return NotFound(new { error = "License record not found" });
        if (license.AvailableCount <= 0) return Conflict(new { error = "No available seats remaining in this license record" });
        var assignment = new LicenseAssignment
        {
            Id = $"lasg-{Guid.NewGuid():N}",
            LicenseId = license.Id,
            EmployeeId = item.EmployeeId,
            AssetId = item.AssetId,
            PlantId = item.PlantId,
            DepartmentId = item.DepartmentId,
            AssignmentDate = DateOnly.FromDateTime(DateTime.UtcNow),
            ExpiryDate = license.ExpiryDate,
            AssignedByUserId = CurrentUserId(),
            Remarks = request.Remarks ?? $"Allocated for Requisition {item.RequestNumber}",
            Status = "Active",
            CreatedAt = DateTime.UtcNow
        };
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.LicenseAssignments.Add(assignment);
        license.AssignedCount++;
        license.AvailableCount--;
        license.UpdatedAt = DateTime.UtcNow;
        item.Status = "Allocated";
        item.LicenseId = license.Id;
        item.AllocatedAssignmentId = assignment.Id;
        item.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await activity.NotifyAsync(item.RequesterUserId, "Software License Allocated",
            $"Your license for {item.SoftwareName} ({license.LicenseCode}) is now active and allocated.",
            "success", "/licenses/assignments", cancellationToken);
        await LogAsync("Allocated Requested License", "LicenseRequest", id,
            $"Requisition {item.RequestNumber} -> License {license.LicenseCode}", cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { assignment_id = assignment.Id, message = "License seat successfully allocated to employee/device" });
    }

    [HttpGet("by-asset/{assetId}")]
    public async Task<IActionResult> ByAsset(string assetId, CancellationToken cancellationToken)
    {
        var licenses = await db.LicenseAssignments.AsNoTracking()
            .Where(item => item.AssetId == assetId && item.PlantId == PlantScope.PlantId &&
                item.License.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.AssignmentDate)
            .Select(item => new
            {
                assignment_id = item.Id,
                assignment_date = item.AssignmentDate,
                assignment_expiry = item.ExpiryDate,
                assignment_status = item.Status,
                assignment_remarks = item.Remarks,
                license_id = item.License.Id,
                item.License.LicenseCode,
                item.License.SoftwareName,
                item.License.Version,
                item.License.Publisher,
                item.License.LicenseType,
                item.License.LicenseModel,
                license_key = MaskKey(item.License.LicenseKey),
                license_status = item.License.Status,
                category_name = item.License.Category.Name,
                assigned_by_name = item.AssignedByUser.FullName
            }).ToListAsync(cancellationToken);
        return Ok(new { licenses });
    }

    [HttpGet("by-employee/{employeeId}")]
    public async Task<IActionResult> ByEmployee(string employeeId, CancellationToken cancellationToken)
    {
        var licenses = await db.LicenseAssignments.AsNoTracking()
            .Where(item => item.EmployeeId == employeeId && item.PlantId == PlantScope.PlantId &&
                item.License.PlantId == PlantScope.PlantId)
            .OrderByDescending(item => item.AssignmentDate)
            .Select(item => new
            {
                assignment_id = item.Id,
                assignment_date = item.AssignmentDate,
                assignment_expiry = item.ExpiryDate,
                assignment_status = item.Status,
                assignment_remarks = item.Remarks,
                license_id = item.License.Id,
                item.License.LicenseCode,
                item.License.SoftwareName,
                item.License.Version,
                item.License.Publisher,
                item.License.LicenseType,
                item.License.LicenseModel,
                license_key = MaskKey(item.License.LicenseKey),
                license_status = item.License.Status,
                category_name = item.License.Category.Name,
                asset_number = item.Asset == null ? null : item.Asset.AssetNumber,
                asset_name = item.Asset == null ? null : item.Asset.Name,
                assigned_by_name = item.AssignedByUser.FullName
            }).ToListAsync(cancellationToken);
        return Ok(new { licenses });
    }

    [HttpGet("reports/catalog")]
    public IActionResult GetReportCatalog() => Ok(new
    {
        reports = new[]
        {
            new { id = "license-inventory", name = "Complete Software License Inventory", desc = "Master license register with publisher, version, seat counts, and costs." },
            new { id = "employee-assignments", name = "Employee-wise Software Assignments", desc = "Active software seats mapped to employees and cost centers." },
            new { id = "device-assignments", name = "Device-wise Software Assignments", desc = "Software packages installed and mapped to physical IT assets." },
            new { id = "department-usage", name = "Department-wise License Usage", desc = "Departmental software seat consumption and expenditure." },
            new { id = "expired-licenses", name = "Expired Licenses", desc = "Lapsed software subscriptions and expired maintenance contracts." },
            new { id = "upcoming-expiries", name = "Upcoming License Expiry", desc = "Software licenses due for renewal in 30, 60, or 90 days." },
            new { id = "renewal-history", name = "Renewal History", desc = "Historical license renewal purchase orders, invoices, and extension logs." },
            new { id = "cost-report", name = "License Purchase & Cost Report", desc = "Capital & operational software license expenditures by vendor and publisher." },
            new { id = "compliance-report", name = "License Compliance Audit Report", desc = "Over-assigned seats, expired licenses still in use, and unused software capacity." }
        }
    });

    [HttpGet("reports/data")]
    public async Task<IActionResult> GetReport(
        [FromQuery(Name = "report_id")] string reportId = "license-inventory",
        [FromQuery] string? format = null,
        CancellationToken cancellationToken = default)
    {
        if (reportId == "plant-usage")
            return NotFound(new { error = "Plant-wise reports are not available in the Chennai-only system." });
        var rows = await GetReportRowsAsync(reportId, cancellationToken);
        var columns = rows.Count == 0 ? Array.Empty<string>() :
            rows[0].GetType().GetProperties().Select(property => property.Name).ToArray();
        if (format == "csv")
        {
            var csv = new StringBuilder();
            csv.AppendLine(string.Join(",", columns));
            foreach (var row in rows)
            {
                var values = row.GetType().GetProperties().Select(property =>
                    CsvValue(property.GetValue(row)));
                csv.AppendLine(string.Join(",", values));
            }
            return File(Encoding.UTF8.GetBytes(csv.ToString()), "text/csv",
                $"assetsphere-{reportId}-{DateTime.UtcNow:yyyyMMddHHmmss}.csv");
        }
        return Ok(new
        {
            report_id = reportId,
            generated_at = DateTimeOffset.UtcNow,
            record_count = rows.Count,
            columns,
            data = rows
        });
    }

    [HttpGet("reports/export/excel")]
    public async Task<IActionResult> ExportReport(
        [FromQuery(Name = "report_id")] string reportId = "license-inventory",
        CancellationToken cancellationToken = default)
    {
        if (reportId == "plant-usage")
            return NotFound(new { error = "Plant-wise reports are not available in the Chennai-only system." });
        var rows = await GetReportRowsAsync(reportId, cancellationToken);
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Software Licenses");
        if (rows.Count > 0)
        {
            var properties = rows[0].GetType().GetProperties();
            for (var column = 0; column < properties.Length; column++)
            {
                worksheet.Cell(1, column + 1).Value = properties[column].Name.Replace('_', ' ').ToUpperInvariant();
                for (var row = 0; row < rows.Count; row++)
                    worksheet.Cell(row + 2, column + 1).Value = XLCellValue.FromObject(properties[column].GetValue(rows[row]));
            }
            worksheet.Row(1).Style.Font.Bold = true;
            worksheet.Columns().AdjustToContents();
        }
        await using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return File(stream.ToArray(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            $"assetsphere-{reportId}-{DateTime.UtcNow:yyyyMMddHHmmss}.xlsx");
    }

    private async Task<List<object>> GetReportRowsAsync(
        string reportId,
        CancellationToken cancellationToken)
    {
        var licenses = db.SoftwareLicenses.AsNoTracking()
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId);
        return reportId switch
        {
            "employee-assignments" => await db.LicenseAssignments.Where(item =>
                    item.Status == "Active" && !item.License.IsDeleted &&
                    item.PlantId == PlantScope.PlantId && item.License.PlantId == PlantScope.PlantId)
                .OrderBy(item => item.Employee!.FullName)
                .Select(item => (object)new
                {
                    item.License.LicenseCode,
                    item.License.SoftwareName,
                    item.License.Version,
                    category = item.License.Category.Name,
                    employee_name = item.Employee == null ? null : item.Employee.FullName,
                    employee_code = item.Employee == null ? null : item.Employee.EmployeeId,
                    department = item.Employee == null ? null : item.Employee.Department,
                    plant = item.Plant.Name,
                    item.AssignmentDate,
                    assignment_status = item.Status
                }).ToListAsync(cancellationToken),
            "device-assignments" => await db.LicenseAssignments.Where(item =>
                    item.Status == "Active" && item.AssetId != null && !item.License.IsDeleted &&
                    item.PlantId == PlantScope.PlantId && item.License.PlantId == PlantScope.PlantId)
                .OrderBy(item => item.Asset!.AssetNumber)
                .Select(item => (object)new
                {
                    asset_number = item.Asset!.AssetNumber,
                    device_name = item.Asset.Name,
                    item.Asset.Brand,
                    item.Asset.Model,
                    item.License.LicenseCode,
                    item.License.SoftwareName,
                    item.License.Version,
                    category = item.License.Category.Name,
                    plant = item.Plant.Name,
                    item.AssignmentDate,
                    assignment_status = item.Status
                }).ToListAsync(cancellationToken),
            "department-usage" => await db.LicenseAssignments.Where(item =>
                    item.Status == "Active" && !item.License.IsDeleted &&
                    item.PlantId == PlantScope.PlantId && item.License.PlantId == PlantScope.PlantId)
                .GroupBy(item => item.DepartmentId)
                .Select(group => (object)new
                {
                    department_name = group.Key == null ? "Unassigned / IT Pool" :
                        db.Departments.Where(department => department.Id == group.Key).Select(department => department.Name).FirstOrDefault(),
                    active_assignments = group.Count(),
                    employees_licensed = group.Select(item => item.EmployeeId).Distinct().Count(),
                    distinct_software_used = group.Select(item => item.LicenseId).Distinct().Count()
                }).ToListAsync(cancellationToken),
            "expired-licenses" => await licenses.Where(item => item.ExpiryDate < DateOnly.FromDateTime(DateTime.UtcNow))
                .OrderBy(item => item.ExpiryDate).Select(item => (object)new
                {
                    item.LicenseCode, item.SoftwareName, item.Version, item.Publisher,
                    category = item.Category.Name, plant = item.Plant == null ? null : item.Plant.Name,
                    item.ExpiryDate, item.AssignedCount, item.Cost, item.VendorName
                }).ToListAsync(cancellationToken),
            "upcoming-expiries" => await licenses.Where(item =>
                    item.ExpiryDate >= DateOnly.FromDateTime(DateTime.UtcNow) &&
                    item.ExpiryDate <= DateOnly.FromDateTime(DateTime.UtcNow).AddDays(90))
                .OrderBy(item => item.ExpiryDate).Select(item => (object)new
                {
                    item.LicenseCode, item.SoftwareName, item.Version, item.Publisher,
                    category = item.Category.Name, plant = item.Plant == null ? null : item.Plant.Name,
                    item.ExpiryDate,
                    days_remaining = EF.Functions.DateDiffDay(DateOnly.FromDateTime(DateTime.UtcNow), item.ExpiryDate!.Value),
                    item.AssignedCount, item.Cost, item.Status
                }).ToListAsync(cancellationToken),
            "renewal-history" => await db.LicenseRenewals.Where(item =>
                    item.License.PlantId == PlantScope.PlantId)
                .OrderByDescending(item => item.RenewalDate).Select(item => (object)new
                {
                    item.License.LicenseCode, item.License.SoftwareName, item.RenewalDate,
                    item.PreviousExpiryDate, item.NewExpiryDate, renewal_cost = item.Cost,
                    item.PoNumber, item.InvoiceNumber,
                    vendor_name = item.Vendor == null ? null : item.Vendor.Name,
                    renewed_by = item.RenewedByUser.FullName, item.Remarks
                }).ToListAsync(cancellationToken),
            "cost-report" => await licenses.OrderByDescending(item => item.Cost)
                .Select(item => (object)new
                {
                    item.LicenseCode, item.SoftwareName, item.Publisher, category = item.Category.Name,
                    plant = item.Plant == null ? null : item.Plant.Name, item.LicenseModel,
                    item.TotalPurchased, total_cost = item.Cost,
                    cost_per_seat = item.Cost / (item.TotalPurchased < 1 ? 1 : item.TotalPurchased),
                    item.PoNumber, item.InvoiceNumber, item.VendorName
                }).ToListAsync(cancellationToken),
            "compliance-report" => await licenses.Select(item => (object)new
                {
                    item.LicenseCode, item.SoftwareName, item.Version,
                    plant = item.Plant == null ? null : item.Plant.Name,
                    item.TotalPurchased, item.AssignedCount, item.AvailableCount,
                    item.ExpiryDate, item.Status,
                    compliance_rating = item.AssignedCount > item.TotalPurchased
                        ? "Non-Compliant (Over-assigned)"
                        : item.ExpiryDate < DateOnly.FromDateTime(DateTime.UtcNow) && item.AssignedCount > 0
                            ? "Non-Compliant (Expired in use)"
                            : item.ExpiryDate <= DateOnly.FromDateTime(DateTime.UtcNow).AddDays(30)
                                ? "Warning (Expiring Soon)" : "Compliant"
                }).ToListAsync(cancellationToken),
            _ => await licenses.OrderBy(item => item.SoftwareName)
                .Select(item => (object)new
                {
                    license_code = item.LicenseCode,
                    software_name = item.SoftwareName,
                    version = item.Version,
                    publisher = item.Publisher,
                    license_key = item.LicenseKey == "NA" ? "NA" :
                        item.LicenseKey == "UNASSIGNED-VOL-KEY" ? "Not provided" : "********",
                    po_number = item.PoNumber,
                    category = item.Category.Name,
                    license_type = item.LicenseType,
                    license_model = item.LicenseModel,
                    total_seats = item.TotalPurchased,
                    used_seats = item.AssignedCount,
                    available_seats = item.AvailableCount,
                    plant = item.Plant == null ? null : item.Plant.Name,
                    purchase_date = item.PurchaseDate,
                    expiry_date = item.ExpiryDate,
                    cost = item.Cost,
                    status = item.Status
                }).ToListAsync(cancellationToken)
        };
    }

    private static object LicenseResponse(SoftwareLicense item, bool maskKey) => new
    {
        item.Id,
        item.LicenseCode,
        item.SoftwareName,
        item.CategoryId,
        category_name = item.Category.Name,
        category_code = item.Category.Code,
        category_icon = item.Category.Icon,
        item.Publisher,
        item.Version,
        item.LicenseType,
        item.LicenseModel,
        license_key = maskKey ? MaskKey(item.LicenseKey) : item.LicenseKey,
        item.Description,
        item.TotalPurchased,
        item.AssignedCount,
        item.AvailableCount,
        item.PurchaseDate,
        item.ActivationDate,
        item.ExpiryDate,
        item.RenewalDate,
        item.Cost,
        item.VendorId,
        item.VendorName,
        item.InvoiceNumber,
        item.PoNumber,
        item.PlantId,
        plant_name = item.Plant == null ? null : item.Plant.Name,
        plant_code = item.Plant == null ? null : item.Plant.Code,
        item.DepartmentId,
        department_name = item.Department == null ? null : item.Department.Name,
        item.CostCenter,
        item.ResponsibleAdminId,
        responsible_admin_name = item.ResponsibleAdmin == null ? null : item.ResponsibleAdmin.FullName,
        item.Status,
        item.CreatedAt,
        item.UpdatedAt
    };

    private async Task LogAsync(
        string action,
        string entityType,
        string entityId,
        string reference,
        CancellationToken cancellationToken,
        string? remarks = null)
    {
        var userId = CurrentUserId();
        var userName = User.Identity?.Name ?? userId;
        await activity.LogAsync(userId, userName, action, entityType, entityId,
            reference, remarks: remarks, cancellationToken: cancellationToken);
    }

    private string CurrentUserId() =>
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Authenticated user identifier is missing.");

    private static void EnsureChennaiPlant(string plantId)
    {
        if (!plantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            throw new ArgumentException("Only Chennai Plant is available in this system.");
    }

    private static string CalculateStatus(DateOnly? expiryDate)
    {
        if (!expiryDate.HasValue) return "Active";
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (expiryDate < today) return "Expired";
        return expiryDate <= today.AddDays(30) ? "Expiring Soon" : "Active";
    }

    private static string NormalizeHeader(string value) =>
        string.Concat(value.Where(char.IsLetterOrDigit)).ToLowerInvariant();

    private static string FormatHeaderName(string value) => value switch
    {
        "softwarename" => "Software Name",
        "licensekey" => "License Key",
        "pono" => "PO No",
        "totalseats" => "Total Seats",
        "usedseats" => "Used Seats",
        "expirydate" => "Expiry Date",
        _ => value
    };

    private static string ReadCellText(IXLCell cell) =>
        cell.IsEmpty() ? "" : cell.GetFormattedString().Trim();

    private static bool TryReadSeatCount(IXLCell cell, out int value, bool allowEmpty = false)
    {
        if (cell.IsEmpty())
        {
            value = 0;
            return allowEmpty;
        }
        return cell.TryGetValue(out value) ||
            int.TryParse(ReadCellText(cell), NumberStyles.Integer, CultureInfo.InvariantCulture, out value);
    }

    private static DateOnly? ReadExpiryDate(IXLCell cell)
    {
        if (cell.IsEmpty())
            return null;
        if (cell.TryGetValue<DateTime>(out var date))
            return DateOnly.FromDateTime(date);

        var text = ReadCellText(cell);
        var formats = new[] { "dd-MM-yyyy", "d-M-yyyy", "yyyy-MM-dd" };
        if (DateOnly.TryParseExact(text, formats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var expiryDate))
            return expiryDate;
        throw new FormatException("Invalid expiry date.");
    }

    private static string MaskKey(string? key)
    {
        if (string.IsNullOrEmpty(key)) return "—";
        if (key.Equals("NA", StringComparison.OrdinalIgnoreCase)) return "NA";
        if (key.Equals("UNASSIGNED-VOL-KEY", StringComparison.OrdinalIgnoreCase)) return "Not provided";
        return key.Length <= 8 ? "****-****" : $"{key[..5]}-****-****-{key[^5..]}";
    }

    private static string CsvValue(object? value)
    {
        var text = value switch
        {
            null => "",
            DateOnly date => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            DateTime dateTime => dateTime.ToString("O", CultureInfo.InvariantCulture),
            _ => Convert.ToString(value, CultureInfo.InvariantCulture) ?? ""
        };
        return $"\"{text.Replace("\"", "\"\"")}\"";
    }

    /// <summary>Payload for creating a software license category.</summary>
    public sealed record CreateSoftwareCategoryRequest(string? Name, string? Code, string? Description, string? Icon);

    /// <summary>Payload for registering a software license.</summary>
    public sealed record CreateSoftwareLicenseRequest(
        string? SoftwareName, string? CategoryId, string? Publisher, string? Version,
        string? LicenseType, string? LicenseModel, string? LicenseKey, string? Description,
        int? TotalPurchased, int? UsedSeats, DateOnly? PurchaseDate, DateOnly? ActivationDate, DateOnly? ExpiryDate,
        DateOnly? RenewalDate, decimal? Cost, string? VendorId, string? VendorName,
        string? InvoiceNumber, string? PoNumber, string? PlantId, string? DepartmentId, string? CostCenter);

    /// <summary>Payload for updating a software license.</summary>
    public sealed record UpdateSoftwareLicenseRequest(
        string? SoftwareName, string? CategoryId, string? Publisher, string? Version,
        string? LicenseType, string? LicenseModel, string? LicenseKey, string? Description,
        int? TotalPurchased, int? UsedSeats, DateOnly? PurchaseDate, DateOnly? ActivationDate, DateOnly? ExpiryDate,
        DateOnly? RenewalDate, decimal? Cost, string? VendorId, string? VendorName,
        string? InvoiceNumber, string? PoNumber, string? PlantId, string? DepartmentId,
        string? CostCenter, string? Status);

    private sealed record ImportedLicenseRow(
        int RowNumber, string SoftwareName, string LicenseKey, string? PoNumber,
        int TotalSeats, int UsedSeats, DateOnly? ExpiryDate);

    /// <summary>Payload for assigning a software license seat.</summary>
    public sealed record CreateLicenseAssignmentRequest(
        string? LicenseId, string? EmployeeId, string? AssetId, string? PlantId,
        string? DepartmentId, DateOnly? AssignmentDate, DateOnly? ExpiryDate, string? Remarks);

    /// <summary>Payload for releasing a software license assignment.</summary>
    public sealed record ReleaseLicenseAssignmentRequest(string? ReleaseRemarks);

    /// <summary>Payload for moving a software license assignment.</summary>
    public sealed record ReassignLicenseRequest(
        string? NewEmployeeId, string? NewAssetId, string? ReassignRemarks);

    /// <summary>Payload for recording a software license renewal.</summary>
    public sealed record RenewLicenseRequest(
        DateOnly? NewExpiryDate, decimal? Cost, string? VendorId,
        string? PoNumber, string? InvoiceNumber, string? Remarks);

    /// <summary>Payload for approving or rejecting a software license renewal.</summary>
    public sealed record ReviewLicenseRenewalApprovalRequest(string? Decision, string? Remarks);

    /// <summary>Payload for creating a software license request.</summary>
    public sealed record CreateLicenseRequest(
        string? SoftwareName, string? CategoryId, string? Purpose, string? EmployeeId,
        string? AssetId, string? Priority, string? Remarks);

    /// <summary>Payload for approving or rejecting a software license request.</summary>
    public sealed record ReviewLicenseRequest(
        string? Decision, string? Remarks, string? RejectionRemarks);

    /// <summary>Payload for allocating a license against an approved request.</summary>
    public sealed record AllocateLicenseRequest(string? LicenseId, string? Remarks);
}
