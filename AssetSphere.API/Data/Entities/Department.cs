using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Department
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string? PlantId { get; set; }

    public string? HeadName { get; set; }

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual Plant? Plant { get; set; }

    public virtual ICollection<SoftwareLicense> SoftwareLicenses { get; set; } = new List<SoftwareLicense>();

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
