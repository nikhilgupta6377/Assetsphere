using System.Text.RegularExpressions;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public sealed class NotificationsController(
    ApplicationDbContext db,
    NotificationAlertService alertService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetNotifications(CancellationToken cancellationToken)
    {
        await alertService.EnsureCurrentAlertsAsync(cancellationToken);
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var candidates = await db.Notifications
            .Where(item => item.UserId == null || item.UserId == userId)
            .OrderByDescending(item => item.CreatedAt)
            .Take(100)
            .ToListAsync(cancellationToken);
        var notifications = new List<Notification>();
        foreach (var item in candidates)
        {
            if (await IsChennaiNotificationAsync(item, cancellationToken))
            {
                notifications.Add(item);
                if (notifications.Count == 30)
                    break;
            }
        }
        return Ok(new Dictionary<string, object>
        {
            ["notifications"] = notifications.Select(ToResponse).ToList(),
            ["unreadCount"] = notifications.Count(item => !item.IsRead)
        });
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkRead(string id, CancellationToken cancellationToken)
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var notification = await db.Notifications.FirstOrDefaultAsync(item =>
            item.Id == id && (item.UserId == null || item.UserId == userId), cancellationToken);
        if (notification is null || !await IsChennaiNotificationAsync(notification, cancellationToken))
            return NotFound(new { error = "Notification not found." });
        notification.IsRead = true;
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { success = true });
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken cancellationToken)
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Authenticated user identifier is missing.");
        var candidates = await db.Notifications
            .Where(item => !item.IsRead && (item.UserId == null || item.UserId == userId))
            .ToListAsync(cancellationToken);
        foreach (var item in candidates)
        {
            if (await IsChennaiNotificationAsync(item, cancellationToken))
                item.IsRead = true;
        }
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { success = true });
    }

    private async Task<bool> IsChennaiNotificationAsync(Notification notification, CancellationToken cancellationToken)
    {
        if (notification.Link?.EndsWith($"#{PlantScope.PlantId}", StringComparison.OrdinalIgnoreCase) == true)
            return true;

        var text = $"{notification.Title} {notification.Message}";
        var auditNumber = Regex.Match(text, @"\bAUD-[A-Z0-9-]+\b", RegexOptions.IgnoreCase).Value;
        if (auditNumber.Length > 0)
            return await db.AuditSessions.AnyAsync(item => item.AuditNumber == auditNumber && item.PlantId == PlantScope.PlantId, cancellationToken);

        var requestNumber = Regex.Match(text, @"\bREQ-[A-Z0-9-]+\b", RegexOptions.IgnoreCase).Value;
        if (requestNumber.Length > 0)
            return await db.AssetRequests.AnyAsync(item => item.RequestNumber == requestNumber && item.PlantId == PlantScope.PlantId, cancellationToken) ||
                   await db.LicenseRequests.AnyAsync(item => item.RequestNumber == requestNumber && item.PlantId == PlantScope.PlantId, cancellationToken);

        var assetMatch = Regex.Match(notification.Link ?? "", @"^/inventory/([^/?#]+)", RegexOptions.IgnoreCase);
        var assetReference = assetMatch.Success
            ? assetMatch.Groups[1].Value
            : Regex.Match(text, @"\bDX-[A-Z0-9]+-\d{6}\b", RegexOptions.IgnoreCase).Value;
        if (assetReference.Length > 0)
            return await db.Assets.AnyAsync(item =>
                (item.Id == assetReference || item.AssetNumber == assetReference) && item.PlantId == PlantScope.PlantId, cancellationToken);

        var poNumber = Regex.Match(text, @"\bPO-[A-Z0-9-]+\b", RegexOptions.IgnoreCase).Value;
        if (poNumber.Length > 0)
            return await db.PurchaseOrders.AnyAsync(item => item.PoNumber == poNumber && item.PlantId == PlantScope.PlantId, cancellationToken);

        if (Regex.IsMatch(text, @"noida|pune|bengaluru|plant-(noi|pun|blr)", RegexOptions.IgnoreCase))
            return false;
        return text.Contains("chennai", StringComparison.OrdinalIgnoreCase);
    }

    private static object ToResponse(Notification item) => new
    {
        item.Id,
        item.UserId,
        item.Title,
        item.Message,
        item.Type,
        item.Link,
        item.IsRead,
        item.CreatedAt
    };
}
