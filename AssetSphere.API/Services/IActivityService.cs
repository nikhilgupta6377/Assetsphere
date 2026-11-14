namespace AssetSphere.API.Services;

public interface IActivityService
{
    Task LogAsync(
        string userId,
        string userName,
        string action,
        string entityType,
        string entityId,
        string? entityReference = null,
        object? previousValues = null,
        object? newValues = null,
        string? remarks = null,
        CancellationToken cancellationToken = default);

    Task NotifyAsync(
        string? userId,
        string title,
        string message,
        string type,
        string? link,
        CancellationToken cancellationToken = default);
}
