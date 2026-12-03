using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AssetSphere.API.Migrations
{
    /// <inheritdoc />
    public partial class AddDashboardLocationAssignment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "dashboard_location_id",
                table: "assets",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_assets_dashboard_location_id",
                table: "assets",
                column: "dashboard_location_id");

            migrationBuilder.AddForeignKey(
                name: "FK_assets_dashboard_location",
                table: "assets",
                column: "dashboard_location_id",
                principalTable: "asset_dashboard_fields",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_assets_dashboard_location",
                table: "assets");

            migrationBuilder.DropIndex(
                name: "IX_assets_dashboard_location_id",
                table: "assets");

            migrationBuilder.DropColumn(
                name: "dashboard_location_id",
                table: "assets");
        }
    }
}
