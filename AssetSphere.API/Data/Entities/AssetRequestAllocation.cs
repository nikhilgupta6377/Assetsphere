using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetRequestAllocation
{
    public string Id { get; set; } = null!;

    public string RequestId { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string AllocatedByUserId { get; set; } = null!;

    public DateTime AllocatedAt { get; set; }

    public virtual Asset Asset { get; set; } = null!;

    public virtual AssetRequest Request { get; set; } = null!;
}
