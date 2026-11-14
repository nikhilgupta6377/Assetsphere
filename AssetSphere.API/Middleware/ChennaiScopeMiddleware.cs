using System.Text.Json;
using AssetSphere.API.Services;

namespace AssetSphere.API.Middleware;

public sealed class ChennaiScopeMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        if (!context.Request.Path.StartsWithSegments("/api"))
        {
            await next(context);
            return;
        }

        foreach (var query in context.Request.Query)
        {
            if ((query.Key.Equals("plant_id", StringComparison.OrdinalIgnoreCase) ||
                 query.Key.EndsWith("_plant_id", StringComparison.OrdinalIgnoreCase)) &&
                query.Value.Any(value =>
                    !string.IsNullOrWhiteSpace(value) &&
                    !value.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase) &&
                    !value.Equals("all", StringComparison.OrdinalIgnoreCase)))
            {
                await WriteForbiddenAsync(context);
                return;
            }
        }

        if (context.Request.HasJsonContentType() && context.Request.ContentLength is > 0)
        {
            context.Request.EnableBuffering();
            try
            {
                using var document = await JsonDocument.ParseAsync(context.Request.Body, cancellationToken: context.RequestAborted);
                if (!ContainsForeignPlant(document.RootElement))
                {
                    context.Request.Body.Position = 0;
                    await next(context);
                    return;
                }

                await WriteForbiddenAsync(context);
                return;
            }
            catch (JsonException)
            {
                context.Request.Body.Position = 0;
            }
        }

        await next(context);
    }

    private static bool ContainsForeignPlant(JsonElement element)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in element.EnumerateObject())
            {
                if (property.Name.EndsWith("_plant_id", StringComparison.OrdinalIgnoreCase) ||
                    property.Name.Equals("plant_id", StringComparison.OrdinalIgnoreCase))
                {
                    if (property.Value.ValueKind == JsonValueKind.String)
                    {
                        var value = property.Value.GetString();
                        if (!string.IsNullOrWhiteSpace(value) &&
                            !value.Equals(PlantScope.PlantId, StringComparison.OrdinalIgnoreCase) &&
                            !value.Equals("all", StringComparison.OrdinalIgnoreCase))
                        {
                            return true;
                        }
                    }
                }

                if (ContainsForeignPlant(property.Value))
                {
                    return true;
                }
            }
        }
        else if (element.ValueKind == JsonValueKind.Array)
        {
            return element.EnumerateArray().Any(ContainsForeignPlant);
        }
        return false;
    }

    private static async Task WriteForbiddenAsync(HttpContext context)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new { error = "Only Chennai Plant is available in this system." });
    }
}
