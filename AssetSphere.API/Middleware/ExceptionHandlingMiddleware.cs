using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Middleware;

public sealed class ExceptionHandlingMiddleware(
    RequestDelegate next,
    ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (KeyNotFoundException ex)
        {
            await WriteErrorAsync(context, StatusCodes.Status404NotFound, ex.Message);
        }
        catch (ArgumentException ex)
        {
            await WriteErrorAsync(context, StatusCodes.Status400BadRequest, ex.Message);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            logger.LogWarning(ex, "Concurrent AssetSphere update.");
            await WriteErrorAsync(context, StatusCodes.Status409Conflict, "The record changed during this operation. Reload and retry.");
        }
        catch (DbUpdateException ex)
        {
            logger.LogWarning(ex, "AssetSphere database constraint rejected an operation.");
            await WriteErrorAsync(context, StatusCodes.Status409Conflict, "The operation conflicts with existing data or relationships.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled error while processing {Method} {Path}.", context.Request.Method, context.Request.Path);
            await WriteErrorAsync(context, StatusCodes.Status500InternalServerError, "An unexpected server error occurred.");
        }
    }

    private static async Task WriteErrorAsync(HttpContext context, int statusCode, string message)
    {
        if (context.Response.HasStarted)
        {
            return;
        }
        context.Response.Clear();
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new { error = message });
    }
}
