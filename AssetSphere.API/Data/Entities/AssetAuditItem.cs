using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetAuditItem
{
    public string Id { get; set; } = null!;

    public string AuditSessionId { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string? ExpectedLocationId { get; set; }

    public string? ExpectedEmployeeId { get; set; }

    public DateTime? ScannedAt { get; set; }

    public string? ScannedLocationId { get; set; }

    public string? ScannedEmployeeId { get; set; }

    public string VerificationStatus { get; set; } = null!;

    public string? Condition { get; set; }

    public string? DiscrepancyNotes { get; set; }

    public virtual Asset Asset { get; set; } = null!;

    public virtual AuditSession AuditSession { get; set; } = null!;
}
