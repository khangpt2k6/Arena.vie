// The dev server scripts/capture_landing.py films. The same app as `npm run
// dev`, minus hot reload: other edits landing mid recording would otherwise
// reload the page under the camera.
import { defineConfig, mergeConfig } from 'vite'
import base from '../vite.config.ts'

export default defineConfig((env) => mergeConfig(base(env), { server: { hmr: false } }))
