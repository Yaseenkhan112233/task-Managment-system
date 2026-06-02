import admin from 'firebase-admin'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

let firestoreInstance = null
let initError = null

function normalizePrivateKey(privateKey) {
  if (!privateKey) return null
  let key = privateKey.trim()
  key = key.replace(/^["']|["']$/g, '')
  key = key.replace(/\\n/g, '\n')
  return key
}

function loadServiceAccountFromJsonFile(filePath) {
  const absolutePath = resolve(process.cwd(), filePath)
  if (!existsSync(absolutePath)) {
    console.error(`Firebase service account file not found: ${absolutePath}`)
    return null
  }

  const json = JSON.parse(readFileSync(absolutePath, 'utf8'))
  return {
    projectId: json.project_id,
    clientEmail: json.client_email,
    privateKey: json.private_key,
  }
}

function getServiceAccountFromEnv() {
  const jsonString = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (jsonString) {
    try {
      const json = JSON.parse(jsonString.trim())
      return {
        projectId: json.project_id,
        clientEmail: json.client_email,
        privateKey: json.private_key,
      }
    } catch {
      console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON')
    }
  }

  const jsonPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
  if (jsonPath) {
    const fromFile = loadServiceAccountFromJsonFile(jsonPath)
    if (fromFile) return fromFile
  }

  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)

  if (!projectId || !clientEmail || !privateKey) {
    return null
  }

  return { projectId, clientEmail, privateKey }
}

export function isFirebaseAdminReady() {
  return Boolean(admin.apps.length && firestoreInstance)
}

export function getFirebaseInitError() {
  return initError
}

export function initFirebase() {
  if (firestoreInstance) {
    return { firestore: firestoreInstance, usingFirestore: true }
  }

  if (initError) {
    return { firestore: null, usingFirestore: false }
  }

  const serviceAccount = getServiceAccountFromEnv()
  if (!serviceAccount) {
    initError =
      'Missing Firebase Admin credentials. On Vercel set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (see VERCEL_DEPLOY.md).'
    console.error(initError)
    return { firestore: null, usingFirestore: false }
  }

  try {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      })
    }

    firestoreInstance = admin.firestore()
    initError = null
    return { firestore: firestoreInstance, usingFirestore: true }
  } catch (error) {
    initError = error.message
    console.error('Failed to initialize Firebase Admin:', error.message)
    return { firestore: null, usingFirestore: false }
  }
}
