using System.Globalization;
using AssetSphere.API.Data;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public sealed class DashboardController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats(CancellationToken cancellationToken)
    {
        var assets = db.Assets.Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted);
        var counts = await assets.GroupBy(_ => 1).Select(group => new
        {
            total = group.Count(),
            available = group.Count(asset => asset.Status == "Available"),
            assigned = group.Count(asset => asset.Status == "Assigned"),
            reserved = group.Count(asset => asset.Status == "Reserved"),
            maintenance = group.Count(asset => asset.Status == "Under Maintenance"),
            damaged = group.Count(asset => asset.Status == "Damaged"),
            retired = group.Count(asset => asset.Status == "Retired"),
            expiring = group.Count(asset => asset.WarrantyExpiry >= DateOnly.FromDateTime(DateTime.UtcNow) &&
                asset.WarrantyExpiry <= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(60))),
            value = group.Sum(asset => asset.PurchaseCost ?? 0m)
        }).FirstOrDefaultAsync(cancellationToken);
        var total = counts?.total ?? 0;
        var assigned = counts?.assigned ?? 0;
        var pending = await db.AssetRequests.CountAsync(request =>
            request.PlantId == PlantScope.PlantId &&
            (request.Status == "Requested" || request.Status == "Under Review"), cancellationToken);
        var kpis = new Dictionary<string, object>
        {
            ["totalAssets"] = total,
            ["availableAssets"] = counts?.available ?? 0,
            ["assignedAssets"] = assigned,
            ["reservedAssets"] = counts?.reserved ?? 0,
            ["underMaintenanceAssets"] = counts?.maintenance ?? 0,
            ["damagedAssets"] = counts?.damaged ?? 0,
            ["retiredAssets"] = counts?.retired ?? 0,
            ["warrantyExpiringSoon"] = counts?.expiring ?? 0,
            ["totalAssetValue"] = counts?.value ?? 0m,
            ["pendingRequests"] = pending,
            ["utilizationRate"] = total == 0 ? 0 : (int)Math.Round(assigned * 100d / total)
        };
        return Ok(new Dictionary<string, object> { ["kpis"] = kpis });
    }

    [HttpGet("charts")]
    public async Task<IActionResult> GetCharts(CancellationToken cancellationToken)
    {
        var byCategory = await db.AssetCategories
            .Select(category => new
            {
                category.Name,
                category.Type,
                count = db.Assets.Count(asset => asset.CategoryId == category.Id &&
                    asset.PlantId == PlantScope.PlantId && !asset.IsDeleted),
                available = db.Assets.Count(asset => asset.CategoryId == category.Id &&
                    asset.PlantId == PlantScope.PlantId && !asset.IsDeleted && asset.Status == "Available"),
                assigned = db.Assets.Count(asset => asset.CategoryId == category.Id &&
                    asset.PlantId == PlantScope.PlantId && !asset.IsDeleted && asset.Status == "Assigned")
            })
            .Where(item => item.count > 0)
            .OrderByDescending(item => item.count)
            .Take(8)
            .ToListAsync(cancellationToken);
        var plant = await db.Plants
            .Where(item => item.Id == PlantScope.PlantId)
            .Select(item => new
            {
                item.Name,
                item.Code,
                total = db.Assets.Count(asset => asset.PlantId == item.Id && !asset.IsDeleted),
                available = db.Assets.Count(asset => asset.PlantId == item.Id && !asset.IsDeleted && asset.Status == "Available"),
                assigned = db.Assets.Count(asset => asset.PlantId == item.Id && !asset.IsDeleted && asset.Status == "Assigned"),
                maintenance = db.Assets.Count(asset => asset.PlantId == item.Id && !asset.IsDeleted && asset.Status == "Under Maintenance")
            }).ToListAsync(cancellationToken);
        var byStatus = await db.Assets
            .Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted)
            .GroupBy(asset => asset.Status)
            .Select(group => new { name = group.Key, value = group.Count() })
            .OrderByDescending(item => item.value)
            .ToListAsync(cancellationToken);
        var byCondition = await db.Assets
            .Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted)
            .GroupBy(asset => asset.Condition)
            .Select(group => new { name = group.Key, value = group.Count() })
            .OrderByDescending(item => item.value)
            .ToListAsync(cancellationToken);

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1).AddMonths(-5);
        var purchaseOrders = await db.PurchaseOrders
            .Where(order => order.PlantId == PlantScope.PlantId && order.OrderDate >= DateOnly.FromDateTime(monthStart))
            .Select(order => new { order.OrderDate, order.TotalAmount })
            .ToListAsync(cancellationToken);
        var maintenanceCosts = await db.MaintenanceTickets
            .Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId &&
                ticket.ReportedDate >= DateOnly.FromDateTime(monthStart))
            .Select(ticket => new { ticket.ReportedDate, ticket.RepairCost })
            .ToListAsync(cancellationToken);
        var assetsAdded = await db.Assets
            .Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted && asset.CreatedAt >= monthStart)
            .Select(asset => asset.CreatedAt)
            .ToListAsync(cancellationToken);
        var monthlyTrends = Enumerable.Range(0, 6).Select(offset =>
        {
            var month = monthStart.AddMonths(offset);
            return new Dictionary<string, object>
            {
                ["month"] = month.ToString("MMM", CultureInfo.InvariantCulture),
                ["procurement"] = purchaseOrders.Where(order => order.OrderDate.Year == month.Year && order.OrderDate.Month == month.Month).Sum(order => order.TotalAmount),
                ["maintenance"] = maintenanceCosts.Where(ticket => ticket.ReportedDate.Year == month.Year && ticket.ReportedDate.Month == month.Month).Sum(ticket => ticket.RepairCost ?? 0m),
                ["assetsAdded"] = assetsAdded.Count(createdAt => createdAt.Year == month.Year && createdAt.Month == month.Month)
            };
        }).ToArray();

        return Ok(new Dictionary<string, object>
        {
            ["byCategory"] = byCategory,
            ["byPlant"] = plant,
            ["byStatus"] = byStatus,
            ["byCondition"] = byCondition,
            ["monthlyTrends"] = monthlyTrends
        });
    }

    [HttpGet("widgets")]
    public async Task<IActionResult> GetWidgets(CancellationToken cancellationToken)
    {
        var pendingApprovals = await db.AssetRequests
            .Where(request => request.PlantId == PlantScope.PlantId &&
                (request.Status == "Requested" || request.Status == "Under Review"))
            .OrderBy(request => request.Priority == "Urgent" ? 1 :
                request.Priority == "High" ? 2 : request.Priority == "Medium" ? 3 : 4)
            .ThenByDescending(request => request.CreatedAt)
            .Take(5)
            .Select(request => new
            {
                request.Id,
                request.RequestNumber,
                request.RequesterName,
                request.Priority,
                request.Purpose,
                request.CreatedAt,
                category_name = request.Category.Name,
                plant_name = request.Plant.Name
            }).ToListAsync(cancellationToken);
        var criticalMaintenance = await db.MaintenanceTickets
            .Where(ticket => ticket.Asset.PlantId == PlantScope.PlantId &&
                (ticket.Status == "Open" || ticket.Status == "In Progress" || ticket.Status == "Waiting for Parts"))
            .OrderBy(ticket => ticket.Priority == "Critical" ? 1 : ticket.Priority == "High" ? 2 : 3)
            .ThenByDescending(ticket => ticket.ReportedDate)
            .Take(5)
            .Select(ticket => new
            {
                ticket.Id,
                ticket.TicketNumber,
                problem_description = ticket.ProblemDescription,
                ticket.Priority,
                ticket.Status,
                approval_status = ticket.ApprovalStatus,
                ticket.ReportedDate,
                asset_number = ticket.Asset.AssetNumber,
                asset_name = ticket.Asset.Name,
                plant_name = ticket.Asset.Plant.Name
            }).ToListAsync(cancellationToken);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var expiringWarranties = await db.Assets
            .Where(asset => asset.PlantId == PlantScope.PlantId && !asset.IsDeleted &&
                asset.WarrantyExpiry >= today && asset.WarrantyExpiry <= today.AddDays(60))
            .OrderBy(asset => asset.WarrantyExpiry)
            .Take(5)
            .Select(asset => new
            {
                asset.Id,
                asset.AssetNumber,
                asset.Name,
                asset.Brand,
                asset.Model,
                asset.WarrantyExpiry,
                plant_name = asset.Plant.Name,
                vendor_name = asset.Vendor == null ? null : asset.Vendor.Name,
                days_remaining = asset.WarrantyExpiry.HasValue
                    ? asset.WarrantyExpiry.Value.DayNumber - today.DayNumber : 0
            }).ToListAsync(cancellationToken);
        var recentActivities = await db.ActivityLogs
            .Where(log =>
                log.EntityType == "Asset" && db.Assets.Any(asset => asset.Id == log.EntityId && asset.PlantId == PlantScope.PlantId) ||
                log.EntityType == "Request" && db.AssetRequests.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "Audit" && db.AuditSessions.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "Maintenance" && db.MaintenanceTickets.Any(item => item.Id == log.EntityId && item.Asset.PlantId == PlantScope.PlantId) ||
                log.EntityType == "Procurement" && db.PurchaseOrders.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "SoftwareLicense" && db.SoftwareLicenses.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "LicenseRequest" && db.LicenseRequests.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "Location" && db.Locations.Any(item => item.Id == log.EntityId && item.PlantId == PlantScope.PlantId) ||
                log.EntityType == "User" && db.Users.Any(user => user.Id == log.EntityId &&
                    (user.PlantId == PlantScope.PlantId || user.PlantId == null && (user.Role == "Super Admin" || user.Role == "Approver"))) ||
                log.EntityType == "Category" || log.EntityType == "SoftwareCategory" || log.EntityType == "Vendor")
            .OrderByDescending(log => log.Timestamp)
            .Take(8)
            .ToListAsync(cancellationToken);
        return Ok(new Dictionary<string, object>
        {
            ["pendingApprovals"] = pendingApprovals,
            ["criticalMaintenance"] = criticalMaintenance,
            ["expiringWarranties"] = expiringWarranties,
            ["recentActivities"] = recentActivities
        });
    }
}
