using System.Security.Cryptography;
using System.Text;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace AssetSphere.API.Services;

public sealed class NotificationAlertService(
    ApplicationDbContext db,
    IMemoryCache cache)
{
    private const int LowStockThreshold = 2;
    private static readonly SemaphoreSlim RefreshLock = new(1, 1);
    private const string RefreshCacheKey = "notifications:chennai:generated-alerts";

    public async Task EnsureCurrentAlertsAsync(CancellationToken cancellationToken)
    {
        if (cache.TryGetValue(RefreshCacheKey, out _))
            return;

        await RefreshLock.WaitAsync(cancellationToken);
        try
        {
            if (cache.TryGetValue(RefreshCacheKey, out _))
                return;

            await AddWarrantyAlertsAsync(cancellationToken);
            await AddLicenseAlertsAsync(cancellationToken);
            await AddAssignmentReturnAlertsAsync(cancellationToken);
            await AddOverdueMaintenanceAlertsAsync(cancellationToken);
            await AddLowStockAlertsAsync(cancellationToken);

            cache.Set(RefreshCacheKey, true, TimeSpan.FromMinutes(1));
        }
        finally
        {
            RefreshLock.Release();
        }
    }

    private async Task AddWarrantyAlertsAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var assets = await db.Assets
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId &&
                item.WarrantyExpiry != null && item.WarrantyExpiry <= today.AddDays(30))
            .Select(item => new { item.Id, item.AssetNumber, item.Name, item.WarrantyExpiry })
            .ToListAsync(cancellationToken);

        await AddIfNewAsync(assets.Select(item =>
        {
            var expired = item.WarrantyExpiry!.Value < today;
            return CreateAlert(
                "asset-warranty",
                item.Id,
                $"{(expired ? "expired" : "upcoming")}:{item.WarrantyExpiry.Value:yyyy-MM-dd}",
                expired ? "Warranty Expired" : "Warranty Expiring Soon",
                $"{item.AssetNumber} ({item.Name}) warranty " +
                (expired ? $"expired on {item.WarrantyExpiry:yyyy-MM-dd}." :
                    $"expires on {item.WarrantyExpiry:yyyy-MM-dd}."),
                expired ? "alert" : "warning",
                $"/inventory/{item.Id}");
        }), cancellationToken);
    }

    private async Task AddLicenseAlertsAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var licenses = await db.SoftwareLicenses
            .Where(item => !item.IsDeleted && item.PlantId == PlantScope.PlantId &&
                item.ExpiryDate != null && item.ExpiryDate <= today.AddDays(30))
            .Select(item => new { item.Id, item.LicenseCode, item.SoftwareName, item.ExpiryDate })
            .ToListAsync(cancellationToken);

        await AddIfNewAsync(licenses.Select(item =>
        {
            var expired = item.ExpiryDate!.Value < today;
            return CreateAlert(
                "license-expiry",
                item.Id,
                $"{(expired ? "expired" : "upcoming")}:{item.ExpiryDate.Value:yyyy-MM-dd}",
                expired ? "Software License Expired" : "Software License Expiring Soon",
                $"{item.SoftwareName} ({item.LicenseCode}) " +
                (expired ? $"expired on {item.ExpiryDate:yyyy-MM-dd}." :
                    $"expires on {item.ExpiryDate:yyyy-MM-dd}."),
                expired ? "alert" : "warning",
                "/licenses/renewals");
        }), cancellationToken);
    }

    private async Task AddAssignmentReturnAlertsAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var dueSoonThrough = today.AddDays(3);
        var assignments = await db.AssetAssignments
            .Where(item => item.PlantId == PlantScope.PlantId && item.Status == "Active" &&
                item.ExpectedReturnDate != null && item.ExpectedReturnDate <= dueSoonThrough &&
                item.Asset.PlantId == PlantScope.PlantId)
            .Select(item => new
            {
                item.Id,
                item.ExpectedReturnDate,
                item.Asset.AssetNumber,
                EmployeeName = item.Employee.FullName
            })
            .ToListAsync(cancellationToken);

        await AddIfNewAsync(assignments.Select(item =>
        {
            var overdue = item.ExpectedReturnDate!.Value < today;
            return CreateAlert(
                "assignment-return",
                item.Id,
                $"{(overdue ? "overdue" : "due-soon")}:{item.ExpectedReturnDate.Value:yyyy-MM-dd}",
                overdue ? "Asset Return Overdue" : "Asset Return Due Soon",
                $"{item.AssetNumber} assigned to {item.EmployeeName} " +
                (overdue ? $"was due back on {item.ExpectedReturnDate:yyyy-MM-dd}." :
                    $"is due back on {item.ExpectedReturnDate:yyyy-MM-dd}."),
                overdue ? "alert" : "warning",
                "/assignments");
        }), cancellationToken);
    }

    private async Task AddOverdueMaintenanceAlertsAsync(CancellationToken cancellationToken)
    {
        var overdueBefore = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-7);
        var tickets = await db.MaintenanceTickets
            .Where(item => item.Asset.PlantId == PlantScope.PlantId &&
                (item.Status == "Open" || item.Status == "In Progress" ||
                 item.Status == "Waiting for Parts" || item.Status == "Waiting for Vendor") &&
                item.ReportedDate <= overdueBefore)
            .Select(item => new { item.Id, item.TicketNumber, item.Asset.AssetNumber, item.ReportedDate })
            .ToListAsync(cancellationToken);

        await AddIfNewAsync(tickets.Select(item => CreateAlert(
            "overdue-maintenance",
            item.Id,
            item.ReportedDate.ToString("yyyy-MM-dd"),
            "Maintenance Needs Attention",
            $"{item.TicketNumber} for {item.AssetNumber} has been open for more than 7 days.",
            "warning",
            "/maintenance")), cancellationToken);
    }

    private async Task AddLowStockAlertsAsync(CancellationToken cancellationToken)
    {
        var categories = await db.AssetCategories
            .Select(category => new
            {
                category.Id,
                category.Name,
                TotalCount = db.Assets.Count(asset =>
                    asset.CategoryId == category.Id && asset.PlantId == PlantScope.PlantId && !asset.IsDeleted),
                AvailableCount = db.Assets.Count(asset =>
                    asset.CategoryId == category.Id && asset.PlantId == PlantScope.PlantId &&
                    !asset.IsDeleted && asset.Status == "Available")
            })
            .Where(item => item.TotalCount > 0 && item.AvailableCount <= LowStockThreshold)
            .ToListAsync(cancellationToken);

        await AddIfNewAsync(categories.Select(item => CreateAlert(
            "low-asset-stock",
            item.Id,
            item.AvailableCount.ToString(),
            item.AvailableCount == 0 ? "Asset Stock Unavailable" : "Low Asset Stock",
            item.AvailableCount == 0
                ? $"No {item.Name} assets are currently available."
                : $"Only {item.AvailableCount} {item.Name} asset(s) are available.",
            item.AvailableCount == 0 ? "alert" : "warning",
            "/inventory")), cancellationToken);
    }

    private async Task AddIfNewAsync(
        IEnumerable<Notification> alerts,
        CancellationToken cancellationToken)
    {
        var pendingAlerts = alerts.ToList();
        if (pendingAlerts.Count == 0)
            return;

        var ids = pendingAlerts.Select(item => item.Id).ToArray();
        var existingIds = new HashSet<string>(StringComparer.Ordinal);
        foreach (var idBatch in ids.Chunk(1000))
        {
            var matches = await db.Notifications
                .Where(item => idBatch.Contains(item.Id))
                .Select(item => item.Id)
                .ToListAsync(cancellationToken);
            existingIds.UnionWith(matches);
        }
        var newAlerts = pendingAlerts.Where(item => !existingIds.Contains(item.Id)).ToList();
        if (newAlerts.Count == 0)
            return;

        db.Notifications.AddRange(newAlerts);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static Notification CreateAlert(
        string kind,
        string entityId,
        string signal,
        string title,
        string message,
        string type,
        string link)
    {
        var fingerprint = SHA256.HashData(Encoding.UTF8.GetBytes($"{kind}:{entityId}:{signal}"));
        var id = $"alert-{Convert.ToHexString(fingerprint.AsSpan(0, 20)).ToLowerInvariant()}";
        return new Notification
        {
            Id = id,
            Title = title,
            Message = message,
            Type = type,
            Link = $"{link}#{PlantScope.PlantId}",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };
    }
}
