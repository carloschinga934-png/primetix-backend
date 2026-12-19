/*
 * V028__tier_service_fees.sql
 *
 * Agrega configuración de cargo por servicio por tier.
 *
 * Tipos soportados:
 * - fixed      -> monto fijo en centavos
 * - percentage -> porcentaje sobre el precio del boleto
 */

IF COL_LENGTH('dbo.Tiers', 'ServiceFeeType') IS NULL
BEGIN
    ALTER TABLE dbo.Tiers
    ADD ServiceFeeType NVARCHAR(20) NOT NULL
        CONSTRAINT DF_Tiers_ServiceFeeType DEFAULT ('fixed');
END;
GO

IF COL_LENGTH('dbo.Tiers', 'ServiceFeeValue') IS NULL
BEGIN
    ALTER TABLE dbo.Tiers
    ADD ServiceFeeValue DECIMAL(18,4) NOT NULL
        CONSTRAINT DF_Tiers_ServiceFeeValue DEFAULT (0);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_Tiers_ServiceFeeType'
)
BEGIN
    ALTER TABLE dbo.Tiers
    ADD CONSTRAINT CK_Tiers_ServiceFeeType
    CHECK (
        ServiceFeeType IN (
            'fixed',
            'percentage'
        )
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_Tiers_ServiceFeeValue'
)
BEGIN
    ALTER TABLE dbo.Tiers
    ADD CONSTRAINT CK_Tiers_ServiceFeeValue
    CHECK (
        ServiceFeeValue >= 0
    );
END;
GO