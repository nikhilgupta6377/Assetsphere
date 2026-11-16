using AssetSphere.API.Data.Entities;

namespace AssetSphere.API.Services;

public interface ITechnicalSpecificationService
{
    Task<IReadOnlyList<TechnicalSpecificationFieldResponse>> GetFieldsAsync(
        CancellationToken cancellationToken);
    Task<IReadOnlyList<TechnicalSpecificationFieldResponse>> GetFieldsAsync(
        string categoryId,
        CancellationToken cancellationToken);
    Task<TechnicalSpecificationFieldResponse?> GetFieldAsync(
        string id,
        string categoryId,
        CancellationToken cancellationToken);
    Task<TechnicalSpecificationFieldSaveResult> CreateFieldAsync(
        TechnicalSpecificationFieldInput input,
        CancellationToken cancellationToken);
    Task<TechnicalSpecificationFieldSaveResult> UpdateFieldAsync(
        string id,
        TechnicalSpecificationFieldInput input,
        CancellationToken cancellationToken);
    Task<bool> SetEnabledAsync(
        string id,
        string categoryId,
        bool isEnabled,
        CancellationToken cancellationToken);
    Task<bool> DeleteFieldAsync(string id, string categoryId, CancellationToken cancellationToken);
    Task<TechnicalSpecificationValuesResult> ValidateAndMergeValuesAsync(
        string categoryId,
        string? submittedJson,
        string? existingJson,
        CancellationToken cancellationToken);
}

public sealed record TechnicalSpecificationValidationRules(
    decimal? Min = null,
    decimal? Max = null,
    int? MinLength = null,
    int? MaxLength = null,
    string? Pattern = null,
    string? MinDate = null,
    string? MaxDate = null);

public sealed record TechnicalSpecificationFieldInput(
    string CategoryId,
    string Label,
    string FieldType,
    string[]? Options,
    bool IsRequired,
    TechnicalSpecificationValidationRules? ValidationRules,
    int DisplayOrder,
    bool IsEnabled);

/// <summary>Technical specification field definition used by asset forms.</summary>
public sealed record TechnicalSpecificationFieldResponse(
    string Id,
    string CategoryId,
    string FieldKey,
    string Label,
    string FieldType,
    string[] Options,
    bool IsRequired,
    TechnicalSpecificationValidationRules? ValidationRules,
    int DisplayOrder,
    bool IsEnabled,
    bool IsDeleted);

public sealed record TechnicalSpecificationFieldSaveResult(
    TechnicalSpecificationFieldResponse? Field,
    string? Error);

public sealed record TechnicalSpecificationValuesResult(
    string? Json,
    string? Error);
