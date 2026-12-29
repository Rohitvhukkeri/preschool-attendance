// Settings for drizzle-kit, the tool that writes migrations.
const { defineConfig } = require('drizzle-kit');

module.exports = defineConfig({
  dialect: 'sqlite',
  schema: './db/schema.js',
  out: './db/migrations',
});
