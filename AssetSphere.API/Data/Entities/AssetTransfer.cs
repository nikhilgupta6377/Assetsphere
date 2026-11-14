using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetTransfer
{
    public string Id { get; set; } = null!;

    public string TransferNumber { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string FromPlantId { get; set; } = null!;

    public string ToPlantId { get; set; } = null!;

    public string? FromLocationId { get; set; }

    public string? ToLocationId { get; set; }

    public string? FromCustodianId { get; set; }

    public string? ToCustodianId { get; set; }

    public DateOnly TransferDate { get; set; }

    public string Reason { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string InitiatedByUserId { get; set; } = null!;

    public string? ApprovedByUserId { get; set; }

    public string? ReceivedByUserId { get; set; }

    public DateOnly? DispatchDate { get; set; }

    public DateOnly? CompletionDate { get; set; }

    public string? Remarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Asset Asset { get; set; } = null!;

    public virtual Plant FromPlant { get; set; } = null!;

    public virtual Plant ToPlant { get; set; } = null!;
}
