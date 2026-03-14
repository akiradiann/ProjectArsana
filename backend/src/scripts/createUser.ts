import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import prisma from '../config/database.js';
import readline from 'readline';

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query: string): Promise<string> => {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
};

async function createUser() {
  try {
    console.log('\n🔐 Create New User\n');

    const username = await question('Username: ');
    if (!username || username.length > 50) {
      console.error('❌ Username is required and must be max 50 characters');
      process.exit(1);
    }

    const name = await question('Full Name: ');
    if (!name || name.length > 100) {
      console.error('❌ Full name is required and must be max 100 characters');
      process.exit(1);
    }

    const password = await question('Password: ');
    if (!password) {
      console.error('❌ Password is required');
      process.exit(1);
    }

    const roleInput = await question('Role (1=ADMIN, 2=SEKRE, 3=STAF) [3]: ');
    let role: 'ADMIN' | 'SEKRE' | 'STAF' = 'STAF';
    
    if (roleInput === '1') {
      role = 'ADMIN';
    } else if (roleInput === '2') {
      role = 'SEKRE';
    } else if (roleInput === '3' || !roleInput) {
      role = 'STAF';
    } else {
      console.error('❌ Invalid role selection');
      process.exit(1);
    }

    // Check if username already exists
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUser) {
      console.error('❌ Username already exists');
      process.exit(1);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        username,
        name,
        password: hashedPassword,
        role,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    console.log('\n✅ User created successfully!');
    console.log(user);
    
  } catch (error) {
    console.error('❌ Error creating user:', error);
    process.exit(1);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

createUser();
