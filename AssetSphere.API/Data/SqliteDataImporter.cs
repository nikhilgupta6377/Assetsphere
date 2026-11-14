using System.Data;
using System.Globalization;
using Microsoft.Data.SqlClient;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Data;

public static class SqliteDataImporter
{
    private const string ImportName = "sqlite-to-sqlserver-v1";

    private static readonly string[] ImportOrder =
    [
        "plants", "departments", "locations", "users", "employees",
        "asset_categories", "asset_models", "vendors", "assets", "asset_specifications",
        "asset_assignments", "asset_requests", "asset_request_allocations", "asset_transfers",
        "maintenance_tickets", "purchase_orders", "purchase_order_items", "audit_sessions",
        "asset_audit_items", "asset_disposals", "notifications", "activity_logs",
        "software_categories", "software_licenses", "license_assignments",
        "license_renewals", "license_requests"
    ];

    public static async Task ImportIfNeededAsync(
        ApplicationDbContext db,
        string sourcePath,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        if (!File.Exists(sourcePath))
        {
            logger.LogInformation("Legacy SQLite database not found at {Path}; skipping import.", sourcePath);
            return;
        }

        await using var target = new SqlConnection(db.Database.GetConnectionString());
        await target.OpenAsync(cancellationToken);
        await using (var createHistory = target.CreateCommand())
        {
            createHistory.CommandText = """
                IF OBJECT_ID(N'dbo.assetsphere_data_imports', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.assetsphere_data_imports
                    (
                        import_name nvarchar(100) NOT NULL PRIMARY KEY,
                        imported_at datetime2(0) NOT NULL,
                        imported_rows int NOT NULL
                    );
                END
                """;
            await createHistory.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var checkHistory = target.CreateCommand())
        {
            checkHistory.CommandText = "SELECT COUNT(*) FROM dbo.assetsphere_data_imports WHERE import_name = @name";
            checkHistory.Parameters.AddWithValue("@name", ImportName);
            if (Convert.ToInt32(await checkHistory.ExecuteScalarAsync(cancellationToken), CultureInfo.InvariantCulture) > 0)
            {
                logger.LogInformation("Legacy SQLite data has already been imported.");
                return;
            }
        }

        var existingRows = await HasDestinationDataAsync(target, cancellationToken);
        if (existingRows)
        {
            logger.LogWarning(
                "SQL Server already contains application rows; the SQLite import was skipped to avoid overwriting or duplicating existing data.");
            return;
        }

        var sqliteConnectionString = new SqliteConnectionStringBuilder
        {
            DataSource = sourcePath,
            Mode = SqliteOpenMode.ReadOnly
        }.ToString();
        await using var source = new SqliteConnection(sqliteConnectionString);
        await source.OpenAsync(cancellationToken);

        await using var transaction = (SqlTransaction)await target.BeginTransactionAsync(cancellationToken);
        var importedRows = 0;
        foreach (var table in ImportOrder)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var sourceColumns = await GetSourceColumnsAsync(source, table, cancellationToken);
            if (sourceColumns.Count == 0)
                continue;

            var destinationColumns = await GetDestinationColumnTypesAsync(target, transaction, table, cancellationToken);
            var columns = sourceColumns
                .Where(destinationColumns.ContainsKey)
                .ToArray();
            if (columns.Length == 0)
                throw new InvalidOperationException(
                    $"SQLite table '{table}' has no columns in the SQL Server schema; import was stopped.");

            await using var read = source.CreateCommand();
            read.CommandText = $"SELECT * FROM {QuoteSqlite(table)}";
            await using var reader = await read.ExecuteReaderAsync(cancellationToken);
            var sourceOrdinals = columns.ToDictionary(
                column => column,
                reader.GetOrdinal,
                StringComparer.OrdinalIgnoreCase);
            var tableRows = 0;
            var insert = new SqlCommand(
                $"INSERT INTO [dbo].{QuoteSqlServer(table)} ({string.Join(", ", columns.Select(QuoteSqlServer))}) " +
                $"VALUES ({string.Join(", ", columns.Select((_, index) => $"@p{index}"))})",
                target,
                transaction);
            for (var index = 0; index < columns.Length; index++)
                insert.Parameters.Add(new SqlParameter($"@p{index}", SqlDbType.NVarChar));

            await using (insert)
            {
                while (await reader.ReadAsync(cancellationToken))
                {
                    for (var index = 0; index < columns.Length; index++)
                    {
                        var value = reader.GetValue(sourceOrdinals[columns[index]]);
                        insert.Parameters[index].SqlDbType = GetSqlType(destinationColumns[columns[index]]);
                        insert.Parameters[index].Value = ConvertValue(value, destinationColumns[columns[index]]);
                    }

                    await insert.ExecuteNonQueryAsync(cancellationToken);
                    importedRows++;
                    tableRows++;
                }
            }

            logger.LogInformation("Imported {RowCount} rows from SQLite table {Table}.", tableRows, table);
        }

