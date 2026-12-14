import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { INSTANCE_IDS } from './supabase/functions/_shared/instances/index.ts'

const instanceDir = fileURLToPath(new URL('./supabase/functions/_shared/instances/', import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const id = loadEnv(mode, process.cwd(), '').VITE_INSTANCE || 'myprofessionalme'
  if (!(INSTANCE_IDS as readonly string[]).includes(id)) throw new Error(`Unknown instance "${id}"`)
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '#instance-seed': instanceDir + id + '.seed.ts', // the seed files arrive in Task A.4
        '#instance': instanceDir + id + '.ts',
      },
    },
  }
})
