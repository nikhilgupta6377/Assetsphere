using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Services;

public sealed class TechnicalSpecificationService(ApplicationDbContext db) : ITechnicalSpecificationService
{
    private static readonly HashSet<string> SupportedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "Text",
        "Number",
        "Dropdown",
        "Date",
        "Checkbox"
    };

    public async Task<IReadOnlyList<TechnicalSpecificationFieldResponse>> GetFieldsAsync(
        CancellationToken cancellationToken)
    {
        var fields = await db.CategoryTechnicalSpecificationFields
            .AsNoTracking()
            .Include(field => field.Field)
            .Where(field => !field.IsDeleted && !field.Field.IsDeleted)
            .OrderBy(field => field.CategoryId)
            .ThenBy(field => field.DisplayOrder)
            .ThenBy(field => field.Label)
            .ToListAsync(cancellationToken);
        return fields.Select(ToResponse).ToArray();
    }

    public async Task<IReadOnlyList<TechnicalSpecificationFieldResponse>> GetFieldsAsync(
        string categoryId,
        CancellationToken cancellationToken)
    {
        var fields = await db.CategoryTechnicalSpecificationFields
            .AsNoTracking()
            .Include(field => field.Field)
            .Where(field => field.CategoryId == categoryId && !field.IsDeleted && !field.Field.IsDeleted)
            .OrderBy(field => field.DisplayOrder)
            .ThenBy(field => field.Label)
            .ToListAsync(cancellationToken);
        return fields.Select(ToResponse).ToArray();
    }

    public async Task<TechnicalSpecificationFieldResponse?> GetFieldAsync(
        string id,
        string categoryId,
        CancellationToken cancellationToken)
    {
        var field = await db.CategoryTechnicalSpecificationFields
            .AsNoTracking()
            .Include(item => item.Field)
            .FirstOrDefaultAsync(item =>
                item.FieldId == id &&
                item.CategoryId == categoryId &&
                !item.IsDeleted &&
                !item.Field.IsDeleted,
                cancellationToken);
        return field is null ? null : ToResponse(field);
    }

    public async Task<TechnicalSpecificationFieldSaveResult> CreateFieldAsync(
        TechnicalSpecificationFieldInput input,
        CancellationToken cancellationToken)
    {
        var normalized = NormalizeInput(input);
        if (normalized.Error is not null)
            return new(null, normalized.Error);
        if (!await db.AssetCategories.AnyAsync(category => category.Id == input.CategoryId, cancellationToken))
            return new(null, "The selected asset category was not found.");
        if (await db.CategoryTechnicalSpecificationFields.AnyAsync(field =>
                field.CategoryId == input.CategoryId && !field.IsDeleted && !field.Field.IsDeleted &&
                field.Label == normalized.Label, cancellationToken))
            return new(null, "A field with this label already exists for the selected category.");

        var now = DateTime.UtcNow;
        var field = new TechnicalSpecificationField
        {
            Id = $"tsf-{Guid.NewGuid():N}",
            FieldKey = $"field_{Guid.NewGuid():N}",
            Label = normalized.Label!,
            FieldType = normalized.FieldType!,
            OptionsJson = normalized.OptionsJson,
            IsRequired = input.IsRequired,
            ValidationRulesJson = normalized.ValidationRulesJson,
            DisplayOrder = input.DisplayOrder,
            IsEnabled = input.IsEnabled,
            IsDeleted = false,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.TechnicalSpecificationFields.Add(field);
        db.CategoryTechnicalSpecificationFields.Add(new CategoryTechnicalSpecificationField
        {
            CategoryId = input.CategoryId,
            FieldId = field.Id,
            Label = normalized.Label!,
            FieldType = normalized.FieldType!,
            OptionsJson = normalized.OptionsJson,
            IsRequired = input.IsRequired,
            ValidationRulesJson = normalized.ValidationRulesJson,
            DisplayOrder = input.DisplayOrder,
            IsEnabled = input.IsEnabled,
            IsDeleted = false,
            CreatedAt = now,
            UpdatedAt = now
        });
        await db.SaveChangesAsync(cancellationToken);
        return new(await GetResponseAsync(field.Id, input.CategoryId, cancellationToken), null);
    }

    public async Task<TechnicalSpecificationFieldSaveResult> UpdateFieldAsync(
        string id,
        TechnicalSpecificationFieldInput input,
        CancellationToken cancellationToken)
    {
        var field = await db.CategoryTechnicalSpecificationFields
            .FirstOrDefaultAsync(item =>
                item.FieldId == id && item.CategoryId == input.CategoryId &&
                !item.IsDeleted && !item.Field.IsDeleted, cancellationToken);
        if (field is null)
            return new(null, null);

        var normalized = NormalizeInput(input);
        if (normalized.Error is not null)
            return new(null, normalized.Error);
        if (await db.CategoryTechnicalSpecificationFields.AnyAsync(field =>
                field.CategoryId == input.CategoryId && field.FieldId != id &&
                !field.IsDeleted && !field.Field.IsDeleted && field.Label == normalized.Label, cancellationToken))
            return new(null, "A field with this label already exists for the selected category.");

        field.Label = normalized.Label!;
        field.FieldType = normalized.FieldType!;
        field.OptionsJson = normalized.OptionsJson;
        field.IsRequired = input.IsRequired;
        field.ValidationRulesJson = normalized.ValidationRulesJson;
        field.DisplayOrder = input.DisplayOrder;
        field.IsEnabled = input.IsEnabled;
        field.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return new(await GetResponseAsync(id, input.CategoryId, cancellationToken), null);
    }

    public async Task<bool> SetEnabledAsync(
        string id,
        string categoryId,
        bool isEnabled,
        CancellationToken cancellationToken)
    {
        var field = await db.CategoryTechnicalSpecificationFields
            .FirstOrDefaultAsync(item =>
                item.FieldId == id && item.CategoryId == categoryId &&
                !item.IsDeleted && !item.Field.IsDeleted, cancellationToken);
        if (field is null)
            return false;
        field.IsEnabled = isEnabled;
        field.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteFieldAsync(
        string id,
        string categoryId,
        CancellationToken cancellationToken)
    {
        var field = await db.CategoryTechnicalSpecificationFields
            .FirstOrDefaultAsync(item =>
                item.FieldId == id && item.CategoryId == categoryId &&
                !item.IsDeleted && !item.Field.IsDeleted, cancellationToken);
        if (field is null)
            return false;
        field.IsEnabled = false;
        field.IsDeleted = true;
        field.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<TechnicalSpecificationValuesResult> ValidateAndMergeValuesAsync(
        string categoryId,
        string? submittedJson,
        string? existingJson,
        CancellationToken cancellationToken)
    {
        var existingResult = ParseValues(existingJson);
        if (existingResult.Error is not null)
            return new(null, existingResult.Error);
        var merged = existingResult.Values!;

        if (submittedJson is null)
            return new(existingJson, null);

        var submittedResult = ParseValues(submittedJson);
        if (submittedResult.Error is not null)
            return new(null, submittedResult.Error);

        var fields = await db.CategoryTechnicalSpecificationFields
            .AsNoTracking()
            .Include(field => field.Field)
            .Where(field =>
                field.CategoryId == categoryId && field.IsEnabled && !field.IsDeleted &&
                !field.Field.IsDeleted)
            .ToDictionaryAsync(field => field.Field.FieldKey, StringComparer.Ordinal, cancellationToken);

        foreach (var (key, value) in submittedResult.Values!)
        {
            if (fields.ContainsKey(key))
            {
                merged[key] = value;
            }
            else if (!merged.ContainsKey(key))
            {
                return new(null, $"The technical specification field '{key}' is not currently enabled.");
            }
        }

        foreach (var field in fields.Values)
        {
            merged.TryGetValue(field.Field.FieldKey, out var value);
            var hasValue = !IsEmpty(value);
            if (!hasValue || field.IsRequired &&
                field.FieldType.Equals("Checkbox", StringComparison.OrdinalIgnoreCase) &&
                value.ValueKind == JsonValueKind.False)
            {
                if (field.IsRequired)
                    return new(null, $"'{field.Label}' is required.");
                continue;
            }

            var error = ValidateValue(field, value);
            if (error is not null)
                return new(null, error);
        }

        return new(JsonSerializer.Serialize(merged), null);
    }

    private static (string? Label, string? FieldType, string? OptionsJson, string? ValidationRulesJson, string? Error)
        NormalizeInput(TechnicalSpecificationFieldInput input)
    {
        var label = input.Label.Trim();
        if (label.Length == 0 || label.Length > 200)
            return (null, null, null, null, "Field label must contain between 1 and 200 characters.");
        if (!SupportedTypes.TryGetValue(input.FieldType.Trim(), out var normalizedType))
            return (null, null, null, null, "Choose Text, Number, Dropdown, Date, or Checkbox as the field type.");

        var options = (input.Options ?? [])
            .Select(option => option.Trim())
            .Where(option => option.Length > 0)
            .ToArray();
        if (normalizedType.Equals("Dropdown", StringComparison.OrdinalIgnoreCase))
        {
            if (options.Length == 0)
                return (null, null, null, null, "Dropdown fields require at least one option.");
            if (options.Distinct(StringComparer.OrdinalIgnoreCase).Count() != options.Length)
                return (null, null, null, null, "Dropdown options must be unique.");
        }
        else
        {
            options = [];
        }

        var rules = input.ValidationRules;
        if (rules is not null)
        {
            if (rules.Min is not null && rules.Max is not null && rules.Min > rules.Max)
                return (null, null, null, null, "The minimum value cannot be greater than the maximum.");
            if (rules.MinLength < 0 || rules.MaxLength < 0 ||
                rules.MinLength > 4000 || rules.MaxLength > 4000 ||
                rules.MinLength is not null && rules.MaxLength is not null && rules.MinLength > rules.MaxLength)
                return (null, null, null, null, "Text length validation limits are invalid.");
            if (rules.Pattern?.Length > 2000)
                return (null, null, null, null, "The text validation pattern is too long.");
            if (!IsEmptyString(rules.MinDate) && !DateOnly.TryParseExact(
                    rules.MinDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
                return (null, null, null, null, "The minimum date must use YYYY-MM-DD.");
            if (!IsEmptyString(rules.MaxDate) && !DateOnly.TryParseExact(
                    rules.MaxDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
                return (null, null, null, null, "The maximum date must use YYYY-MM-DD.");
            if (!IsEmptyString(rules.MinDate) && !IsEmptyString(rules.MaxDate) &&
                DateOnly.ParseExact(rules.MinDate!, "yyyy-MM-dd", CultureInfo.InvariantCulture) >
                DateOnly.ParseExact(rules.MaxDate!, "yyyy-MM-dd", CultureInfo.InvariantCulture))
                return (null, null, null, null, "The minimum date cannot be later than the maximum date.");
            if (!IsEmptyString(rules.Pattern))
            {
                try
                {
                    _ = new Regex(rules.Pattern!, RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));
                }
                catch (ArgumentException)
                {
                    return (null, null, null, null, "The text validation pattern is invalid.");
                }
            }
        }

        var applicableRules = normalizedType.ToLowerInvariant() switch
        {
            "text" => rules is null ? null : rules with { Min = null, Max = null, MinDate = null, MaxDate = null },
            "number" => rules is null ? null : rules with { MinLength = null, MaxLength = null, Pattern = null, MinDate = null, MaxDate = null },
            "date" => rules is null ? null : rules with { Min = null, Max = null, MinLength = null, MaxLength = null, Pattern = null },
            _ => null
        };
        var rulesJson = applicableRules is null ||
            applicableRules == new TechnicalSpecificationValidationRules()
                ? null
                : JsonSerializer.Serialize(applicableRules);
        return (label, normalizedType, options.Length == 0 ? null : JsonSerializer.Serialize(options), rulesJson, null);
    }

    private static string? ValidateValue(CategoryTechnicalSpecificationField field, JsonElement value)
    {
        var rules = field.ValidationRulesJson is null
            ? null
            : JsonSerializer.Deserialize<TechnicalSpecificationValidationRules>(field.ValidationRulesJson);
        switch (field.FieldType.ToLowerInvariant())
        {
            case "text":
                if (value.ValueKind != JsonValueKind.String)
                    return $"'{field.Label}' must be text.";
                var text = value.GetString()!;
                if (rules?.MinLength is int minLength && text.Length < minLength)
                    return $"'{field.Label}' must contain at least {minLength} characters.";
                if (rules?.MaxLength is int maxLength && text.Length > maxLength)
                    return $"'{field.Label}' must contain no more than {maxLength} characters.";
                if (!IsEmptyString(rules?.Pattern))
                {
                    try
                    {
                        if (!Regex.IsMatch(text, $@"\A(?:{rules!.Pattern})\z", RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100)))
                            return $"'{field.Label}' does not match the required format.";
                    }
                    catch (RegexMatchTimeoutException)
                    {
                        return $"'{field.Label}' validation took too long.";
                    }
                }
                break;
            case "number":
                if (value.ValueKind != JsonValueKind.Number || !value.TryGetDecimal(out var number))
                    return $"'{field.Label}' must be a number.";
                if (rules?.Min is decimal min && number < min)
                    return $"'{field.Label}' must be at least {min.ToString(CultureInfo.InvariantCulture)}.";
                if (rules?.Max is decimal max && number > max)
                    return $"'{field.Label}' must be no more than {max.ToString(CultureInfo.InvariantCulture)}.";
                break;
            case "dropdown":
                if (value.ValueKind != JsonValueKind.String)
                    return $"'{field.Label}' must be one of the configured options.";
                var options = field.OptionsJson is null ? [] : JsonSerializer.Deserialize<string[]>(field.OptionsJson) ?? [];
                if (!options.Contains(value.GetString(), StringComparer.Ordinal))
                    return $"'{field.Label}' must be one of the configured options.";
                break;
            case "date":
                if (value.ValueKind != JsonValueKind.String ||
                    !DateOnly.TryParseExact(value.GetString(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
                    return $"'{field.Label}' must be a valid date.";
                if (DateOnly.TryParseExact(rules?.MinDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var minDate) &&
                    date < minDate)
                    return $"'{field.Label}' must be on or after {rules!.MinDate}.";
                if (DateOnly.TryParseExact(rules?.MaxDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var maxDate) &&
                    date > maxDate)
                    return $"'{field.Label}' must be on or before {rules!.MaxDate}.";
                break;
            case "checkbox":
                if (value.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
                    return $"'{field.Label}' must be checked or unchecked.";
                break;
            default:
                return $"'{field.Label}' has an unsupported field type.";
        }

        return null;
    }

    private static (Dictionary<string, JsonElement>? Values, string? Error) ParseValues(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return (new Dictionary<string, JsonElement>(StringComparer.Ordinal), null);
        try
        {
            using var document = JsonDocument.Parse(json);
            if (document.RootElement.ValueKind != JsonValueKind.Object)
                return (null, "Technical specification values must be a JSON object.");
            var values = new Dictionary<string, JsonElement>(StringComparer.Ordinal);
            foreach (var property in document.RootElement.EnumerateObject())
            {
                if (!values.TryAdd(property.Name, property.Value.Clone()))
                    return (null, $"Technical specification key '{property.Name}' is duplicated.");
            }
            return (values, null);
        }
        catch (JsonException)
        {
            return (null, "Technical specification values contain invalid JSON.");
        }
    }

    private static bool IsEmpty(JsonElement value) =>
        value.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null ||
        value.ValueKind == JsonValueKind.String && string.IsNullOrWhiteSpace(value.GetString());

    private static bool IsEmptyString(string? value) => string.IsNullOrWhiteSpace(value);

    private static TechnicalSpecificationFieldResponse ToResponse(
        CategoryTechnicalSpecificationField assignment)
    {
        var options = assignment.OptionsJson is null
            ? []
            : JsonSerializer.Deserialize<string[]>(assignment.OptionsJson) ?? [];
        var rules = assignment.ValidationRulesJson is null
            ? null
            : JsonSerializer.Deserialize<TechnicalSpecificationValidationRules>(assignment.ValidationRulesJson);
        return new(
            assignment.FieldId,
            assignment.CategoryId,
            assignment.Field.FieldKey,
            assignment.Label,
            assignment.FieldType,
            options,
            assignment.IsRequired,
            rules,
            assignment.DisplayOrder,
            assignment.IsEnabled,
            assignment.IsDeleted);
    }

    private async Task<TechnicalSpecificationFieldResponse> GetResponseAsync(
        string fieldId,
        string categoryId,
        CancellationToken cancellationToken)
    {
        var assignment = await db.CategoryTechnicalSpecificationFields
            .AsNoTracking()
            .Include(item => item.Field)
            .FirstAsync(
                item =>
                    item.FieldId == fieldId &&
                    item.CategoryId == categoryId &&
                    !item.IsDeleted &&
                    !item.Field.IsDeleted,
                cancellationToken);
        return ToResponse(assignment);
    }
}
