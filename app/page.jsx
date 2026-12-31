import {connection} from 'next/server'
import Home from './Home'
import Launch from './Launch'
import {launch} from '../lib/launch'

export default async function Page(){
  await connection()
  const remaining=launch-Date.now()
  return remaining>0?<Launch remaining={remaining}/>:<Home/>
}
