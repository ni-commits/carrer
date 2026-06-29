import mysql from 'mysql2/promise';

const passwords = ['', 'root', 'password', 'mysql', 'admin'];

async function tryConnect() {
  for (const pass of passwords) {
    try {
      const conn = await mysql.createConnection({
        host: 'localhost',
        port: 3306,
        user: 'root',
        password: pass,
        connectTimeout: 3000,
      });
      console.log(`✅ Connected with password: "${pass}"`);
      
      // Create database if not exists
      await conn.query('CREATE DATABASE IF NOT EXISTS career_nexus');
      console.log('✅ Database "career_nexus" created/exists');
      
      const [rows] = await conn.query('SHOW DATABASES LIKE "career_nexus"');
      console.log('✅ Verified:', rows);
      
      console.log(`\nDATABASE_URL=mysql://root:${pass}@localhost:3306/career_nexus`);
      
      await conn.end();
      return pass;
    } catch (e) {
      console.log(`❌ Password "${pass}" failed: ${e.message}`);
    }
  }
  console.log('\n❌ Could not connect with any common password.');
  return null;
}

tryConnect();
