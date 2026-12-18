// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

import react from '@astrojs/react';

import tailwindcss from '@tailwindcss/vite';
import { hashAdminSecret } from './src/lib/adminAuth.js';

const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), '');
const rawAdminPassword = (process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD || '').trim();
// Hash ADMIN_PASSWORD at build time so only the digest reaches the client bundle.
const adminPasswordDigest = rawAdminPassword ? hashAdminSecret(rawAdminPassword) : '';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],

  vite: {
    define: {
      __ADMIN_PASSWORD_DIGEST__: JSON.stringify(adminPasswordDigest)
    },
    plugins: [tailwindcss()],
    build: {
      sourcemap: false
    }
  }
});