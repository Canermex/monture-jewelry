import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const envFile = readFileSync(join(__dirname, '.env'), 'utf8');
const envVars = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const supabaseAnonKey = envVars.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

async function createAdminUser() {
  console.log('🔐 Creating admin user...');

  const email = 'admin@bycaliskan.com';
  const password = 'Besiktas';

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/create-admin-user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({
        email,
        password,
        full_name: 'System Administrator',
        role: 'admin'
      })
    });

    const data = await response.json();

    if (data.success) {
      console.log('✅ Admin user created successfully!');
      console.log('');
      console.log('📧 Email:', email);
      console.log('🔑 Password:', password);
      console.log('👤 Role: admin');
      console.log('');
      console.log('🚀 You can now log in to the application!');
    } else {
      if (data.error && data.error.includes('already')) {
        console.log('ℹ️  Admin user already exists');
        console.log('📧 Email:', email);
        console.log('🔑 Password:', password);
      } else {
        console.error('❌ Error:', data.error || 'Unknown error');
      }
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createAdminUser();
