CREATE TABLE dbo.Invitations
(
    Id UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT PK_Invitations
        PRIMARY KEY
        DEFAULT NEWID(),

    EventId UNIQUEIDENTIFIER NOT NULL,

    Identification NVARCHAR(100) NULL,

    CompleteName NVARCHAR(200) NOT NULL,

    HeAttended BIT NOT NULL
        CONSTRAINT DF_Invitations_HeAttended
        DEFAULT (0),

    CreatedAt DATETIME2 NOT NULL
        CONSTRAINT DF_Invitations_CreatedAt
        DEFAULT SYSUTCDATETIME(),

    CreatedBy UNIQUEIDENTIFIER NULL,

    UpdatedAt DATETIME2 NULL,

    UpdatedBy UNIQUEIDENTIFIER NULL,

    CONSTRAINT FK_Invitations_Events
        FOREIGN KEY (EventId)
        REFERENCES dbo.Events(Id)
);
GO

CREATE INDEX IX_Invitations_EventId
ON dbo.Invitations(EventId);
GO

CREATE UNIQUE INDEX UX_Invitations_Event_Identification
ON dbo.Invitations(EventId, Identification)
WHERE Identification IS NOT NULL;
GO