/* =========================================================
   GRED TICKETS
   V032__news_articles.sql

   News management:
   - Articles
   - SEO metadata
   - Thumbnail / cover
   - Draft / published status
   - BackOffice permissions
   ========================================================= */


/* =========================================================
   1. NEWS ARTICLES
   ========================================================= */

IF OBJECT_ID('dbo.NewsArticles', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.NewsArticles
    (
        Id BIGINT IDENTITY(1,1) NOT NULL,

        Title NVARCHAR(250) NOT NULL,
        Slug NVARCHAR(300) NOT NULL,

        SeoTitle NVARCHAR(250) NULL,

        ThumbnailUrl NVARCHAR(1000) NULL,
        CoverImageUrl NVARCHAR(1000) NULL,

        Excerpt NVARCHAR(1000) NULL,

        Region NVARCHAR(100) NULL,
        Category NVARCHAR(100) NULL,

        Author NVARCHAR(200) NULL,
        ReadTime NVARCHAR(50) NULL,

        BodyJson NVARCHAR(MAX) NOT NULL
            CONSTRAINT DF_NewsArticles_BodyJson
            DEFAULT (N'[]'),

        RelatedEventsJson NVARCHAR(MAX) NULL,
        KeywordsJson NVARCHAR(MAX) NULL,

        IsFeatured BIT NOT NULL
            CONSTRAINT DF_NewsArticles_IsFeatured
            DEFAULT (0),

        Status NVARCHAR(20) NOT NULL
            CONSTRAINT DF_NewsArticles_Status
            DEFAULT (N'draft'),

        PublishedAt DATETIME2(0) NULL,

        CreatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_NewsArticles_CreatedAt
            DEFAULT SYSUTCDATETIME(),

        UpdatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_NewsArticles_UpdatedAt
            DEFAULT SYSUTCDATETIME(),

        CreatedBy UNIQUEIDENTIFIER NULL,
        UpdatedBy UNIQUEIDENTIFIER NULL,

        IsDeleted BIT NOT NULL
            CONSTRAINT DF_NewsArticles_IsDeleted
            DEFAULT (0),

        DeletedAt DATETIME2(0) NULL,
        DeletedBy UNIQUEIDENTIFIER NULL,

        CONSTRAINT PK_NewsArticles
            PRIMARY KEY CLUSTERED (Id),

        CONSTRAINT UQ_NewsArticles_Slug
            UNIQUE (Slug),

        CONSTRAINT CK_NewsArticles_Status
            CHECK (
                Status IN (
                    'draft',
                    'published'
                )
            ),

        CONSTRAINT CK_NewsArticles_BodyJson
            CHECK (ISJSON(BodyJson) = 1),

        CONSTRAINT CK_NewsArticles_RelatedEventsJson
            CHECK (
                RelatedEventsJson IS NULL
                OR ISJSON(RelatedEventsJson) = 1
            ),

        CONSTRAINT CK_NewsArticles_KeywordsJson
            CHECK (
                KeywordsJson IS NULL
                OR ISJSON(KeywordsJson) = 1
            ),

        CONSTRAINT FK_NewsArticles_CreatedBy
            FOREIGN KEY (CreatedBy)
            REFERENCES dbo.AdminUsers(Id),

        CONSTRAINT FK_NewsArticles_UpdatedBy
            FOREIGN KEY (UpdatedBy)
            REFERENCES dbo.AdminUsers(Id),

        CONSTRAINT FK_NewsArticles_DeletedBy
            FOREIGN KEY (DeletedBy)
            REFERENCES dbo.AdminUsers(Id)
    );
END;
GO


/* =========================================================
   2. INDEXES
   ========================================================= */

IF NOT EXISTS
(
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'IX_NewsArticles_Public'
        AND object_id = OBJECT_ID('dbo.NewsArticles')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_NewsArticles_Public
        ON dbo.NewsArticles
        (
            Status,
            IsDeleted,
            PublishedAt
        );
END;
GO


IF NOT EXISTS
(
    SELECT 1
    FROM sys.indexes
    WHERE
        name = 'IX_NewsArticles_Featured'
        AND object_id = OBJECT_ID('dbo.NewsArticles')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_NewsArticles_Featured
        ON dbo.NewsArticles
        (
            IsFeatured,
            Status,
            IsDeleted
        );
END;
GO


/* =========================================================
   3. NEWS ADMIN MODULE
   ========================================================= */

IF EXISTS
(
    SELECT 1
    FROM sys.tables
    WHERE
        name = 'AdminModules'
        AND schema_id = SCHEMA_ID('dbo')
)
AND NOT EXISTS
(
    SELECT 1
    FROM dbo.AdminModules
    WHERE Code = 'news'
)
BEGIN
    INSERT INTO dbo.AdminModules
    (
        Code,
        Name,
        Description,
        DisplayOrder,
        IsActive
    )
    VALUES
    (
        'news',
        N'Noticias',
        N'Creación, edición y publicación de noticias',
        75,
        1
    );
END;
GO


/* =========================================================
   4. SUPER ADMIN NEWS PERMISSIONS
   ========================================================= */

DECLARE @SuperAdminRoleId INT;
DECLARE @NewsModuleId INT;

SELECT @SuperAdminRoleId = Id
FROM dbo.Roles
WHERE Code = 'super_admin';

SELECT @NewsModuleId = Id
FROM dbo.AdminModules
WHERE Code = 'news';

IF
    @SuperAdminRoleId IS NOT NULL
    AND @NewsModuleId IS NOT NULL
    AND NOT EXISTS
    (
        SELECT 1
        FROM dbo.RolePermissions
        WHERE
            RoleId = @SuperAdminRoleId
            AND ModuleId = @NewsModuleId
    )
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
    VALUES
    (
        @SuperAdminRoleId,
        @NewsModuleId,
        1,
        1,
        1,
        1
    );
END;
GO


/* =========================================================
   5. ADMIN NEWS PERMISSIONS
   ========================================================= */

DECLARE @AdminRoleId INT;
DECLARE @AdminNewsModuleId INT;

SELECT @AdminRoleId = Id
FROM dbo.Roles
WHERE Code = 'admin';

SELECT @AdminNewsModuleId = Id
FROM dbo.AdminModules
WHERE Code = 'news';

IF
    @AdminRoleId IS NOT NULL
    AND @AdminNewsModuleId IS NOT NULL
    AND NOT EXISTS
    (
        SELECT 1
        FROM dbo.RolePermissions
        WHERE
            RoleId = @AdminRoleId
            AND ModuleId = @AdminNewsModuleId
    )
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
    VALUES
    (
        @AdminRoleId,
        @AdminNewsModuleId,
        1,
        1,
        1,
        1
    );
END;
GO


/* =========================================================
   6. EDITOR NEWS PERMISSIONS
   ========================================================= */

DECLARE @EditorRoleId INT;
DECLARE @EditorNewsModuleId INT;

SELECT @EditorRoleId = Id
FROM dbo.Roles
WHERE Code = 'editor';

SELECT @EditorNewsModuleId = Id
FROM dbo.AdminModules
WHERE Code = 'news';

IF
    @EditorRoleId IS NOT NULL
    AND @EditorNewsModuleId IS NOT NULL
    AND NOT EXISTS
    (
        SELECT 1
        FROM dbo.RolePermissions
        WHERE
            RoleId = @EditorRoleId
            AND ModuleId = @EditorNewsModuleId
    )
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
    VALUES
    (
        @EditorRoleId,
        @EditorNewsModuleId,
        1,
        1,
        1,
        0
    );
END;
GO


/* =========================================================
   7. VIEWER NEWS PERMISSIONS
   ========================================================= */

DECLARE @ViewerRoleId INT;
DECLARE @ViewerNewsModuleId INT;

SELECT @ViewerRoleId = Id
FROM dbo.Roles
WHERE Code = 'viewer';

SELECT @ViewerNewsModuleId = Id
FROM dbo.AdminModules
WHERE Code = 'news';

IF
    @ViewerRoleId IS NOT NULL
    AND @ViewerNewsModuleId IS NOT NULL
    AND NOT EXISTS
    (
        SELECT 1
        FROM dbo.RolePermissions
        WHERE
            RoleId = @ViewerRoleId
            AND ModuleId = @ViewerNewsModuleId
    )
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
    VALUES
    (
        @ViewerRoleId,
        @ViewerNewsModuleId,
        1,
        0,
        0,
        0
    );
END;
GO

/* =========================================================
   8. NORMALIZE NEWS PERMISSIONS
   ========================================================= */

DECLARE @NormalizeNewsModuleId INT;

SELECT @NormalizeNewsModuleId = Id
FROM dbo.AdminModules
WHERE Code = 'news';

IF @NormalizeNewsModuleId IS NOT NULL
BEGIN
    UPDATE rp
    SET
        CanRead = 1,
        CanCreate = 1,
        CanUpdate = 1,
        CanDelete = 1
    FROM dbo.RolePermissions rp
    INNER JOIN dbo.Roles r
        ON r.Id = rp.RoleId
    WHERE
        rp.ModuleId = @NormalizeNewsModuleId
        AND r.Code IN (
            'super_admin',
            'admin'
        );

    UPDATE rp
    SET
        CanRead = 1,
        CanCreate = 1,
        CanUpdate = 1,
        CanDelete = 0
    FROM dbo.RolePermissions rp
    INNER JOIN dbo.Roles r
        ON r.Id = rp.RoleId
    WHERE
        rp.ModuleId = @NormalizeNewsModuleId
        AND r.Code = 'editor';

    UPDATE rp
    SET
        CanRead = 1,
        CanCreate = 0,
        CanUpdate = 0,
        CanDelete = 0
    FROM dbo.RolePermissions rp
    INNER JOIN dbo.Roles r
        ON r.Id = rp.RoleId
    WHERE
        rp.ModuleId = @NormalizeNewsModuleId
        AND r.Code = 'viewer';
END;
GO