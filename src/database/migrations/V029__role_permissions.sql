/* =========================================================
   PRIMETIX
   V029__role_permissions.sql

   Sistema de permisos por rol y módulo para BackOffice.

   Tablas:
   - AdminModules
   - RolePermissions

   Acciones:
   - CanRead
   - CanCreate
   - CanUpdate
   - CanDelete
   ========================================================= */


/* =========================================================
   1. ADMIN MODULES
   ========================================================= */

IF OBJECT_ID('dbo.AdminModules', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AdminModules
    (
        Id INT IDENTITY(1,1) NOT NULL,

        Code NVARCHAR(100) NOT NULL,
        Name NVARCHAR(150) NOT NULL,
        Description NVARCHAR(500) NULL,

        DisplayOrder INT NOT NULL
            CONSTRAINT DF_AdminModules_DisplayOrder
            DEFAULT (0),

        IsActive BIT NOT NULL
            CONSTRAINT DF_AdminModules_IsActive
            DEFAULT (1),

        CreatedAt DATETIME2 NOT NULL
            CONSTRAINT DF_AdminModules_CreatedAt
            DEFAULT (SYSUTCDATETIME()),

        UpdatedAt DATETIME2 NULL,

        CONSTRAINT PK_AdminModules
            PRIMARY KEY (Id),

        CONSTRAINT UQ_AdminModules_Code
            UNIQUE (Code)
    );
END;
GO


/* =========================================================
   2. ROLE PERMISSIONS
   ========================================================= */

IF OBJECT_ID('dbo.RolePermissions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RolePermissions
    (
        Id INT IDENTITY(1,1) NOT NULL,

        RoleId INT NOT NULL,
        ModuleId INT NOT NULL,

        CanRead BIT NOT NULL
            CONSTRAINT DF_RolePermissions_CanRead
            DEFAULT (0),

        CanCreate BIT NOT NULL
            CONSTRAINT DF_RolePermissions_CanCreate
            DEFAULT (0),

        CanUpdate BIT NOT NULL
            CONSTRAINT DF_RolePermissions_CanUpdate
            DEFAULT (0),

        CanDelete BIT NOT NULL
            CONSTRAINT DF_RolePermissions_CanDelete
            DEFAULT (0),

        CreatedAt DATETIME2 NOT NULL
            CONSTRAINT DF_RolePermissions_CreatedAt
            DEFAULT (SYSUTCDATETIME()),

        UpdatedAt DATETIME2 NULL,

        CONSTRAINT PK_RolePermissions
            PRIMARY KEY (Id),

        CONSTRAINT FK_RolePermissions_Roles
            FOREIGN KEY (RoleId)
            REFERENCES dbo.Roles(Id),

        CONSTRAINT FK_RolePermissions_AdminModules
            FOREIGN KEY (ModuleId)
            REFERENCES dbo.AdminModules(Id),

        CONSTRAINT UQ_RolePermissions_Role_Module
            UNIQUE (RoleId, ModuleId)
    );
END;
GO


/* =========================================================
   3. INDEXES
   ========================================================= */

IF NOT EXISTS
(
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'IX_RolePermissions_RoleId'
        AND object_id = OBJECT_ID('dbo.RolePermissions')
)
BEGIN
    CREATE INDEX IX_RolePermissions_RoleId
        ON dbo.RolePermissions(RoleId);
END;
GO


IF NOT EXISTS
(
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'IX_RolePermissions_ModuleId'
        AND object_id = OBJECT_ID('dbo.RolePermissions')
)
BEGIN
    CREATE INDEX IX_RolePermissions_ModuleId
        ON dbo.RolePermissions(ModuleId);
END;
GO


IF NOT EXISTS
(
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'IX_AdminModules_Active_Order'
        AND object_id = OBJECT_ID('dbo.AdminModules')
)
BEGIN
    CREATE INDEX IX_AdminModules_Active_Order
        ON dbo.AdminModules(IsActive, DisplayOrder);
END;
GO


/* =========================================================
   4. MODULE SEED
   ========================================================= */

/*
   Estado de Cuenta NO se incluye todavía.
*/

DECLARE @Modules TABLE
(
    Code NVARCHAR(100),
    Name NVARCHAR(150),
    Description NVARCHAR(500),
    DisplayOrder INT
);

INSERT INTO @Modules
(
    Code,
    Name,
    Description,
    DisplayOrder
)
VALUES
(
    'dashboard',
    'Dashboard',
    'Resumen general y métricas administrativas',
    10
),
(
    'events',
    'Eventos',
    'Gestión administrativa de eventos',
    20
),
(
    'discounts',
    'Descuentos',
    'Gestión de códigos y reglas de descuento',
    30
),
(
    'sales',
    'Ventas',
    'Consulta y gestión de ventas y anulaciones',
    40
),
(
    'tickets',
    'Tickets',
    'Consulta de tickets emitidos',
    50
),
(
    'ticket_scans',
    'Escaneos',
    'Validación e historial de escaneos de tickets',
    60
),
(
    'guests',
    'Invitados',
    'Gestión de invitados de eventos',
    70
),
(
    'reports',
    'Reportes',
    'Consulta de reportes administrativos',
    80
),
(
    'users',
    'Usuarios',
    'Administración de usuarios del BackOffice',
    90
);


INSERT INTO dbo.AdminModules
(
    Code,
    Name,
    Description,
    DisplayOrder,
    IsActive
)
SELECT
    m.Code,
    m.Name,
    m.Description,
    m.DisplayOrder,
    1
FROM @Modules m
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.AdminModules am
    WHERE am.Code = m.Code
);
GO


/* =========================================================
   5. SUPER ADMIN PERMISSIONS
   ========================================================= */

/*
   Super Administrador:
   acceso completo a todos los módulos.
*/

DECLARE @SuperAdminRoleId INT;

SELECT
    @SuperAdminRoleId = Id
FROM dbo.Roles
WHERE Code = 'super_admin';


IF @SuperAdminRoleId IS NOT NULL
BEGIN
    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @SuperAdminRoleId,
        m.Id,
        1,
        1,
        1,
        1
    FROM dbo.AdminModules m
    WHERE
        m.IsActive = 1
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @SuperAdminRoleId
                AND rp.ModuleId = m.Id
        );
