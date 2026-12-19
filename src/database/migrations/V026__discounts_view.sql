IF OBJECT_ID('dbo.vw_Discounts', 'V') IS NOT NULL
    DROP VIEW dbo.vw_Discounts;
GO

CREATE VIEW dbo.vw_Discounts
AS
SELECT
    d.Id,
    d.EventId,

    e.Slug AS EventSlug,
    e.Name AS EventName,

    d.Concept,
    d.DiscountType,

    d.PercentageRate,
    d.FixedAmount,

    d.BuyQty,
    d.FreeQty,
    d.SectionId,
    d.MaxAppPerSale,

    d.StartDate,
    d.EndDate,

    d.SalesDescription,

    CAST(
        CASE
            WHEN SYSUTCDATETIME() >= d.StartDate
             AND SYSUTCDATETIME() <= d.EndDate
            THEN 1
            ELSE 0
        END
        AS BIT
    ) AS IsActive,

    d.CreatedAt,
    d.UpdatedAt,
    d.CreatedBy,

    d.IsDeleted,
    d.DeletedAt,
    d.DeletedBy

FROM dbo.Discounts d

INNER JOIN dbo.Events e
    ON e.Id = d.EventId

WHERE
    d.IsDeleted = 0;
GO