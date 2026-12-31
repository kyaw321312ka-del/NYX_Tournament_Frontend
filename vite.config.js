import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'

function isLoopbackHost(hostname) {
  const normalizedHostname = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return normalizedHostname === 'localhost'
    || normalizedHostname.endsWith('.localhost')
    || normalizedHostname === '::1'
    || /^127(?:\.\d{1,3}){3}$/.test(normalizedHostname)
}

export default defineConfig(({ mode }) => {
  if (mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    const apiBaseUrl = process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL
    let apiUrl

    try {
      apiUrl = new URL(apiBaseUrl)
    } catch {
      throw new Error('Production builds require a valid absolute VITE_API_BASE_URL.')
    }

    if (!['http:', 'https:'].includes(apiUrl.protocol) || isLoopbackHost(apiUrl.hostname)) {
      throw new Error('Production VITE_API_BASE_URL must not point to localhost or a loopback address.')
    }
  }

  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] })
    ],
  }
})
