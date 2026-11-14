using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class ActivityLog
{
    public string Id { get; set; } = null!;

    public string UserId { get; set; } = null!;

    public string UserName { get; set; } = null!;

    public string Action { get; set; } = null!;

    public string EntityType { get; set; } = null!;

    public string EntityId { get; set; } = null!;

    public string? EntityReference { get; set; }

    public string? PreviousValues { get; set; }

    public string? NewValues { get; set; }

    public DateTime Timestamp { get; set; }

    public string? Remarks { get; set; }
}
