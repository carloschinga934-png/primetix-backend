/* =========================================================
 * V030 - Customers Auth0 identity
 * ======================================================= */

IF COL_LENGTH(
  'dbo.Customers',
  'Auth0Subject'
) IS NULL
BEGIN
  ALTER TABLE dbo.Customers
  ADD Auth0Subject NVARCHAR(200) NULL;
END;
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE
    object_id =
      OBJECT_ID('dbo.Customers')
    AND name =
      'UX_Customers_Auth0Subject'
)
BEGIN
  CREATE UNIQUE INDEX
    UX_Customers_Auth0Subject
  ON dbo.Customers (
    Auth0Subject
  )
  WHERE
    Auth0Subject IS NOT NULL;
END;
GO