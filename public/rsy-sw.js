self.addEventListener('push',event=>{
  const message=event.data.json()
  const card=message.theme&&!message.countdown?message:null
  event.waitUntil(Promise.all([
    self.registration.showNotification(card?message.marker+' '+message.title:message.title,{
      data:card,
      body:message.body,icon:'/rsy-round-192.png',tag:message.countdown?'daily-countdown':message.id
    }),
    card&&self.clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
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
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  if(windows.length){
    const client=await windows[0].focus()
    client.postMessage({type:'member-card',card})
    return
  }
  // A cold launch needs to wait for React to mount before reading the card.
  try{
    const cache=await caches.open('rsy-clicked-message')
    await cache.put('/clicked-message',Response.json({card,at:Date.now()}))
  }catch{}
  return self.clients.openWindow('/')
}
