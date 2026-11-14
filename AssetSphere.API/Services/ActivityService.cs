using System.Text.Json;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;

namespace AssetSphere.API.Services;

public sealed class ActivityService(ApplicationDbContext db) : IActivityService
{
    public async Task LogAsync(
        string userId,
        string userName,
        string action,
        string entityType,
        string entityId,
        string? entityReference = null,
        object? previousValues = null,
        object? newValues = null,
        string? remarks = null,
        CancellationToken cancellationToken = default)
    {
        db.ActivityLogs.Add(new ActivityLog
        {
            Id = $"act-{Guid.NewGuid():N}",
            UserId = userId,
            UserName = userName,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            EntityReference = entityReference,
            PreviousValues = previousValues is null ? null : JsonSerializer.Serialize(previousValues),
            NewValues = newValues is null ? null : JsonSerializer.Serialize(newValues),
            Timestamp = DateTime.UtcNow,
            Remarks = remarks
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task NotifyAsync(
        string? userId,
        string title,
        string message,
        string type,
        string? link,
        CancellationToken cancellationToken = default)
    {
        db.Notifications.Add(new Notification
        {
            Id = $"notif-{Guid.NewGuid():N}",
            UserId = userId,
            Title = title,
            Message = message,
            Type = type,
            Link = link is null ? null : $"{link}#plant-chennai",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });
        await db.SaveChangesAsync(cancellationToken);
    }
}
