using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class AssetSpecification
{
    public string Id { get; set; } = null!;

    public string AssetId { get; set; } = null!;

    public string? Processor { get; set; }

    public string? Ram { get; set; }

    public string? Storage { get; set; }

    public string? Os { get; set; }

    public string? IpAddress { get; set; }

    public string? MacAddress { get; set; }

    public string? Hostname { get; set; }

    public int? PortCount { get; set; }

    public string? CustomSpecsJson { get; set; }

    public virtual Asset Asset { get; set; } = null!;
}
