self.addEventListener('push',event=>{
  const message=event.data.json()
  event.waitUntil(Promise.all([
    self.registration.showNotification(message.title,{
      body:message.body,icon:'/rsy-round-192.png',tag:message.countdown?'daily-countdown':message.id
    }),
    message.countdown?null:self.clients.matchAll({type:'window',includeUncontrolled:true})
      .then(windows=>windows.forEach(client=>client.postMessage('refresh-message')))
  ]))
})

self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/'))
})