END;
GO


/* =========================================================
   6. ADMIN PERMISSIONS
   ========================================================= */

DECLARE @AdminRoleId INT;

SELECT
    @AdminRoleId = Id
FROM dbo.Roles
WHERE Code = 'admin';


IF @AdminRoleId IS NOT NULL
BEGIN

    /* Dashboard */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        0,
        0,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'dashboard'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Eventos */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        1,
        1,
        1
    FROM dbo.AdminModules
    WHERE
        Code = 'events'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Descuentos */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        1,
        1,
        1
    FROM dbo.AdminModules
    WHERE
        Code = 'discounts'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Ventas */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        0,
        1,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'sales'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Tickets */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        0,
        0,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'tickets'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Escaneos */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        1,
        0,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'ticket_scans'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Invitados */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        1,
        1,
        1
    FROM dbo.AdminModules
    WHERE
        Code = 'guests'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Reportes */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        0,
        0,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'reports'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Usuarios */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @AdminRoleId,
        Id,
        1,
        1,
        1,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'users'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @AdminRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );

END;
GO


/* =========================================================
   7. EDITOR PERMISSIONS
   ========================================================= */

/*
   Editor:

   Dashboard:
   - solo lectura

   Eventos:
   - leer
   - crear
   - actualizar
   - NO eliminar

   El resto queda inicialmente sin acceso.
*/

DECLARE @EditorRoleId INT;

SELECT
    @EditorRoleId = Id
FROM dbo.Roles
WHERE Code = 'editor';


IF @EditorRoleId IS NOT NULL
BEGIN

    /* Dashboard */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @EditorRoleId,
        Id,
        1,
        0,
        0,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'dashboard'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @EditorRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );


    /* Events */

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @EditorRoleId,
        Id,
        1,
        1,
        1,
        0
    FROM dbo.AdminModules
    WHERE
        Code = 'events'
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @EditorRoleId
                AND rp.ModuleId = dbo.AdminModules.Id
        );

END;
GO


/* =========================================================
   8. VIEWER PERMISSIONS
   ========================================================= */

/*
   Visor:
   solamente lectura.

   Podrá ver:
   - Dashboard
   - Eventos
   - Descuentos
   - Ventas
   - Tickets
   - Escaneos
   - Invitados
   - Reportes

   NO podrá:
   - crear
   - editar
   - eliminar

   Usuarios queda sin acceso.
*/

DECLARE @ViewerRoleId INT;

SELECT
    @ViewerRoleId = Id
FROM dbo.Roles
WHERE Code = 'viewer';


IF @ViewerRoleId IS NOT NULL
BEGIN

    INSERT INTO dbo.RolePermissions
    (
        RoleId,
        ModuleId,
        CanRead,
        CanCreate,
        CanUpdate,
        CanDelete
    )
    SELECT
        @ViewerRoleId,
        m.Id,
        1,
        0,
        0,
        0
    FROM dbo.AdminModules m
    WHERE
        m.Code IN
        (
            'dashboard',
            'events',
            'discounts',
            'sales',
            'tickets',
            'ticket_scans',
            'guests',
            'reports'
        )
        AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.RolePermissions rp
            WHERE
                rp.RoleId = @ViewerRoleId
                AND rp.ModuleId = m.Id
        );

END;
GO


/* =========================================================
   9. VERIFICATION
   ========================================================= */

SELECT
    r.Id AS RoleId,
    r.Code AS RoleCode,
    r.Name AS RoleName,

    m.Id AS ModuleId,
    m.Code AS ModuleCode,
    m.Name AS ModuleName,

    rp.CanRead,
    rp.CanCreate,
    rp.CanUpdate,
    rp.CanDelete

FROM dbo.RolePermissions rp

INNER JOIN dbo.Roles r
    ON r.Id = rp.RoleId

INNER JOIN dbo.AdminModules m
    ON m.Id = rp.ModuleId

ORDER BY
    r.Id,
    m.DisplayOrder;
GO