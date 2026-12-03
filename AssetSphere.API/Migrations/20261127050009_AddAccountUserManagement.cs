using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AssetSphere.API.Migrations
{
    public partial class AddAccountUserManagement : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UQ_users_email",
                table: "users");

            migrationBuilder.AlterColumn<string>(
                name: "email",
                table: "users",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(200)",
                oldMaxLength: 200);

            migrationBuilder.AddColumn<string>(
                name: "employee_id",
                table: "users",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_active",
                table: "users",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.Sql(
                """
                UPDATE user_account
                SET employee_id = employee.employee_id
                FROM dbo.users AS user_account
                INNER JOIN dbo.employees AS employee
                    ON employee.email = user_account.email
                WHERE user_account.employee_id IS NULL
                    AND user_account.email IS NOT NULL;

                UPDATE dbo.users
                SET employee_id = UPPER(CONCAT(N'USR-', REPLACE(id, N'usr-', N'')))
                WHERE employee_id IS NULL OR LTRIM(RTRIM(employee_id)) = N'';
                """);

            migrationBuilder.AlterColumn<string>(
                name: "employee_id",
                table: "users",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50,
                oldNullable: true);

            migrationBuilder.CreateTable(
                name: "user_asset_categories",
                columns: table => new
                {
                    user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    created_at = table.Column<DateTime>(
                        type: "datetime2(0)",
                        precision: 0,
                        nullable: false,
                        defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_user_asset_categories", row => new { row.user_id, row.category_id });
                    table.ForeignKey(
                        name: "FK_user_asset_categories_category",
                        column: row => row.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_user_asset_categories_user",
                        column: row => row.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "UQ_users_email",
                table: "users",
                column: "email",
                unique: true,
                filter: "[email] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "UQ_users_employee_id",
                table: "users",
                column: "employee_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_user_asset_categories_category_id",
                table: "user_asset_categories",
                column: "category_id");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_asset_categories");

            migrationBuilder.DropIndex(
                name: "UQ_users_email",
                table: "users");

            migrationBuilder.DropIndex(
                name: "UQ_users_employee_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "employee_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "is_active",
                table: "users");

            migrationBuilder.AlterColumn<string>(
                name: "email",
                table: "users",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(200)",
                oldMaxLength: 200,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "UQ_users_email",
                table: "users",
                column: "email",
                unique: true);
        }
    }
}
