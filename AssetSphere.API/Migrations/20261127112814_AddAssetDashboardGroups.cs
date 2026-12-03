using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AssetSphere.API.Migrations
{
    /// <inheritdoc />
    public partial class AddAssetDashboardGroups : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "asset_dashboard_fields",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    dashboard_status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_dashboard_fields", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_dashboard_fields_category",
                        column: x => x.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "asset_dashboard_subfields",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    field_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_dashboard_subfields", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_dashboard_subfields_field",
                        column: x => x.field_id,
                        principalTable: "asset_dashboard_fields",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "asset_dashboard_subfield_assignments",
                columns: table => new
                {
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    subfield_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_dashboard_subfield_assignments", x => new { x.asset_id, x.subfield_id });
                    table.ForeignKey(
                        name: "FK_asset_dashboard_subfield_assignments_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_asset_dashboard_subfield_assignments_subfield",
                        column: x => x.subfield_id,
                        principalTable: "asset_dashboard_subfields",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "UQ_asset_dashboard_fields_category_status_name",
                table: "asset_dashboard_fields",
                columns: new[] { "category_id", "dashboard_status", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_asset_dashboard_subfield_assignments_subfield_id",
                table: "asset_dashboard_subfield_assignments",
                column: "subfield_id");

            migrationBuilder.CreateIndex(
                name: "UQ_asset_dashboard_subfields_field_name",
                table: "asset_dashboard_subfields",
                columns: new[] { "field_id", "name" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "asset_dashboard_subfield_assignments");

            migrationBuilder.DropTable(
                name: "asset_dashboard_subfields");

            migrationBuilder.DropTable(
                name: "asset_dashboard_fields");
        }
    }
}
