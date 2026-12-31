self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([
  self.clients.claim(),
  caches.delete('rsy-clicked-message')
])))

self.addEventListener('push',event=>{
  const message=event.data.json()
  const theme=!message.countdown&&(message.notificationTheme||message.theme)
  const title=theme&&message.marker?message.marker+' '+message.title:message.title
  event.waitUntil(self.registration.showNotification(title,{
    ...(theme?{image:'/api/notification-banner?theme='+encodeURIComponent(theme)}:{}),
    body:message.body,icon:'/rsy-round-192.png',tag:message.countdown?'daily-countdown':message.id
  }))
})

self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/'))
})
