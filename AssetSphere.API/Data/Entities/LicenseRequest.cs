using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class LicenseRequest
{
    public string Id { get; set; } = null!;

    public string RequestNumber { get; set; } = null!;

    public string RequesterUserId { get; set; } = null!;

    public string? EmployeeId { get; set; }

    public string SoftwareName { get; set; } = null!;

    public string? CategoryId { get; set; }

    public string? LicenseId { get; set; }

    public string? AssetId { get; set; }

    public string PlantId { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public string Purpose { get; set; } = null!;

    public string Priority { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? RejectionRemarks { get; set; }

    public string? ApprovedByUserId { get; set; }

    public DateTime? ApprovedAt { get; set; }

    public string? AllocatedAssignmentId { get; set; }

    public string? Remarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual LicenseAssignment? AllocatedAssignment { get; set; }

    public virtual User? ApprovedByUser { get; set; }

    public virtual Asset? Asset { get; set; }

    public virtual SoftwareCategory? Category { get; set; }

    public virtual Department? Department { get; set; }

    public virtual Employee? Employee { get; set; }

    public virtual SoftwareLicense? License { get; set; }

    public virtual Plant Plant { get; set; } = null!;

    public virtual User RequesterUser { get; set; } = null!;
}
