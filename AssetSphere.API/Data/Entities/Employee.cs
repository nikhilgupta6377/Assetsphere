using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class Employee
{
    public string Id { get; set; } = null!;

    public string EmployeeId { get; set; } = null!;

    public string FullName { get; set; } = null!;

    public string Email { get; set; } = null!;

    public string Department { get; set; } = null!;

    public string PlantId { get; set; } = null!;

    public string Designation { get; set; } = null!;

    public string? Phone { get; set; }

    public string Status { get; set; } = null!;

    public virtual ICollection<AssetAssignment> AssetAssignments { get; set; } = new List<AssetAssignment>();

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual Plant Plant { get; set; } = null!;
}
