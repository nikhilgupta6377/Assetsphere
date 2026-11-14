using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetAssignment
{
    public string Id { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string EmployeeId { get; set; } = null!;

    public string PlantId { get; set; } = null!;

    public string? DepartmentId { get; set; }

    public DateOnly AssignmentDate { get; set; }

    public DateOnly? ExpectedReturnDate { get; set; }

    public DateOnly? ActualReturnDate { get; set; }

    public string AssignmentType { get; set; } = null!;

    public string? HandoverRemarks { get; set; }

    public string AssignedByUserId { get; set; } = null!;

    public string? ReturnCondition { get; set; }

    public string? ReturnRemarks { get; set; }

    public string? ReceivedByUserId { get; set; }

    public string Status { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public virtual Asset Asset { get; set; } = null!;

    public virtual Employee Employee { get; set; } = null!;

    public virtual Plant Plant { get; set; } = null!;
}
