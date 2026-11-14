using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class LicenseAssignment
{
    public string Id { get; set; } = null!;

    public string LicenseId { get; set; } = null!;

    public string? EmployeeId { get; set; }

    public string? AssetId { get; set; }

    public string PlantId { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public DateOnly AssignmentDate { get; set; }

    public DateOnly? ExpiryDate { get; set; }

    public string AssignedByUserId { get; set; } = null!;

    public string? Remarks { get; set; }

    public string Status { get; set; } = null!;

    public DateTime? ReleasedAt { get; set; }

    public string? ReleasedByUserId { get; set; }

    public string? ReleaseRemarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Asset? Asset { get; set; }

    public virtual User AssignedByUser { get; set; } = null!;

    public virtual Department? Department { get; set; }

    public virtual Employee? Employee { get; set; }

    public virtual SoftwareLicense License { get; set; } = null!;

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual Plant Plant { get; set; } = null!;
}
