// scripts/generate-test-token.js
// FOR LOCAL TESTING ONLY.
// Do not use in production or commit generated tokens.
//
// Usage:
// node scripts/generate-test-token.js <AdminUsers.Id> [role]
//
// Examples:
// node scripts/generate-test-token.js UUID admin
// node scripts/generate-test-token.js UUID super_admin
// node scripts/generate-test-token.js UUID editor

import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET =
  process.env.JWT_SECRET || 'pmttk+gt';

const adminId = process.argv[2];

const role =
  process.argv[3] || 'admin';

const validRoles = new Set([
  'admin',
  'super_admin',
  'editor',
]);

if (!adminId) {
  console.error(
    'Usage: node scripts/generate-test-token.js <AdminUsers.Id> [role]'
  );

  console.error(
    '(Get a valid Id with: SELECT TOP 1 Id FROM dbo.AdminUsers WHERE IsActive = 1)'
  );

  process.exit(1);
}

if (!validRoles.has(role)) {
  console.error(
    'Invalid role. Use: admin, super_admin or editor'
  );

  process.exit(1);
}

const payload = {
  id: adminId,
  role,
};

const token = jwt.sign(
  payload,
  JWT_SECRET,
  {
    expiresIn: '2h',
  }
);

console.log(token);