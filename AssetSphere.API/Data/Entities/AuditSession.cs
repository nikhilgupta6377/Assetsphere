using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AuditSession
{
    public string Id { get; set; } = null!;

    public string AuditNumber { get; set; } = null!;

    public string Title { get; set; } = null!;

    public string PlantId { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public string? ScopeCategoryId { get; set; }

    public string AuditorUserId { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateOnly StartDate { get; set; }

    public DateOnly? CompletionDate { get; set; }

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual ICollection<AssetAuditItem> AssetAuditItems { get; set; } = new List<AssetAuditItem>();

    public virtual Plant Plant { get; set; } = null!;
}
