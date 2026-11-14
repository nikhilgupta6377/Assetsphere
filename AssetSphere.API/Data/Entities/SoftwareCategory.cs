using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class SoftwareCategory
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string? Description { get; set; }

    public string? Icon { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual ICollection<SoftwareLicense> SoftwareLicenses { get; set; } = new List<SoftwareLicense>();
}
