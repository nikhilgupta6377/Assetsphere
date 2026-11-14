using System.Security.Claims;
using System.Text;
using AssetSphere.API.Data;
using AssetSphere.API.Middleware;
using AssetSphere.API.Repositories;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is required.");
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("Configure Jwt:Key with a secret of at least 32 bytes using user-secrets or an environment variable.");
}

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure()));
builder.Services.AddScoped(typeof(IRepository<>), typeof(EfRepository<>));
builder.Services.AddScoped<IAssetSphereService, AssetSphereService>();
builder.Services.AddScoped<IActivityService, ActivityService>();
builder.Services.AddScoped<ITokenService, TokenService>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "AssetSphere",
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "AssetSphere.Client",
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddCors(options => options.AddPolicy("ViteDevelopment", policy =>
{
    var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
        ?? ["http://localhost:5173"];
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
}));

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.SnakeCaseLower;
        options.JsonSerializerOptions.DictionaryKeyPolicy = null;
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var message = context.ModelState.Values
                .SelectMany(value => value.Errors)
                .Select(error => error.ErrorMessage)
                .FirstOrDefault(error => !string.IsNullOrWhiteSpace(error))
                ?? "Request validation failed.";
            return new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(new { error = message });
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var legacyDatabasePath = builder.Configuration["LegacySqlite:Path"];
    legacyDatabasePath = string.IsNullOrWhiteSpace(legacyDatabasePath)
        ? Path.GetFullPath(Path.Combine(app.Environment.ContentRootPath, "..", "data", "assetsphere.db"))
        : Path.GetFullPath(legacyDatabasePath, app.Environment.ContentRootPath);
    var importLegacyData = builder.Configuration.GetValue<bool?>("LegacySqlite:ImportOnStartup")
        ?? app.Environment.IsDevelopment();
    await DatabaseInitializer.InitializeAsync(
        db,
        app.Environment.IsDevelopment(),
        importLegacyData ? legacyDatabasePath : string.Empty,
        app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseInitializer"));
}

app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseCors("ViteDevelopment");
app.UseMiddleware<ChennaiScopeMiddleware>();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapControllers();
app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    system = "AssetSphere Enterprise",
    time = DateTime.UtcNow
})).AllowAnonymous();

app.Run();
