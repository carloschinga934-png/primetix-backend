IF OBJECT_ID('dbo.DiscountRedemptions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.DiscountRedemptions
    (
        Id BIGINT IDENTITY(1,1) NOT NULL,

        DiscountId BIGINT NOT NULL,

        DiscountCodeId BIGINT NULL,

        OrderId UNIQUEIDENTIFIER NULL,

        SectionId UNIQUEIDENTIFIER NULL,

        AppliedUnits SMALLINT NOT NULL
            CONSTRAINT DF_DiscountRedemptions_AppliedUnits
            DEFAULT (0),

        DiscountAmount DECIMAL(18,2) NOT NULL
            CONSTRAINT DF_DiscountRedemptions_DiscountAmount
            DEFAULT (0),

        RedeemedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_DiscountRedemptions_RedeemedAt
            DEFAULT SYSUTCDATETIME(),

        RedeemedBy NVARCHAR(200) NULL,

        CONSTRAINT PK_DiscountRedemptions
            PRIMARY KEY CLUSTERED (Id),

        CONSTRAINT FK_DiscountRedemptions_Discounts
            FOREIGN KEY (DiscountId)
            REFERENCES dbo.Discounts(Id),

        CONSTRAINT FK_DiscountRedemptions_DiscountCodes
            FOREIGN KEY (DiscountCodeId)
            REFERENCES dbo.DiscountCodes(Id),

        CONSTRAINT FK_DiscountRedemptions_Orders
            FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders(Id),

        CONSTRAINT FK_DiscountRedemptions_Localities
            FOREIGN KEY (SectionId)
            REFERENCES dbo.Localities(Id),

        CONSTRAINT CK_DiscountRedemptions_AppliedUnits
            CHECK (
                AppliedUnits >= 0
            ),

        CONSTRAINT CK_DiscountRedemptions_DiscountAmount
            CHECK (
                DiscountAmount >= 0
            )
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_DiscountRedemptions_Discount'
      AND object_id = OBJECT_ID('dbo.DiscountRedemptions')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_DiscountRedemptions_Discount
        ON dbo.DiscountRedemptions(
            DiscountId,
            RedeemedAt
        );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_DiscountRedemptions_Order'
      AND object_id = OBJECT_ID('dbo.DiscountRedemptions')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_DiscountRedemptions_Order
        ON dbo.DiscountRedemptions(OrderId);
END;
GO