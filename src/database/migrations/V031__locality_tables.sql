IF COL_LENGTH(
  'dbo.Localities',
  'TablesJson'
) IS NULL
BEGIN
  ALTER TABLE dbo.Localities
  ADD TablesJson NVARCHAR(MAX) NULL;
END;