        await using (var recordImport = target.CreateCommand())
        {
            recordImport.Transaction = transaction;
            recordImport.CommandText = """
                INSERT INTO dbo.assetsphere_data_imports (import_name, imported_at, imported_rows)
                VALUES (@name, SYSUTCDATETIME(), @rows)
                """;
            recordImport.Parameters.AddWithValue("@name", ImportName);
            recordImport.Parameters.AddWithValue("@rows", importedRows);
            await recordImport.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        logger.LogInformation("Imported {RowCount} total rows from the legacy SQLite database.", importedRows);
    }

    private static async Task<bool> HasDestinationDataAsync(
        SqlConnection connection,
        CancellationToken cancellationToken)
    {
        await using var command = connection.CreateCommand();
        var tableChecks = ImportOrder.Select(table => $"EXISTS (SELECT 1 FROM [dbo].{QuoteSqlServer(table)})");
        command.CommandText = $"SELECT CASE WHEN {string.Join(" OR ", tableChecks)} THEN 1 ELSE 0 END";
        return Convert.ToInt32(await command.ExecuteScalarAsync(cancellationToken), CultureInfo.InvariantCulture) != 0;
    }

    private static async Task<List<string>> GetSourceColumnsAsync(
        SqliteConnection connection,
        string table,
        CancellationToken cancellationToken)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = $"PRAGMA table_info({QuoteSqlite(table)})";
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var columns = new List<string>();
        while (await reader.ReadAsync(cancellationToken))
            columns.Add(reader.GetString(1));
        return columns;
    }

    private static async Task<Dictionary<string, string>> GetDestinationColumnTypesAsync(
        SqlConnection connection,
        SqlTransaction transaction,
        string table,
        CancellationToken cancellationToken)
    {
        await using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SELECT COLUMN_NAME, DATA_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = N'dbo' AND TABLE_NAME = @table
            """;
        command.Parameters.AddWithValue("@table", table);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var columns = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        while (await reader.ReadAsync(cancellationToken))
            columns.Add(reader.GetString(0), reader.GetString(1));
        return columns;
    }

    private static SqlDbType GetSqlType(string dataType) =>
        dataType.ToLowerInvariant() switch
        {
            "bigint" => SqlDbType.BigInt,
            "bit" => SqlDbType.Bit,
            "date" => SqlDbType.Date,
            "datetime" => SqlDbType.DateTime,
            "datetime2" => SqlDbType.DateTime2,
            "decimal" or "numeric" => SqlDbType.Decimal,
            "float" => SqlDbType.Float,
            "int" => SqlDbType.Int,
            "money" or "smallmoney" => SqlDbType.Money,
            "real" => SqlDbType.Real,
            "smalldatetime" => SqlDbType.SmallDateTime,
            "smallint" => SqlDbType.SmallInt,
            "time" => SqlDbType.Time,
            "tinyint" => SqlDbType.TinyInt,
            "uniqueidentifier" => SqlDbType.UniqueIdentifier,
            "varbinary" or "binary" or "image" => SqlDbType.VarBinary,
            _ => SqlDbType.NVarChar
        };

    private static object ConvertValue(object value, string dataType)
    {
        if (value is DBNull)
            return DBNull.Value;

        var type = dataType.ToLowerInvariant();
        if (type is "date" or "datetime" or "datetime2" or "smalldatetime")
        {
            if (value is DateTime dateTime)
                return type == "date" ? dateTime.Date : dateTime;
            var parsedDate = DateTime.Parse(
                Convert.ToString(value, CultureInfo.InvariantCulture)!,
                CultureInfo.InvariantCulture,
                DateTimeStyles.AllowWhiteSpaces | DateTimeStyles.RoundtripKind);
            return type == "date" ? parsedDate.Date : parsedDate;
        }
        if (type == "bit")
            return value is bool boolean ? boolean : Convert.ToInt64(value, CultureInfo.InvariantCulture) != 0;
        if (type is "decimal" or "numeric" or "money" or "smallmoney")
            return Convert.ToDecimal(value, CultureInfo.InvariantCulture);
        if (type is "int" or "smallint" or "tinyint" or "bigint")
            return type switch
            {
                "int" => Convert.ToInt32(value, CultureInfo.InvariantCulture),
                "smallint" => Convert.ToInt16(value, CultureInfo.InvariantCulture),
                "tinyint" => Convert.ToByte(value, CultureInfo.InvariantCulture),
                _ => Convert.ToInt64(value, CultureInfo.InvariantCulture)
            };
        if (type == "float")
            return Convert.ToDouble(value, CultureInfo.InvariantCulture);
        if (type == "real")
            return Convert.ToSingle(value, CultureInfo.InvariantCulture);
        if (type == "uniqueidentifier")
            return value is Guid guid ? guid : Guid.Parse(Convert.ToString(value, CultureInfo.InvariantCulture)!);
        if (type is "varbinary" or "binary" or "image")
            return value is byte[] bytes ? bytes : Convert.FromBase64String(Convert.ToString(value, CultureInfo.InvariantCulture)!);
        return Convert.ToString(value, CultureInfo.InvariantCulture) ?? string.Empty;
    }

    private static string QuoteSqlite(string identifier) =>
        $"\"{identifier.Replace("\"", "\"\"", StringComparison.Ordinal)}\"";

    private static string QuoteSqlServer(string identifier) =>
        $"[{identifier.Replace("]", "]]", StringComparison.Ordinal)}]";
}
