self.addEventListener('push',event=>{
  const message=event.data.json()
  event.waitUntil(
    self.registration.showNotification(message.title,{
      body:message.body,icon:'/rsy-round-192.png',tag:message.countdown?'daily-countdown':message.id
    })
  )
})

self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/'))
})
