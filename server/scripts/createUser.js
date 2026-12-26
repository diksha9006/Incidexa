const mongoose = require('mongoose');
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');

const User = require('../models/User');
const { AUTH_CONFIG } = require('../config/auth');

const VALID_ROLES = Object.values(AUTH_CONFIG.ROLES);

async function askHidden(question) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('An interactive terminal is required');
  }

  let muted = false;

  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) {
        process.stdout.write(chunk, encoding);
      }

      callback();
    },
  });

  const prompt = readline.createInterface({
    input: process.stdin,
    output,
    terminal: true,
  });

  try {
    process.stdout.write(question);
    muted = true;

    return await prompt.question('');
  } finally {
    muted = false;
    prompt.close();
    process.stdout.write('\n');
  }
}

async function main() {
  let prompt;

  try {
    console.log('\n====================================');
    console.log(' INCIDEXA - Secure User Provisioning');
    console.log('====================================\n');

    // Never automatically load the deployed database URI.
    const mongoUri = process.env.PROVISION_MONGO_URI;
    const expectedDatabase = process.env.PROVISION_DB_NAME;

    if (!mongoUri || !expectedDatabase) {
      throw new Error(
        'Set PROVISION_MONGO_URI and PROVISION_DB_NAME explicitly'
      );
    }

    if (!/^incidexa(?:_[a-zA-Z0-9_-]+)?$/.test(expectedDatabase)) {
      throw new Error('Invalid Incidexa database name');
    }

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    const actualDatabase = mongoose.connection.name;

    if (actualDatabase !== expectedDatabase) {
      throw new Error(
        'Database mismatch. Account creation cancelled.'
      );
    }

    console.log(`Database: ${actualDatabase}`);
    console.log(`Host: ${mongoose.connection.host}`);
    console.log('No existing accounts will be overwritten.\n');

    prompt = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const confirmation = (
      await prompt.question(
        `Type ${actualDatabase} to confirm: `
      )
    ).trim();

    if (confirmation !== actualDatabase) {
      console.log('Account creation cancelled.');
      return;
    }

    const name = (
      await prompt.question('Full name: ')
    ).trim();

    if (name.length < 2 || name.length > 60) {
      throw new Error(
        'Name must contain 2 to 60 characters'
      );
    }

    const email = (
      await prompt.question('Email address: ')
    ).trim().toLowerCase();

    if (
      email.length > AUTH_CONFIG.MAX_EMAIL_LENGTH ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error('Invalid email address');
    }

    console.log('\nAvailable roles:');
    console.log('1. Admin');
    console.log('2. Engineer');
    console.log('3. Viewer');

    const roleChoice = (
      await prompt.question('Select role (1/2/3): ')
    ).trim();

    const roleMap = {
      '1': AUTH_CONFIG.ROLES.ADMIN,
      '2': AUTH_CONFIG.ROLES.ENGINEER,
      '3': AUTH_CONFIG.ROLES.VIEWER,
    };

    const role = roleMap[roleChoice];

    if (!VALID_ROLES.includes(role)) {
      throw new Error('Invalid role selection');
    }

    await User.init();

    const existingUser = await User.exists({ email });

    if (existingUser) {
      throw new Error(
        'An account with this email already exists'
      );
    }

    prompt.close();
    prompt = null;

    const password = await askHidden(
      '\nPassword (minimum 12 characters): '
    );

    if (
      !password.trim() ||
      password.length < AUTH_CONFIG.MIN_PASSWORD_LENGTH ||
      Buffer.byteLength(password, 'utf8') >
        AUTH_CONFIG.MAX_PASSWORD_BYTES
    ) {
      throw new Error(
        'Password must contain at least 12 characters and no more than 72 UTF-8 bytes'
      );
    }

    const confirmPassword = await askHidden(
      'Confirm password: '
    );

    if (password !== confirmPassword) {
      throw new Error('Passwords do not match');
    }

    const passwordHash = await User.hashPassword(password);

    prompt = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log('\nAccount details:');
    console.log(`Database: ${actualDatabase}`);
    console.log(`Name: ${name}`);
    console.log(`Email: ${email}`);
    console.log(`Role: ${role}`);

    const finalConfirmation = (
      await prompt.question(
        '\nCreate this account? Type YES: '
      )
    ).trim();

    if (finalConfirmation !== 'YES') {
      console.log('Account creation cancelled.');
      return;
    }

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      isActive: true,
    });

    console.log('\n====================================');
    console.log(' User created successfully');
    console.log('====================================');
    console.log(`User ID: ${user._id}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role: ${user.role}`);
    console.log(`Active: ${user.isActive}`);
    console.log('====================================\n');

  } catch (error) {
    if (error.code === 11000) {
      console.error('Account already exists.');
    } else if (
      error.name === 'MongoServerSelectionError' ||
      error.name === 'MongoServerError' ||
      error.name === 'MongoParseError'
    ) {
      console.error(
        'Database operation failed. Check the database configuration.'
      );
    } else {
      console.error(`Error: ${error.message}`);
    }

    process.exitCode = 1;
  } finally {
    if (prompt) {
      prompt.close();
    }

    await mongoose.disconnect();
  }
}

main().catch(() => {
  console.error('User provisioning failed.');
  process.exitCode = 1;
});
