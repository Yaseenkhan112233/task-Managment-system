import { initFirebase } from './firebase'
import { createStore } from './store'
import { ensureDefaultAdmin } from './firebaseAuth'

let cached = null
let bootstrapPromise = null
let bootstrapResult = null

function initCache() {
  if (!cached) {
    const firebase = initFirebase()
    cached = {
      firebase,
      store: createStore(firebase),
    }
    bootstrapPromise = ensureDefaultAdmin(cached.store)
      .then((result) => {
        bootstrapResult = result
        if (!result.ok) {
          console.error('Default admin bootstrap:', result.message)
        } else {
          console.log(`Default admin ready: ${result.email}${result.devMode ? ' (dev mode)' : ''}`)
        }
        return result
      })
      .catch((error) => {
        bootstrapResult = { ok: false, reason: 'bootstrap_failed', message: error.message }
        console.error('Failed to bootstrap default admin:', error.message)
        return bootstrapResult
      })
  }
}

export function getServerContext() {
  initCache()
  return cached
}

export async function getServerContextAsync() {
  initCache()
  await bootstrapPromise
  return cached
}

export function getBootstrapResult() {
  return bootstrapResult
}

export async function runDefaultAdminBootstrap() {
  initCache()
  const result = await ensureDefaultAdmin(cached.store)
  bootstrapResult = result
  return result
}
