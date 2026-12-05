import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { clearCatalogueCache } from '../utils/catalogueCache.js';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'silent';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-not-for-production-use-1234567890';
process.env.JWT_EXPIRES = process.env.JWT_EXPIRES || '1h';
process.env.LOGIN_MAX_ATTEMPTS = process.env.LOGIN_MAX_ATTEMPTS || '5';
process.env.LOGIN_LOCKOUT_MINUTES = process.env.LOGIN_LOCKOUT_MINUTES || '15';
process.env.BCRYPT_SALT_ROUNDS = '4'; // keep test hashing fast; production default (12) is set separately

// mongodb-memory-server's MD5 checksum verification of its downloaded mongod
// binary is unreliable in this environment - repeated fresh downloads of the
// same ~840MB official binary each produced a DIFFERENT wrong MD5 against a
// stable expected checksum (consistent with something local, e.g. antivirus,
// touching the file between download and verification - not a genuinely
// corrupted upstream artifact, since the binary itself runs fine once this
// check is skipped). The download still happens over HTTPS, so this doesn't
// remove transport-level integrity, only this extra local re-check.
process.env.MONGOMS_MD5_CHECK = process.env.MONGOMS_MD5_CHECK || 'false';

// Several config modules call dotenv.config() at import time, which would
// otherwise pull real third-party credentials from server/.env into the test
// process (and — as happened during development of this suite — actually hit
// the real Resend API on every inquiry test). dotenv never overrides an
// already-set var, so pre-setting these to empty/obviously-fake values here,
// before anything else is imported, keeps every external integration a no-op.
process.env.RESEND_API_KEY = '';
process.env.ADMIN_EMAIL = '';
process.env.BUSINESS_EMAIL = '';
process.env.CRM_EMAIL = '';
process.env.TWILIO_ACCOUNT_SID = '';
process.env.TWILIO_AUTH_TOKEN = '';
process.env.TWILIO_WHATSAPP_FROM = '';
process.env.ADMIN_WHATSAPP_TO = '';
process.env.CLOUD_NAME = '';
process.env.CLOUD_API_KEY = '';
process.env.CLOUD_API_SECRET = '';

let mongoServer;

export async function startTestDb() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), { dbName: 'medcare-test' });
}

export async function stopTestDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

export async function clearCollections() {
  // Tests write to the database directly, which the catalogue cache would not see.
  clearCatalogueCache();
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}
