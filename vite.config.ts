import react from '@vitejs/plugin-react'
import { existsSync, readdirSync, rmdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { INSTANCE_IDS } from './supabase/functions/_shared/instances/index.ts'

const instanceDir = fileURLToPath(new URL('./supabase/functions/_shared/instances/', import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const id = loadEnv(mode, process.cwd(), '').VITE_INSTANCE || 'myprofessionalme'
  if (!(INSTANCE_IDS as readonly string[]).includes(id)) throw new Error(`Unknown instance "${id}"`)
  // public/instances/<id>/ holds one company's files; a build keeps its own and drops the others', so one build holds one company only.
  const ownFilesOnly = {
    name: 'own-instance-files-only',
    writeBundle(options: { dir?: string }) {
      const out = options.dir ?? 'dist'
      for (const other of INSTANCE_IDS.filter((i) => i !== id)) rmSync(`${out}/instances/${other}`, { recursive: true, force: true })
      if (existsSync(`${out}/instances`) && readdirSync(`${out}/instances`).length === 0) rmdirSync(`${out}/instances`)
    },
  }
  return {
    plugins: [react(), ownFilesOnly],
    resolve: {
      alias: {
        '#instance-seed': instanceDir + id + '.seed.ts', // the seed files arrive in Task A.4
        '#instance': instanceDir + id + '.ts',
      },
    },
  }
})
