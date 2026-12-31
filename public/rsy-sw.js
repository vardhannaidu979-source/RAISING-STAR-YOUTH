self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))

async function saveCard(card){
  try{
    const cache=await caches.open('rsy-clicked-message')
    await cache.put('/clicked-message',Response.json({card,at:Date.now()}))
  }catch{}
}

self.addEventListener('push',event=>{
  const message=event.data.json()
  const card=message.theme&&!message.countdown?message:null
  event.waitUntil(Promise.all([
    self.registration.showNotification(card?message.marker+' '+message.title:message.title,{
      data:card,
      ...(card?{image:'/api/notification-banner?theme='+encodeURIComponent(card.theme)}:{}),
      body:message.body,icon:'/rsy-round-192.png',tag:message.countdown?'daily-countdown':message.id
    }),
    card&&saveCard(card).then(()=>self.clients.matchAll({type:'window',includeUncontrolled:true})).then(windows=>{
      windows.find(w=>w.visibilityState==='visible')?.postMessage({type:'member-card',card})
    })
  ]))
})

self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(openMessage(event.notification.data))
})

async function openMessage(card){
  if(!card)return self.clients.openWindow('/')
  await saveCard(card)
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  if(windows.length){
    try{
      const client=await windows[0].focus()
      client.postMessage({type:'member-card',card})
      return
    }catch{}
  }
  return self.clients.openWindow('/')
}
