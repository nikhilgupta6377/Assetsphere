using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class MaintenanceTicket
{
    public string Id { get; set; } = null!;

    public string TicketNumber { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string ReportedByUserId { get; set; } = null!;

    public string ProblemDescription { get; set; } = null!;

    public string Priority { get; set; } = null!;

    public string? AssignedTechnicianName { get; set; }

    public DateOnly ReportedDate { get; set; }

    public DateOnly? StartDate { get; set; }

    public DateOnly? CompletionDate { get; set; }

    public string? VendorId { get; set; }

    public decimal? RepairCost { get; set; }

    public string? SpareParts { get; set; }

    public string? ResolutionNotes { get; set; }

    public string Status { get; set; } = null!;

    public string ApprovalStatus { get; set; } = "Approved";

    public string? ApprovalApproverUserId { get; set; }

    public string? ApprovalApproverEmail { get; set; }

    public string? ApprovalTokenHash { get; set; }

    public DateTime? ApprovalTokenExpiresAt { get; set; }

    public string? ApprovalComments { get; set; }

    public string? ApprovalDecisionByUserId { get; set; }

    public string? ApprovalDecisionByEmail { get; set; }

    public DateTime? ApprovalDecidedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Asset Asset { get; set; } = null!;

    public virtual Vendor? Vendor { get; set; }
}
