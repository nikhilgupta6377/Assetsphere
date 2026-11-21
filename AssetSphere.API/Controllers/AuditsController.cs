using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/audits")]
[Authorize]
public sealed class AuditsController(ApplicationDbContext db, IActivityService activity) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetSessions(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        var query = db.AuditSessions.Where(session => session.PlantId == PlantScope.PlantId);
        if (Filter(status))
            query = query.Where(session => session.Status == status);
        var sessions = await query.OrderByDescending(session => session.CreatedAt)
            .Select(session => new
            {
                session.Id, session.AuditNumber, session.Title, session.PlantId, session.DepartmentId,
                session.ScopeCategoryId, session.AuditorUserId, session.Status, session.StartDate,
                session.CompletionDate, session.Notes, session.CreatedAt,
                plant_name = session.Plant.Name,
                plant_code = session.Plant.Code,
                auditor_name = db.Users.Where(user => user.Id == session.AuditorUserId).Select(user => user.FullName).FirstOrDefault(),
                category_scope_name = session.ScopeCategoryId == null ? null :
                    db.AssetCategories.Where(category => category.Id == session.ScopeCategoryId).Select(category => category.Name).FirstOrDefault(),
                expected_count = db.AssetAuditItems.Count(item => item.AuditSessionId == session.Id),
                verified_count = db.AssetAuditItems.Count(item => item.AuditSessionId == session.Id && item.VerificationStatus != "Pending"),
                discrepancy_count = db.AssetAuditItems.Count(item => item.AuditSessionId == session.Id &&
                    (item.VerificationStatus == "Wrong Location" || item.VerificationStatus == "Wrong Custodian" ||
                     item.VerificationStatus == "Damaged" || item.VerificationStatus == "Not Found"))
            }).ToListAsync(cancellationToken);
        return Ok(new { sessions });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetSession(string id, CancellationToken cancellationToken)
    {
        var session = await db.AuditSessions
            .Where(item => item.PlantId == PlantScope.PlantId && (item.Id == id || item.AuditNumber == id))
            .Select(item => new
            {
                item.Id, item.AuditNumber, item.Title, item.PlantId, item.DepartmentId,
                item.ScopeCategoryId, item.AuditorUserId, item.Status, item.StartDate,
                item.CompletionDate, item.Notes, item.CreatedAt,
                plant_name = item.Plant.Name,
                plant_code = item.Plant.Code,
                auditor_name = db.Users.Where(user => user.Id == item.AuditorUserId).Select(user => user.FullName).FirstOrDefault(),
                category_scope_name = item.ScopeCategoryId == null ? null :
                    db.AssetCategories.Where(category => category.Id == item.ScopeCategoryId).Select(category => category.Name).FirstOrDefault()
            }).FirstOrDefaultAsync(cancellationToken);
        if (session is null)
            return NotFound(new { error = "Audit session not found" });
        var items = await db.AssetAuditItems.Where(item =>
                item.AuditSessionId == session.Id && item.Asset.PlantId == PlantScope.PlantId)
            .OrderBy(item => item.VerificationStatus == "Pending" ? 1 :
                item.VerificationStatus == "Wrong Location" ? 2 :
                item.VerificationStatus == "Wrong Custodian" ? 3 :
                item.VerificationStatus == "Damaged" ? 4 :
                item.VerificationStatus == "Not Found" ? 5 : 6)
            .Select(item => new
            {
                item.Id, item.AuditSessionId, item.AssetId, item.ExpectedLocationId, item.ExpectedEmployeeId,
                item.ScannedAt, item.ScannedLocationId, item.ScannedEmployeeId,
                item.VerificationStatus, item.Condition, item.DiscrepancyNotes,
                asset_number = item.Asset.AssetNumber,
                asset_name = item.Asset.Name,
                item.Asset.Brand,
                item.Asset.Model,
                item.Asset.SerialNumber,
                asset_status = item.Asset.Status,
                category_name = item.Asset.Category.Name,
                expected_room = item.ExpectedLocationId == null ? null :
                    db.Locations.Where(location => location.Id == item.ExpectedLocationId).Select(location => location.Room).FirstOrDefault(),
                expected_building = item.ExpectedLocationId == null ? null :
                    db.Locations.Where(location => location.Id == item.ExpectedLocationId).Select(location => location.Building).FirstOrDefault(),
                expected_employee_name = item.ExpectedEmployeeId == null ? null :
                    db.Employees.Where(employee => employee.Id == item.ExpectedEmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
                scanned_room = item.ScannedLocationId == null ? null :
                    db.Locations.Where(location => location.Id == item.ScannedLocationId).Select(location => location.Room).FirstOrDefault(),
                scanned_employee_name = item.ScannedEmployeeId == null ? null :
                    db.Employees.Where(employee => employee.Id == item.ScannedEmployeeId).Select(employee => employee.FullName).FirstOrDefault()
            }).ToListAsync(cancellationToken);
        var total = items.Count;
        var pending = items.Count(item => item.VerificationStatus == "Pending");
        var stats = new Dictionary<string, object>
        {
            ["totalExpected"] = total,
            ["verifiedCount"] = items.Count(item => item.VerificationStatus == "Verified"),
            ["wrongLocationCount"] = items.Count(item => item.VerificationStatus == "Wrong Location"),
            ["wrongCustodianCount"] = items.Count(item => item.VerificationStatus == "Wrong Custodian"),
            ["damagedCount"] = items.Count(item => item.VerificationStatus == "Damaged"),
            ["notFoundCount"] = items.Count(item => item.VerificationStatus == "Not Found"),
            ["pendingCount"] = pending,
            ["completionPercentage"] = total == 0 ? 0 : (int)Math.Round((total - pending) * 100d / total)
        };
        return Ok(new { session, items, stats });
    }

    [HttpPost]
    [Authorize(Roles = "Super Admin,IT Administrator,Approver")]
    public async Task<IActionResult> CreateSession([FromBody] CreateAuditBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.Title) || string.IsNullOrWhiteSpace(body.PlantId))
            return BadRequest(new { error = "Audit title and Plant are required." });
        if (!body.PlantId.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "Only Chennai Plant audits are allowed." });
        if (body.DepartmentId is not null &&
            !await db.Departments.AnyAsync(item => item.Id == body.DepartmentId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Department is not available in Chennai Plant." });
        if (body.ScopeCategoryId is not null && body.ScopeCategoryId != "all" &&
            !await db.AssetCategories.AnyAsync(item => item.Id == body.ScopeCategoryId, cancellationToken))
            return BadRequest(new { error = "Asset category was not found." });

        var now = DateTime.UtcNow;
        var quarter = (now.Month + 2) / 3;
        var prefix = $"AUD-{now.Year}-Q{quarter}-";
        var count = await db.AuditSessions.CountAsync(item =>
            item.PlantId == PlantScope.PlantId && item.AuditNumber.StartsWith(prefix), cancellationToken);
        var number = $"{prefix}{count + 1:D3}";
        var session = new AuditSession
        {
            Id = $"aud-{Guid.NewGuid():N}",
            AuditNumber = number,
            Title = body.Title.Trim(),
            PlantId = PlantScope.PlantId,
            DepartmentId = body.DepartmentId,
            ScopeCategoryId = body.ScopeCategoryId == "all" ? null : body.ScopeCategoryId,
            AuditorUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!,
            Status = "In Progress",
            StartDate = DateOnly.FromDateTime(now),
            Notes = body.Notes,
            CreatedAt = now
        };
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        db.AuditSessions.Add(session);
        var assets = db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId &&
            !asset.IsDeleted && asset.Status != "Retired");
        if (session.ScopeCategoryId is not null)
            assets = assets.Where(asset => asset.CategoryId == session.ScopeCategoryId);
        if (session.DepartmentId is not null)
            assets = assets.Where(asset => asset.DepartmentId == session.DepartmentId);
        var expected = await assets.OrderBy(asset => asset.AssetNumber).Take(100)
            .Select(asset => new { asset.Id, asset.LocationId, asset.AssignedToEmployeeId })
            .ToListAsync(cancellationToken);
        db.AssetAuditItems.AddRange(expected.Select((asset, index) => new AssetAuditItem
        {
            Id = $"aitem-{session.Id}-{index + 1}",
            AuditSessionId = session.Id,
            AssetId = asset.Id,
            ExpectedLocationId = asset.LocationId,
            ExpectedEmployeeId = asset.AssignedToEmployeeId,
            VerificationStatus = "Pending"
        }));
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId,
            "AUDIT_STARTED", "Audit", session.Id, number,
            newValues: new { auditNum = number, title = session.Title, plant_id = session.PlantId, expectedCount = expected.Count },
            remarks: $"Audit session started with {expected.Count} expected assets.",
            cancellationToken: cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new
        {
            success = true,
            session_id = session.Id,
            audit_number = number,
            expected_count = expected.Count
        });
    }

    [HttpPost("{id}/scan")]
    [Authorize(Roles = "Super Admin,IT Administrator,Approver,IT Engineer")]
    public async Task<IActionResult> Scan(string id, [FromBody] ScanAuditBody body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body.AssetQuery))
            return BadRequest(new { error = "Asset number or scan code required" });
        var session = await db.AuditSessions.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (session is null)
            return NotFound(new { error = "Audit session not found" });
        var query = CleanAssetQuery(body.AssetQuery);
        var asset = await db.Assets.FirstOrDefaultAsync(item =>
            item.PlantId == PlantScope.PlantId && !item.IsDeleted &&
            (item.AssetNumber.ToUpper() == query.ToUpper() ||
             item.SerialNumber != null && item.SerialNumber.ToUpper() == query.ToUpper() || item.Id == query),
            cancellationToken);
        if (asset is null)
            return NotFound(new { error = $"Asset '{query}' was not recognized in system inventory." });
        if (body.ScannedLocationId is not null &&
            !await db.Locations.AnyAsync(item => item.Id == body.ScannedLocationId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Scanned location is not available in Chennai Plant." });
        if (body.ScannedEmployeeId is not null &&
            !await db.Employees.AnyAsync(item => item.Id == body.ScannedEmployeeId && item.PlantId == PlantScope.PlantId, cancellationToken))
            return BadRequest(new { error = "Scanned employee is not available in Chennai Plant." });

        var item = await db.AssetAuditItems.FirstOrDefaultAsync(candidate =>
            candidate.AuditSessionId == id && candidate.AssetId == asset.Id, cancellationToken);
        var status = "Verified";
        var notes = body.DiscrepancyNotes ?? string.Empty;
        if (item is not null && body.ScannedLocationId is not null &&
            item.ExpectedLocationId is not null && body.ScannedLocationId != item.ExpectedLocationId)
        {
            status = "Wrong Location";
            if (string.IsNullOrWhiteSpace(notes))
                notes = "Found in a different location from registered asset records.";
        }
        else if (item is not null && body.ScannedEmployeeId is not null &&
            item.ExpectedEmployeeId is not null && body.ScannedEmployeeId != item.ExpectedEmployeeId)
        {
            status = "Wrong Custodian";
            if (string.IsNullOrWhiteSpace(notes))
                notes = "Currently in possession of a different employee.";
        }
        else if (body.Condition is "Damaged" or "Poor")
        {
            status = "Damaged";
            if (string.IsNullOrWhiteSpace(notes))
                notes = $"Physical condition assessed as {body.Condition}.";
        }
        var now = DateTime.UtcNow;
        if (item is null)
        {
            item = new AssetAuditItem
            {
                Id = $"aitem-{Guid.NewGuid():N}",
                AuditSessionId = id,
                AssetId = asset.Id,
                VerificationStatus = "Unregistered Asset",
                ScannedAt = now,
                ScannedLocationId = body.ScannedLocationId ?? asset.LocationId,
                ScannedEmployeeId = body.ScannedEmployeeId ?? asset.AssignedToEmployeeId,
                Condition = body.Condition ?? "Good",
                DiscrepancyNotes = "Asset found physically in plant but was not in initial audit scope."
            };
            db.AssetAuditItems.Add(item);
            status = "Unregistered Asset";
        }
        else
        {
            item.ScannedAt = now;
            item.ScannedLocationId = body.ScannedLocationId ?? item.ExpectedLocationId;
            item.ScannedEmployeeId = body.ScannedEmployeeId ?? item.ExpectedEmployeeId;
            item.VerificationStatus = status;
            item.Condition = body.Condition ?? "Good";
            item.DiscrepancyNotes = notes;
        }
        await db.SaveChangesAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "AUDIT_ITEM_VERIFIED",
            "Audit", session.Id, asset.AssetNumber,
            newValues: new { status, condition = body.Condition, notes },
            remarks: $"Audit scanned {asset.AssetNumber}: Result {status}",
            cancellationToken: cancellationToken);
        if (status != "Verified")
        {
            await activity.NotifyAsync(null, "Audit Discrepancy Found",
                $"{session.AuditNumber}: {asset.AssetNumber} flagged as {status}. {notes}",
                status is "Damaged" or "Not Found" or "Unregistered Asset" ? "alert" : "warning",
                "/audits", cancellationToken);
        }
        return Ok(new { success = true, verification_status = status, asset_number = asset.AssetNumber, notes });
    }

    [HttpPost("{id}/complete")]
    [Authorize(Roles = "Super Admin,IT Administrator,Approver")]
    public async Task<IActionResult> Complete(string id, CancellationToken cancellationToken)
    {
        var session = await db.AuditSessions.FirstOrDefaultAsync(item =>
            item.Id == id && item.PlantId == PlantScope.PlantId, cancellationToken);
        if (session is null)
            return NotFound(new { error = "Audit session not found" });
        if (session.Status == "Completed")
            return BadRequest(new { error = "Audit session is already completed." });
        var pending = await db.AssetAuditItems.Where(item =>
            item.AuditSessionId == id && item.VerificationStatus == "Pending").ToListAsync(cancellationToken);
        foreach (var item in pending)
        {
            item.VerificationStatus = "Not Found";
            item.DiscrepancyNotes = "Not located during physical verification audit";
        }
        session.Status = "Completed";
        session.CompletionDate = DateOnly.FromDateTime(DateTime.UtcNow);
        await db.SaveChangesAsync(cancellationToken);
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await activity.LogAsync(userId, User.Identity?.Name ?? userId, "AUDIT_COMPLETED",
            "Audit", session.Id, session.AuditNumber,
            remarks: "Physical audit session completed and discrepancies locked.",
            cancellationToken: cancellationToken);
        if (pending.Count > 0)
        {
            await activity.NotifyAsync(null, "Audit Completed with Missing Assets",
                $"{session.AuditNumber}: {pending.Count} asset(s) were not located during the audit.",
                "alert", "/audits", cancellationToken);
        }
        return Ok(new { success = true, message = "Audit session finalized successfully." });
    }

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);

    private static string CleanAssetQuery(string query)
    {
        var clean = query.Trim();
        var marker = clean.IndexOf("asset/", StringComparison.OrdinalIgnoreCase);
        return marker < 0 ? clean : clean[(marker + 6)..].Split('/')[0].Split('?')[0];
    }

    public sealed record CreateAuditBody(string? Title, string? PlantId, string? DepartmentId, string? ScopeCategoryId, string? Notes);
    public sealed record ScanAuditBody(string? AssetQuery, string? ScannedLocationId, string? ScannedEmployeeId, string? Condition, string? DiscrepancyNotes);
}
