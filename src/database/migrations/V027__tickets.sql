IF OBJECT_ID('dbo.Tickets', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tickets
    (
        Id UNIQUEIDENTIFIER NOT NULL
            CONSTRAINT DF_Tickets_Id
            DEFAULT NEWID(),

        OrderId UNIQUEIDENTIFIER NOT NULL,

        OrderItemId UNIQUEIDENTIFIER NULL,

        EventId UNIQUEIDENTIFIER NOT NULL,

        TierId UNIQUEIDENTIFIER NULL,

        TierNameSnapshot NVARCHAR(100) NULL,

        LocalityId UNIQUEIDENTIFIER NULL,

        SectionId NVARCHAR(100) NULL,

        SectionNameSnapshot NVARCHAR(200) NULL,

        SeatLabel NVARCHAR(50) NULL,

        RowLabel NVARCHAR(20) NULL,

        ColLabel NVARCHAR(20) NULL,

        QRCode NVARCHAR(200) NOT NULL,

        Status NVARCHAR(20) NOT NULL
            CONSTRAINT DF_Tickets_Status
            DEFAULT ('issued'),

        PriceCents BIGINT NOT NULL,

        CurrencyId INT NOT NULL,

        IssuedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_Tickets_IssuedAt
            DEFAULT SYSUTCDATETIME(),

        UsedAt DATETIME2(0) NULL,

        RevokedAt DATETIME2(0) NULL,

        CreatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_Tickets_CreatedAt
            DEFAULT SYSUTCDATETIME(),

        UpdatedAt DATETIME2(0) NOT NULL
            CONSTRAINT DF_Tickets_UpdatedAt
            DEFAULT SYSUTCDATETIME(),

        IsDeleted BIT NOT NULL
            CONSTRAINT DF_Tickets_IsDeleted
            DEFAULT (0),

        DeletedAt DATETIME2(0) NULL,

        CONSTRAINT PK_Tickets
            PRIMARY KEY CLUSTERED (Id),

        CONSTRAINT FK_Tickets_Orders
            FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders(Id),

        CONSTRAINT FK_Tickets_OrderItems
            FOREIGN KEY (OrderItemId)
            REFERENCES dbo.OrderItems(Id),

        CONSTRAINT FK_Tickets_Events
            FOREIGN KEY (EventId)
            REFERENCES dbo.Events(Id),

        CONSTRAINT FK_Tickets_Tiers
            FOREIGN KEY (TierId)
            REFERENCES dbo.Tiers(Id),

        CONSTRAINT FK_Tickets_Currencies
            FOREIGN KEY (CurrencyId)
            REFERENCES dbo.Currencies(Id),

        CONSTRAINT CK_Tickets_Status
            CHECK (
                Status IN (
                    'issued',
                    'used',
                    'revoked',
                    'refunded'
                )
            )
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_Tickets_Order'
      AND object_id = OBJECT_ID('dbo.Tickets')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Tickets_Order
        ON dbo.Tickets(OrderId);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_Tickets_Event'
      AND object_id = OBJECT_ID('dbo.Tickets')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Tickets_Event
        ON dbo.Tickets(EventId, Status);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'UQ_Tickets_QRCode'
      AND object_id = OBJECT_ID('dbo.Tickets')
)
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UQ_Tickets_QRCode
        ON dbo.Tickets(QRCode)
        WHERE IsDeleted = 0;
END;
GO