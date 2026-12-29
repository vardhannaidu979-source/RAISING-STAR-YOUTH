import {runCountdown} from '../../../lib/messages.js'

export const dynamic='force-dynamic'
export const maxDuration=60

export async function GET(request){
  const secret=process.env.CRON_SECRET
  if(process.env.VERCEL_ENV!=='production'||(secret
    ?request.headers.get('authorization')!=='Bearer '+secret
    :request.headers.get('user-agent')!=='vercel-cron/1.0')){
    return new Response(null,{status:401})
  }
  // The trigger cannot choose the time, recipients, content or admin preference.
  const result=await runCountdown()
  console.info('Daily countdown',result)
  return new Response(null,{status:204})
}
