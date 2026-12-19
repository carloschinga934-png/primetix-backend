CREATE TABLE dbo.EventPolicies
(
    Id UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT PK_EventPolicies
        PRIMARY KEY
        DEFAULT NEWID(),

    EventId UNIQUEIDENTIFIER NOT NULL,

    Title NVARCHAR(200) NOT NULL,

    Description NVARCHAR(1000) NOT NULL,

    DisplayOrder INT NOT NULL
        CONSTRAINT DF_EventPolicies_DisplayOrder
        DEFAULT (0),

    IsActive BIT NOT NULL
        CONSTRAINT DF_EventPolicies_IsActive
        DEFAULT (1),

    CreatedAt DATETIME2 NOT NULL
        CONSTRAINT DF_EventPolicies_CreatedAt
        DEFAULT SYSUTCDATETIME(),

    CreatedBy UNIQUEIDENTIFIER NULL,

    UpdatedAt DATETIME2 NULL,

    UpdatedBy UNIQUEIDENTIFIER NULL,

    CONSTRAINT FK_EventPolicies_Events
        FOREIGN KEY (EventId)
        REFERENCES dbo.Events(Id)
);
GO

CREATE INDEX IX_EventPolicies_EventId
ON dbo.EventPolicies(EventId);
GO

CREATE INDEX IX_EventPolicies_Event_Active_Order
ON dbo.EventPolicies(
    EventId,
    IsActive,
    DisplayOrder
);
GO