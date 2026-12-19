IF OBJECT_ID('dbo.Discounts', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Discounts
    (
        Id BIGINT IDENTITY(1,1) NOT NULL,

        EventId UNIQUEIDENTIFIER NOT NULL,

        Concept NVARCHAR(200) NOT NULL,

        DiscountType NVARCHAR(20) NOT NULL,

        PercentageRate DECIMAL(5,2) NULL,

        FixedAmount DECIMAL(18,2) NULL,

        BuyQty SMALLINT NULL,

        FreeQty SMALLINT NULL,

        SectionId UNIQUEIDENTIFIER NULL,

        MaxAppPerSale SMALLINT NULL,

        StartDate DATETIME2(0) NOT NULL,

        EndDate DATETIME2(0) NOT NULL,

        SalesDescription NVARCHAR(400) NULL,

        CreatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_Discounts_CreatedAt
            DEFAULT SYSUTCDATETIME(),

        UpdatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_Discounts_UpdatedAt
            DEFAULT SYSUTCDATETIME(),

        CreatedBy UNIQUEIDENTIFIER NULL,

        IsDeleted BIT NOT NULL
            CONSTRAINT DF_Discounts_IsDeleted
            DEFAULT (0),

        DeletedAt DATETIME2(0) NULL,

        DeletedBy UNIQUEIDENTIFIER NULL,

        CONSTRAINT PK_Discounts
            PRIMARY KEY CLUSTERED (Id),

        CONSTRAINT FK_Discounts_Events
            FOREIGN KEY (EventId)
            REFERENCES dbo.Events(Id),

        CONSTRAINT FK_Discounts_Localities
            FOREIGN KEY (SectionId)
            REFERENCES dbo.Localities(Id),

        CONSTRAINT FK_Discounts_AdminUsers_CreatedBy
            FOREIGN KEY (CreatedBy)
            REFERENCES dbo.AdminUsers(Id),

        CONSTRAINT FK_Discounts_AdminUsers_DeletedBy
            FOREIGN KEY (DeletedBy)
            REFERENCES dbo.AdminUsers(Id),

        CONSTRAINT CK_Discounts_Type
            CHECK (
                DiscountType IN (
                    'percentage',
                    'fixed_amount',
                    '2x1',
                    'code',
                    'token'
                )
            ),

        CONSTRAINT CK_Discounts_Value
            CHECK (
                (
                    DiscountType IN (
                        'percentage',
                        'code',
                        'token'
                    )
                    AND PercentageRate IS NOT NULL
                    AND PercentageRate BETWEEN 0 AND 100
                    AND FixedAmount IS NULL
                    AND BuyQty IS NULL
                    AND FreeQty IS NULL
                )
                OR
                (
                    DiscountType = 'fixed_amount'
                    AND FixedAmount IS NOT NULL
                    AND FixedAmount > 0
                    AND PercentageRate IS NULL
                    AND BuyQty IS NULL
                    AND FreeQty IS NULL
                )
                OR
                (
                    DiscountType = '2x1'
                    AND BuyQty IS NOT NULL
                    AND FreeQty IS NOT NULL
                    AND BuyQty >= 2
                    AND FreeQty >= 1
                    AND FreeQty < BuyQty
                    AND PercentageRate IS NULL
                    AND FixedAmount IS NULL
                    AND MaxAppPerSale IS NOT NULL
                    AND MaxAppPerSale >= 1
                )
            ),

        CONSTRAINT CK_Discounts_Dates
            CHECK (
                EndDate >= StartDate
            )
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_Discounts_Event'
      AND object_id = OBJECT_ID('dbo.Discounts')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Discounts_Event
        ON dbo.Discounts(
            EventId,
            DiscountType
        );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_Discounts_Dates'
      AND object_id = OBJECT_ID('dbo.Discounts')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Discounts_Dates
        ON dbo.Discounts(
            StartDate,
            EndDate
        );
END;
GO