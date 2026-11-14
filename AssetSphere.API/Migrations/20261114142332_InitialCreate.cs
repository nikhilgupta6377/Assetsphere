using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AssetSphere.API.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "activity_logs",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    user_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    action = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    entity_type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    entity_id = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    entity_reference = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    previous_values = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    new_values = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    timestamp = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_activity_logs", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "asset_categories",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    code = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    prefix = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    icon = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_categories", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "notifications",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    title = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    message = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    type = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "info"),
                    link = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    is_read = table.Column<bool>(type: "bit", nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_notifications", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "plants",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    address = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    city = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    state = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    contact_person = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    phone = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_plants", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "software_categories",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    code = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    icon = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_software_categories", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "vendors",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    code = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    contact_person = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    phone = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    address = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    categories_supplied = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    rating = table.Column<decimal>(type: "decimal(3,2)", nullable: true, defaultValue: 4.5m),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_vendors", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "asset_models",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    brand = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    model_name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    manufacturer = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    default_specs_json = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_models", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_models_category",
                        column: x => x.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_requests",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    request_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    requester_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    requester_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    required_location = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    quantity = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    required_date = table.Column<DateOnly>(type: "date", nullable: false),
                    specifications = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    purpose = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    priority = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Medium"),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Requested"),
                    rejection_remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    approved_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    approved_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_requests", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_requests_category",
                        column: x => x.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_requests_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "audit_sessions",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    audit_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    title = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    scope_category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    auditor_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Planned"),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    completion_date = table.Column<DateOnly>(type: "date", nullable: true),
                    notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_audit_sessions", x => x.id);
                    table.ForeignKey(
                        name: "FK_audit_sessions_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "departments",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    head_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_departments", x => x.id);
                    table.ForeignKey(
                        name: "FK_departments_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "employees",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    full_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    department = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    designation = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    phone = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_employees", x => x.id);
                    table.ForeignKey(
                        name: "FK_employees_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "locations",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    building = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    floor = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    room = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    rack = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    is_store = table.Column<bool>(type: "bit", nullable: false),
                    description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_locations", x => x.id);
                    table.ForeignKey(
                        name: "FK_locations_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "purchase_orders",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    po_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    vendor_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    order_date = table.Column<DateOnly>(type: "date", nullable: false),
                    expected_delivery_date = table.Column<DateOnly>(type: "date", nullable: true),
                    actual_delivery_date = table.Column<DateOnly>(type: "date", nullable: true),
                    total_amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Draft"),
                    created_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_purchase_orders", x => x.id);
                    table.ForeignKey(
                        name: "FK_po_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_po_vendor",
                        column: x => x.vendor_id,
                        principalTable: "vendors",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    password_hash = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    full_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    role = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    avatar_url = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_users", x => x.id);
                    table.ForeignKey(
                        name: "FK_users_department",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_users_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "assets",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    asset_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    serial_number = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    barcode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    name = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    model_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    brand = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    model = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    location_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    condition = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Good"),
                    purchase_date = table.Column<DateOnly>(type: "date", nullable: true),
                    purchase_cost = table.Column<decimal>(type: "decimal(18,2)", nullable: true, defaultValue: 0m),
                    vendor_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    po_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    invoice_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    warranty_start = table.Column<DateOnly>(type: "date", nullable: true),
                    warranty_expiry = table.Column<DateOnly>(type: "date", nullable: true),
                    amc_details = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    assigned_to_employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    assigned_date = table.Column<DateOnly>(type: "date", nullable: true),
                    current_custodian = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    image_url = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    qr_code_data = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    is_deleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_assets", x => x.id);
                    table.ForeignKey(
                        name: "FK_assets_category",
                        column: x => x.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_assets_location",
                        column: x => x.location_id,
                        principalTable: "locations",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_assets_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_assets_vendor",
                        column: x => x.vendor_id,
                        principalTable: "vendors",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "purchase_order_items",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    po_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    model_name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    quantity = table.Column<int>(type: "int", nullable: false),
                    unit_price = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    received_quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_purchase_order_items", x => x.id);
                    table.ForeignKey(
                        name: "FK_poi_category",
                        column: x => x.category_id,
                        principalTable: "asset_categories",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_poi_po",
                        column: x => x.po_id,
                        principalTable: "purchase_orders",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "software_licenses",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    license_code = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    software_name = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    publisher = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    version = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    license_type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    license_model = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    license_key = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    total_purchased = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    assigned_count = table.Column<int>(type: "int", nullable: false),
                    available_count = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    purchase_date = table.Column<DateOnly>(type: "date", nullable: false),
                    activation_date = table.Column<DateOnly>(type: "date", nullable: true),
                    expiry_date = table.Column<DateOnly>(type: "date", nullable: true),
                    renewal_date = table.Column<DateOnly>(type: "date", nullable: true),
                    cost = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    vendor_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    vendor_name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    invoice_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    po_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    cost_center = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    responsible_admin_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active"),
                    is_deleted = table.Column<bool>(type: "bit", nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_software_licenses", x => x.id);
                    table.ForeignKey(
                        name: "FK_sl_admin",
                        column: x => x.responsible_admin_id,
                        principalTable: "users",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_sl_category",
                        column: x => x.category_id,
                        principalTable: "software_categories",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_sl_department",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_sl_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_sl_vendor",
                        column: x => x.vendor_id,
                        principalTable: "vendors",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_assignments",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    assignment_date = table.Column<DateOnly>(type: "date", nullable: false),
                    expected_return_date = table.Column<DateOnly>(type: "date", nullable: true),
                    actual_return_date = table.Column<DateOnly>(type: "date", nullable: true),
                    assignment_type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    handover_remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    assigned_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    return_condition = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    return_remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    received_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active"),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_assignments", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_assign_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_assign_employee",
                        column: x => x.employee_id,
                        principalTable: "employees",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_assign_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_audit_items",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    audit_session_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    expected_location_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    expected_employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    scanned_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    scanned_location_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    scanned_employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    verification_status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Pending"),
                    condition = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    discrepancy_notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_audit_items", x => x.id);
                    table.ForeignKey(
                        name: "FK_audit_items_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_audit_items_session",
                        column: x => x.audit_session_id,
                        principalTable: "audit_sessions",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_disposals",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    retirement_reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    retirement_date = table.Column<DateOnly>(type: "date", nullable: false),
                    asset_condition = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    data_wiping_confirmed = table.Column<bool>(type: "bit", nullable: false),
                    disposal_method = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    scrap_value = table.Column<decimal>(type: "decimal(18,2)", nullable: true, defaultValue: 0m),
                    disposal_vendor = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    approved_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_disposals", x => x.id);
                    table.ForeignKey(
                        name: "FK_disposals_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_request_allocations",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    request_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    allocated_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    allocated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_request_alloc", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_req_alloc_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_req_alloc_request",
                        column: x => x.request_id,
                        principalTable: "asset_requests",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_specifications",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    processor = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    ram = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    storage = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    os = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    ip_address = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    mac_address = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    hostname = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    port_count = table.Column<int>(type: "int", nullable: true),
                    custom_specs_json = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_specifications", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_specs_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "asset_transfers",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    transfer_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    from_plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    to_plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    from_location_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    to_location_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    from_custodian_id = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    to_custodian_id = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    transfer_date = table.Column<DateOnly>(type: "date", nullable: false),
                    reason = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Initiated"),
                    initiated_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    approved_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    received_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    dispatch_date = table.Column<DateOnly>(type: "date", nullable: true),
                    completion_date = table.Column<DateOnly>(type: "date", nullable: true),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_asset_transfers", x => x.id);
                    table.ForeignKey(
                        name: "FK_asset_transfers_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_transfers_from",
                        column: x => x.from_plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_asset_transfers_to",
                        column: x => x.to_plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "maintenance_tickets",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ticket_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    reported_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    problem_description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    priority = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Medium"),
                    assigned_technician_name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    reported_date = table.Column<DateOnly>(type: "date", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: true),
                    completion_date = table.Column<DateOnly>(type: "date", nullable: true),
                    vendor_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    repair_cost = table.Column<decimal>(type: "decimal(18,2)", nullable: true, defaultValue: 0m),
                    spare_parts = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    resolution_notes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Open"),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_maintenance_tickets", x => x.id);
                    table.ForeignKey(
                        name: "FK_maint_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_maint_vendor",
                        column: x => x.vendor_id,
                        principalTable: "vendors",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "license_assignments",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    license_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    assignment_date = table.Column<DateOnly>(type: "date", nullable: false),
                    expiry_date = table.Column<DateOnly>(type: "date", nullable: true),
                    assigned_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Active"),
                    released_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    released_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    release_remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_license_assignments", x => x.id);
                    table.ForeignKey(
                        name: "FK_la_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_la_assigned_by",
                        column: x => x.assigned_by_user_id,
                        principalTable: "users",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_la_department",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_la_employee",
                        column: x => x.employee_id,
                        principalTable: "employees",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_la_license",
                        column: x => x.license_id,
                        principalTable: "software_licenses",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_la_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "license_renewals",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    license_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    previous_expiry_date = table.Column<DateOnly>(type: "date", nullable: true),
                    new_expiry_date = table.Column<DateOnly>(type: "date", nullable: false),
                    renewal_date = table.Column<DateOnly>(type: "date", nullable: false),
                    cost = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    vendor_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    po_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    invoice_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    renewal_status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Completed"),
                    renewed_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_license_renewals", x => x.id);
                    table.ForeignKey(
                        name: "FK_lr_license",
                        column: x => x.license_id,
                        principalTable: "software_licenses",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lr_renewed_by",
                        column: x => x.renewed_by_user_id,
                        principalTable: "users",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lr_vendor",
                        column: x => x.vendor_id,
                        principalTable: "vendors",
                        principalColumn: "id");
                });

            migrationBuilder.CreateTable(
                name: "license_requests",
                columns: table => new
                {
                    id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    request_number = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    requester_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    employee_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    software_name = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    category_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    license_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    asset_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    plant_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    department_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    purpose = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    priority = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Medium"),
                    status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false, defaultValue: "Requested"),
                    rejection_remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    approved_by_user_id = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    approved_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    allocated_assignment_id = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    remarks = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())"),
                    updated_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false, defaultValueSql: "(sysdatetime())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_license_requests", x => x.id);
                    table.ForeignKey(
                        name: "FK_lreq_allocation",
                        column: x => x.allocated_assignment_id,
                        principalTable: "license_assignments",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_approver",
                        column: x => x.approved_by_user_id,
                        principalTable: "users",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_asset",
                        column: x => x.asset_id,
                        principalTable: "assets",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_category",
                        column: x => x.category_id,
                        principalTable: "software_categories",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_department",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_employee",
                        column: x => x.employee_id,
                        principalTable: "employees",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_license",
                        column: x => x.license_id,
                        principalTable: "software_licenses",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_plant",
                        column: x => x.plant_id,
                        principalTable: "plants",
                        principalColumn: "id");
                    table.ForeignKey(
                        name: "FK_lreq_requester",
                        column: x => x.requester_user_id,
                        principalTable: "users",
                        principalColumn: "id");
                });

            migrationBuilder.CreateIndex(
                name: "idx_activity_timestamp",
                table: "activity_logs",
                column: "timestamp");

            migrationBuilder.CreateIndex(
                name: "idx_assignments_asset",
                table: "asset_assignments",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "idx_assignments_emp",
                table: "asset_assignments",
                column: "employee_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_assignments_plant_id",
                table: "asset_assignments",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_audit_items_asset_id",
                table: "asset_audit_items",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_audit_items_audit_session_id",
                table: "asset_audit_items",
                column: "audit_session_id");

            migrationBuilder.CreateIndex(
                name: "UQ_asset_categories_code",
                table: "asset_categories",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_asset_categories_name",
                table: "asset_categories",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_asset_disposals_asset",
                table: "asset_disposals",
                column: "asset_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_asset_models_category_id",
                table: "asset_models",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_request_allocations_asset_id",
                table: "asset_request_allocations",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_request_allocations_request_id",
                table: "asset_request_allocations",
                column: "request_id");

            migrationBuilder.CreateIndex(
                name: "idx_requests_plant",
                table: "asset_requests",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "idx_requests_status",
                table: "asset_requests",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_asset_requests_category_id",
                table: "asset_requests",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "UQ_asset_requests_number",
                table: "asset_requests",
                column: "request_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_asset_specs_asset",
                table: "asset_specifications",
                column: "asset_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_asset_transfers_asset_id",
                table: "asset_transfers",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_transfers_from_plant_id",
                table: "asset_transfers",
                column: "from_plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_asset_transfers_to_plant_id",
                table: "asset_transfers",
                column: "to_plant_id");

            migrationBuilder.CreateIndex(
                name: "UQ_asset_transfers_number",
                table: "asset_transfers",
                column: "transfer_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "idx_assets_category",
                table: "assets",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "idx_assets_plant",
                table: "assets",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "idx_assets_serial",
                table: "assets",
                column: "serial_number");

            migrationBuilder.CreateIndex(
                name: "idx_assets_status",
                table: "assets",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_assets_location_id",
                table: "assets",
                column: "location_id");

            migrationBuilder.CreateIndex(
                name: "IX_assets_vendor_id",
                table: "assets",
                column: "vendor_id");

            migrationBuilder.CreateIndex(
                name: "UQ_assets_number",
                table: "assets",
                column: "asset_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_audit_sessions_plant_id",
                table: "audit_sessions",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "UQ_audit_sessions_number",
                table: "audit_sessions",
                column: "audit_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_departments_plant_id",
                table: "departments",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_employees_plant_id",
                table: "employees",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "UQ_employees_email",
                table: "employees",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_employees_empid",
                table: "employees",
                column: "employee_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "idx_lic_assignments_asset",
                table: "license_assignments",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "idx_lic_assignments_emp",
                table: "license_assignments",
                column: "employee_id");

            migrationBuilder.CreateIndex(
                name: "idx_lic_assignments_lic",
                table: "license_assignments",
                column: "license_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_assignments_assigned_by_user_id",
                table: "license_assignments",
                column: "assigned_by_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_assignments_department_id",
                table: "license_assignments",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_assignments_plant_id",
                table: "license_assignments",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_renewals_license_id",
                table: "license_renewals",
                column: "license_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_renewals_renewed_by_user_id",
                table: "license_renewals",
                column: "renewed_by_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_renewals_vendor_id",
                table: "license_renewals",
                column: "vendor_id");

            migrationBuilder.CreateIndex(
                name: "idx_lic_requests_status",
                table: "license_requests",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_allocated_assignment_id",
                table: "license_requests",
                column: "allocated_assignment_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_approved_by_user_id",
                table: "license_requests",
                column: "approved_by_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_asset_id",
                table: "license_requests",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_category_id",
                table: "license_requests",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_department_id",
                table: "license_requests",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_employee_id",
                table: "license_requests",
                column: "employee_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_license_id",
                table: "license_requests",
                column: "license_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_plant_id",
                table: "license_requests",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_license_requests_requester_user_id",
                table: "license_requests",
                column: "requester_user_id");

            migrationBuilder.CreateIndex(
                name: "UQ_license_requests_number",
                table: "license_requests",
                column: "request_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_locations_plant_id",
                table: "locations",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "idx_maintenance_asset",
                table: "maintenance_tickets",
                column: "asset_id");

            migrationBuilder.CreateIndex(
                name: "IX_maintenance_tickets_vendor_id",
                table: "maintenance_tickets",
                column: "vendor_id");

            migrationBuilder.CreateIndex(
                name: "UQ_maintenance_ticket_number",
                table: "maintenance_tickets",
                column: "ticket_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_plants_code",
                table: "plants",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_purchase_order_items_category_id",
                table: "purchase_order_items",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "IX_purchase_order_items_po_id",
                table: "purchase_order_items",
                column: "po_id");

            migrationBuilder.CreateIndex(
                name: "IX_purchase_orders_plant_id",
                table: "purchase_orders",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "IX_purchase_orders_vendor_id",
                table: "purchase_orders",
                column: "vendor_id");

            migrationBuilder.CreateIndex(
                name: "UQ_purchase_orders_number",
                table: "purchase_orders",
                column: "po_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_software_categories_code",
                table: "software_categories",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_software_categories_name",
                table: "software_categories",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "idx_licenses_category",
                table: "software_licenses",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "idx_licenses_expiry",
                table: "software_licenses",
                column: "expiry_date");

            migrationBuilder.CreateIndex(
                name: "idx_licenses_plant",
                table: "software_licenses",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "idx_licenses_status",
                table: "software_licenses",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_software_licenses_department_id",
                table: "software_licenses",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_software_licenses_responsible_admin_id",
                table: "software_licenses",
                column: "responsible_admin_id");

            migrationBuilder.CreateIndex(
                name: "IX_software_licenses_vendor_id",
                table: "software_licenses",
                column: "vendor_id");

            migrationBuilder.CreateIndex(
                name: "UQ_software_licenses_code",
                table: "software_licenses",
                column: "license_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_users_department_id",
                table: "users",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "IX_users_plant_id",
                table: "users",
                column: "plant_id");

            migrationBuilder.CreateIndex(
                name: "UQ_users_email",
                table: "users",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_vendors_code",
                table: "vendors",
                column: "code",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "activity_logs");

            migrationBuilder.DropTable(
                name: "asset_assignments");

            migrationBuilder.DropTable(
                name: "asset_audit_items");

            migrationBuilder.DropTable(
                name: "asset_disposals");

            migrationBuilder.DropTable(
                name: "asset_models");

            migrationBuilder.DropTable(
                name: "asset_request_allocations");

            migrationBuilder.DropTable(
                name: "asset_specifications");

            migrationBuilder.DropTable(
                name: "asset_transfers");

            migrationBuilder.DropTable(
                name: "license_renewals");

            migrationBuilder.DropTable(
                name: "license_requests");

            migrationBuilder.DropTable(
                name: "maintenance_tickets");

            migrationBuilder.DropTable(
                name: "notifications");

            migrationBuilder.DropTable(
                name: "purchase_order_items");

            migrationBuilder.DropTable(
                name: "audit_sessions");

            migrationBuilder.DropTable(
                name: "asset_requests");

            migrationBuilder.DropTable(
                name: "license_assignments");

            migrationBuilder.DropTable(
                name: "purchase_orders");

            migrationBuilder.DropTable(
                name: "assets");

            migrationBuilder.DropTable(
                name: "employees");

            migrationBuilder.DropTable(
                name: "software_licenses");

            migrationBuilder.DropTable(
                name: "asset_categories");

            migrationBuilder.DropTable(
                name: "locations");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "software_categories");

            migrationBuilder.DropTable(
                name: "vendors");

            migrationBuilder.DropTable(
                name: "departments");

            migrationBuilder.DropTable(
                name: "plants");
        }
    }
}
