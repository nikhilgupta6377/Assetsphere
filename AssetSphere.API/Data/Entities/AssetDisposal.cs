using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetDisposal
{
    public string Id { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string RetirementReason { get; set; } = null!;

    public DateOnly RetirementDate { get; set; }

    public string AssetCondition { get; set; } = null!;

    public bool DataWipingConfirmed { get; set; }

    public string DisposalMethod { get; set; } = null!;

    public decimal? ScrapValue { get; set; }

    public string? DisposalVendor { get; set; }

    public string ApprovedByUserId { get; set; } = null!;

    public string? Remarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Asset Asset { get; set; } = null!;
}
