IF OBJECT_ID('dbo.DiscountCodes', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.DiscountCodes
    (
        Id BIGINT IDENTITY(1,1) NOT NULL,

        DiscountId BIGINT NOT NULL,

        Code NVARCHAR(50) NOT NULL,

        MaxUses INT NULL,

        UseCount INT NOT NULL
            CONSTRAINT DF_DiscountCodes_UseCount
            DEFAULT (0),

        LastUsedAt DATETIME2(0) NULL,

        LastOrderId UNIQUEIDENTIFIER NULL,

        CreatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_DiscountCodes_CreatedAt
            DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_DiscountCodes
            PRIMARY KEY CLUSTERED (Id),

        CONSTRAINT FK_DiscountCodes_Discounts
            FOREIGN KEY (DiscountId)
            REFERENCES dbo.Discounts(Id)
            ON DELETE CASCADE,

        CONSTRAINT FK_DiscountCodes_Orders
            FOREIGN KEY (LastOrderId)
            REFERENCES dbo.Orders(Id),

        CONSTRAINT UQ_DiscountCodes_Code
            UNIQUE (DiscountId, Code),

        CONSTRAINT CK_DiscountCodes_MaxUses
            CHECK (
                MaxUses IS NULL
                OR MaxUses >= 1
            ),

        CONSTRAINT CK_DiscountCodes_UseCount
            CHECK (
                UseCount >= 0
            ),

        CONSTRAINT CK_DiscountCodes_Usage
            CHECK (
                MaxUses IS NULL
                OR UseCount <= MaxUses
            )
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_DiscountCodes_Discount'
      AND object_id = OBJECT_ID('dbo.DiscountCodes')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_DiscountCodes_Discount
        ON dbo.DiscountCodes(DiscountId);
END;
GO