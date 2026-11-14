using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetRequest
{
    public string Id { get; set; } = null!;

    public string RequestNumber { get; set; } = null!;

    public string RequesterUserId { get; set; } = null!;

    public string? EmployeeId { get; set; }

    public string RequesterName { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public string PlantId { get; set; } = null!;

    public string? RequiredLocation { get; set; }

    public string CategoryId { get; set; } = null!;

    public int Quantity { get; set; }

    public DateOnly RequiredDate { get; set; }

    public string? Specifications { get; set; }

    public string Purpose { get; set; } = null!;

    public string Priority { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? RejectionRemarks { get; set; }

    public string? ApprovedByUserId { get; set; }

    public DateTime? ApprovedAt { get; set; }

    public string? Remarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual ICollection<AssetRequestAllocation> AssetRequestAllocations { get; set; } = new List<AssetRequestAllocation>();

    public virtual AssetCategory Category { get; set; } = null!;

    public virtual Plant Plant { get; set; } = null!;
}
