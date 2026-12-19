// scripts/seed-test-data.js

import sql from 'mssql';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const JWT_SECRET =
  process.env.JWT_SECRET || 'pmttk+gt';

const PORT =
  process.env.PORT || 3000;

const sqlConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  server: process.env.DB_SERVER,
  port: parseInt(
    process.env.DB_PORT || '1433',
    10
  ),
  options: {
    encrypt:
      process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: true,
  },
  pool: {
    max: 5,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

async function main() {
  try {
    await sql.connect(sqlConfig);

    // 1) Test admin
    let adminRes = await sql.query`
      SELECT Id
      FROM dbo.AdminUsers
      WHERE Email = 'test.admin@primetix.dev'
    `;

    let adminId;

    if (adminRes.recordset.length) {
      adminId =
        adminRes.recordset[0].Id;
    } else {
      const r = await sql.query`
        INSERT INTO dbo.AdminUsers
        (
          Id,
          Email,
          FullName,
          RoleId,
          IsActive,
          CreatedAt,
          UpdatedAt,
          IsDeleted
        )
        OUTPUT INSERTED.Id
        VALUES
        (
          NEWID(),
          'test.admin@primetix.dev',
          'Test Admin',
          2,
          1,
          GETDATE(),
          GETDATE(),
          0
        )
      `;

      adminId =
        r.recordset[0].Id;
    }

    // 2) First available currency
    const currencyRes = await sql.query`
      SELECT TOP 1
        Id,
        Code
      FROM dbo.Currencies
    `;

    if (!currencyRes.recordset.length) {
      throw new Error(
        'No rows found in dbo.Currencies. Add at least one currency before continuing.'
      );
    }

    const currencyId =
      currencyRes.recordset[0].Id;

    // 3) Test venue
    let venueRes = await sql.query`
      SELECT Id
      FROM dbo.Venues
      WHERE Slug = 'venue-test-001'
    `;

    let venueId;

    if (venueRes.recordset.length) {
      venueId =
        venueRes.recordset[0].Id;
    } else {
      const r = await sql.query`
        INSERT INTO dbo.Venues
        (
          Id,
          Slug,
          Name,
          ViewBoxWidth,
          ViewBoxHeight,
          SnapToGrid,
          GridSize,
          CurrencyId,
          SectionsJson,
          DecorationsJson,
          IsPublished,
          Version,
          CreatedAt,
          UpdatedAt,
          IsDeleted
        )
        OUTPUT INSERTED.Id
        VALUES
        (
          NEWID(),
          'venue-test-001',
          'Estadio Luna Park (Test)',
          1000,
          800,
          1,
          20,
          ${currencyId},
          '{}',
          '{}',
          0,
          1,
          GETDATE(),
          GETDATE(),
          0
        )
      `;

      venueId =
        r.recordset[0].Id;
    }

    // 4) Draft status
    const statusRes = await sql.query`
      SELECT TOP 1 Id
      FROM dbo.EventStatuses
      WHERE Code = 'draft'
    `;

    const eventStatusId =
      statusRes.recordset.length
        ? statusRes.recordset[0].Id
        : 1;

    // 5) Test token
    const token = jwt.sign(
      {
        id: adminId,
        role: 'admin',
      },
      JWT_SECRET,
      {
        expiresIn: '2h',
      }
    );

    const slug =
      `test-event-${Date.now()}`;

    console.log(
      '\n=== Test data ==='
    );

    console.log(
      'adminId:      ',
      adminId
    );

    console.log(
      'venueId:      ',
      venueId
    );

    console.log(
      'currencyId:   ',
      currencyId,
      `(${currencyRes.recordset[0].Code})`
    );

    console.log(
      'eventStatusId:',
      eventStatusId,
      '(draft)'
    );

    console.log(
      '\n=== curl ready to copy and paste ===\n'
    );

    console.log(`
curl -X POST http://localhost:${PORT}/api/v1/admin/events \\
-H "Authorization: Bearer ${token}" \\
-H "Content-Type: application/json" \\
-d '{
  "venueId": "${venueId}",
  "slug": "${slug}",
  "name": "Evento de prueba",
  "venueNameSnapshot": "Estadio Luna Park (Test)",
  "startsAt": "2026-10-15T20:00:00Z",
  "eventStatusId": ${eventStatusId},
  "currencyId": ${currencyId},
  "totalCapacity": 100,
  "totalSeats": 90
}'
`);
  } finally {
    try {
      await sql.close();

      console.log(
        '✅ Seed SQL connection closed'
      );
    } catch (closeError) {
      console.error(
        '❌ Error closing seed SQL connection:',
        closeError
      );
    }
  }
}

main().catch((error) => {
  console.error(
    '❌ Seed error:',
    error.message
  );

  process.exitCode = 1;
});