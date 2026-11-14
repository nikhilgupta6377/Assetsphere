using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Notification
{
    public string Id { get; set; } = null!;

    public string? UserId { get; set; }

    public string Title { get; set; } = null!;

    public string Message { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string? Link { get; set; }

    public bool IsRead { get; set; }

    public DateTime CreatedAt { get; set; }
}
