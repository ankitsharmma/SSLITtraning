/**
 * PM2 ecosystem — run from repo root:
 *   pm2 start deploy/pm2-ecosystem.config.cjs
 */
module.exports = {
  apps: [
    {
      name: 'ccb-api',
      cwd: require('path').join(__dirname, '..', 'backend'),
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '800M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
