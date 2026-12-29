import '@fontsource/noto-sans-telugu/telugu-400.css'
import '@fontsource/noto-sans-telugu/telugu-700.css'
import '@fontsource/metal-mania/400.css'
import '@fontsource/cinzel/700.css'
import './style.css'

export const metadata={
title:'Raising Star Youth • Ganesh Chaturthi',
description:'Celebrate Ganesh Chaturthi with Raising Star Youth — events, gallery, committee members, donors, and personalized festival posters.',
icons:{icon:'/rsy-round-192.png',apple:'/rsy-round-192.png'},
}

export const viewport={
width:'device-width',
initialScale:1,
viewportFit:'cover',
themeColor:'#000000',
}

export default function Layout({children}){
return <html lang="en"><body>{children}</body></html>
}
