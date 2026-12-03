using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class User
{
    public string Id { get; set; } = null!;

    public string EmployeeId { get; set; } = null!;

    public string? Email { get; set; }

    public string PasswordHash { get; set; } = null!;

    public string FullName { get; set; } = null!;

    public string Role { get; set; } = null!;

    public bool IsActive { get; set; }

    public string? PlantId { get; set; }

    public string? DepartmentId { get; set; }

    public string? AvatarUrl { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Department? Department { get; set; }

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRenewal> LicenseRenewals { get; set; } = new List<LicenseRenewal>();

    public virtual ICollection<LicenseRequest> LicenseRequestApprovedByUsers { get; set; } = new List<LicenseRequest>();

    public virtual ICollection<LicenseRequest> LicenseRequestRequesterUsers { get; set; } = new List<LicenseRequest>();

    public virtual Plant? Plant { get; set; }

    public virtual ICollection<UserAssetCategory> AssignedCategories { get; set; } = new List<UserAssetCategory>();

    public virtual ICollection<SoftwareLicense> SoftwareLicenses { get; set; } = new List<SoftwareLicense>();
}
