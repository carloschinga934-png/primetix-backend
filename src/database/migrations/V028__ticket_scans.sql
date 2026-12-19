IF OBJECT_ID('dbo.TicketScans', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.TicketScans
    (
        Id UNIQUEIDENTIFIER NOT NULL
            CONSTRAINT DF_TicketScans_Id
            DEFAULT NEWID(),

        TicketId UNIQUEIDENTIFIER NULL,

        EventId UNIQUEIDENTIFIER NULL,

        ScannerUserId UNIQUEIDENTIFIER NULL,

        QRCodeSnapshot NVARCHAR(200) NOT NULL,

        Result NVARCHAR(30) NOT NULL,

        ErrorCode NVARCHAR(100) NULL,

        ErrorMessage NVARCHAR(500) NULL,

        GateName NVARCHAR(100) NULL,

        ScannedAt DATETIME2 NOT NULL
            CONSTRAINT DF_TicketScans_ScannedAt
            DEFAULT SYSUTCDATETIME(),

        CreatedAt DATETIME2 NOT NULL
            CONSTRAINT DF_TicketScans_CreatedAt
            DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_TicketScans
            PRIMARY KEY (Id),

        CONSTRAINT FK_TicketScans_Ticket
            FOREIGN KEY (TicketId)
            REFERENCES dbo.Tickets(Id),

        CONSTRAINT FK_TicketScans_Event
            FOREIGN KEY (EventId)
            REFERENCES dbo.Events(Id),

        CONSTRAINT FK_TicketScans_ScannerUser
            FOREIGN KEY (ScannerUserId)
            REFERENCES dbo.AdminUsers(Id),

        CONSTRAINT CK_TicketScans_Result
            CHECK (
                Result IN (
                    'valid',
                    'already_used',
                    'revoked',
                    'invalid',
                    'error'
                )
            )
    );
END;
GO

/* =========================================================
 * INDEX: Ticket
 * ======================================================= */

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_TicketScans_Ticket'
      AND object_id = OBJECT_ID('dbo.TicketScans')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_TicketScans_Ticket
        ON dbo.TicketScans(
            TicketId,
            ScannedAt DESC
        );
END;
GO

/* =========================================================
 * INDEX: Event
 * ======================================================= */

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_TicketScans_Event'
      AND object_id = OBJECT_ID('dbo.TicketScans')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_TicketScans_Event
        ON dbo.TicketScans(
            EventId,
            ScannedAt DESC
        );
END;
GO

/* =========================================================
 * INDEX: Scanner
 * ======================================================= */

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_TicketScans_ScannerUser'
      AND object_id = OBJECT_ID('dbo.TicketScans')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_TicketScans_ScannerUser
        ON dbo.TicketScans(
            ScannerUserId,
            ScannedAt DESC
        );
END;
GO

/* =========================================================
 * INDEX: Result
 * ======================================================= */

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'IX_TicketScans_Event_Result'
      AND object_id = OBJECT_ID('dbo.TicketScans')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_TicketScans_Event_Result
        ON dbo.TicketScans(
            EventId,
            Result,
            ScannedAt DESC
        );
END;
GO