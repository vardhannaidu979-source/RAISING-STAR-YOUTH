import {getApps,initializeApp} from 'firebase/app'
import {getAuth,sendEmailVerification,sendPasswordResetEmail,signInWithEmailAndPassword,signOut} from 'firebase/auth'

const firebaseConfig={
apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
storageBucket:process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
messagingSenderId:process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

export const firebaseReady=Boolean(
firebaseConfig.apiKey&&
firebaseConfig.authDomain&&
firebaseConfig.projectId&&
firebaseConfig.appId
)

export function getFirebaseAuth(){
if(!firebaseReady)throw Error('Firebase is not configured.')
const app=getApps().length?getApps()[0]:initializeApp(firebaseConfig)
return getAuth(app)
}

export async function signInAdmin(email,password){
const auth=getFirebaseAuth()
const cred=await signInWithEmailAndPassword(auth,email,password)
const token=await cred.user.getIdToken(true)
return {token,email:cred.user.email||email}
}

export async function getAdminToken(fallback=''){
if(!firebaseReady)return fallback
const user=getFirebaseAuth().currentUser
return user?user.getIdToken():fallback
}

export async function sendAdminPasswordReset(email){
const auth=getFirebaseAuth()
await sendPasswordResetEmail(auth,email)
}

export async function verifyAdminEmail(){
const user=getFirebaseAuth().currentUser
if(!user)throw Error('Please sign in again.')
await sendEmailVerification(user)
}

export async function signOutAdmin(){
if(!firebaseReady)return
await signOut(getFirebaseAuth()).catch(()=>{})
}

export function authErrorMessage(err){
const code=err?.code||''
if(code==='auth/invalid-credential'||code==='auth/wrong-password'||code==='auth/user-not-found')return 'Invalid email or password.'
if(code==='auth/invalid-email')return 'Enter a valid email address.'
if(code==='auth/too-many-requests')return 'Too many attempts. Wait a few minutes and try again.'
if(code==='auth/user-disabled')return 'This admin account has been disabled.'
if(code==='auth/operation-not-allowed')return 'Email/Password sign-in is not enabled in Firebase Console.'
if(code==='auth/network-request-failed')return 'Network error. Check your internet connection.'
return err?.message||'Authentication failed.'
}
