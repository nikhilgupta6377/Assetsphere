using AssetSphere.API.Data;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/activity")]
[Authorize]
public sealed class ActivityController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet("logs")]
    public async Task<IActionResult> GetLogs(
        [FromQuery] string? action,
        [FromQuery(Name = "entity_type")] string? entityType,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var query = ChennaiLogs();
        if (Filter(action))
            query = query.Where(log => log.Action == action);
        if (Filter(entityType))
            query = query.Where(log => log.EntityType == entityType);
        var logs = await query.OrderByDescending(log => log.Timestamp)
            .Take(Math.Clamp(limit, 1, 200))
            .ToListAsync(cancellationToken);
        return Ok(new { logs });
    }

    private IQueryable<Data.Entities.ActivityLog> ChennaiLogs() =>
        db.ActivityLogs.Where(log =>
            log.EntityType == "Asset" && db.Assets.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "Request" && db.AssetRequests.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "Audit" && db.AuditSessions.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "Maintenance" && db.MaintenanceTickets.Any(item => item.Id == log.EntityId && item.Asset.PlantId == PlantScope.PlantId) ||
            log.EntityType == "Procurement" && db.PurchaseOrders.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "SoftwareLicense" && db.SoftwareLicenses.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "LicenseAssignment" && db.LicenseAssignments.Any(item =>
                item.Id == log.EntityId && item.License.PlantId == PlantScope.PlantId) ||
            log.EntityType == "LicenseRequest" && db.LicenseRequests.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "Location" && db.Locations.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
            log.EntityType == "User" && db.Users.Any(user => user.Id == log.EntityId &&
                (user.PlantId == PlantScope.PlantId || user.PlantId == null && (user.Role == "Super Admin" || user.Role == "Approver"))) ||
            log.EntityType == "Category" || log.EntityType == "SoftwareCategory" || log.EntityType == "Vendor");

    private static bool Filter(string? value) =>
        !string.IsNullOrWhiteSpace(value) && !value.Equals("all", StringComparison.OrdinalIgnoreCase);
}
