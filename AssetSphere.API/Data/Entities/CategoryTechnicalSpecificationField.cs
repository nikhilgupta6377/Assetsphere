namespace AssetSphere.API.Data.Entities;

public sealed class CategoryTechnicalSpecificationField
{
    public string CategoryId { get; set; } = null!;

    public string FieldId { get; set; } = null!;

    public string Label { get; set; } = null!;

    public string FieldType { get; set; } = null!;

    public string? OptionsJson { get; set; }

    public bool IsRequired { get; set; }

    public string? ValidationRulesJson { get; set; }

    public int DisplayOrder { get; set; }

    public bool IsEnabled { get; set; }

    public bool IsDeleted { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public AssetCategory Category { get; set; } = null!;

    public TechnicalSpecificationField Field { get; set; } = null!;
}
