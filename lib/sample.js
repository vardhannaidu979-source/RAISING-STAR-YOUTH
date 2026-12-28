export const sample={logo:'/rsy-logo.jpg',image:'/home-ganesh.jpg?v=2',start_date:'2027-09-04',end_date:'2027-09-12',address:'Jaggayyapeta, Andhra Pradesh',address_te:'జగ్గయ్యపేట, ఆంధ్రప్రదేశ్'}
export const templates=['Marigold','Peacock','Twilight'].map((title,i)=>({title,title_te:['బంతి','నెమలి','సంధ్య'][i],color:['#822013','#054742','#341747'][i],style:['arch','round','frame'][i],kind:'template'}))
export const demo=[
...templates,
{kind:'announcement',title:'Join us for the opening puja',title_te:'ప్రారంభ పూజకు ఆహ్వానం',detail:'Bring flowers and join the procession at 8 AM.',detail_te:'ఉదయం 8 గంటలకు పూలతో ఊరేగింపులో పాల్గొనండి.'},
{kind:'event',title:'Ganesh Sthapana',title_te:'గణేశ ప్రతిష్ఠ',starts:'2027-09-04T08:00:00+05:30',detail:sample.address,detail_te:sample.address_te},
{kind:'event',title:'Evening Maha Harathi',title_te:'సాయంత్రం మహా హారతి',starts:'2027-09-05T19:00:00+05:30',detail:sample.address,detail_te:sample.address_te},
...[2026,2025].map(year=>({kind:'photo',year,image:sample.image,title:'Festival artwork',title_te:'ఉత్సవ చిత్రం'})),
{kind:'member',sort_order:1,title:'Kiran Kumar',title_te:'కిరణ్ కుమార్',detail:'President',detail_te:'అధ్యక్షులు',image:sample.logo},
{kind:'member',sort_order:2,title:'Suresh Reddy',title_te:'సురేష్ రెడ్డి',detail:'Treasurer',detail_te:'కోశాధికారి',image:sample.logo},
{kind:'member',sort_order:3,title:'Ramesh Babu',title_te:'రమేష్ బాబు',detail:'Secretary',detail_te:'కార్యదర్శి',image:sample.logo},
{kind:'member',sort_order:4,title:'Anil Kumar',title_te:'అనిల్ కుమార్',detail:'Coordinator',detail_te:'సమన్వయకర్త',image:sample.logo},
]
export function youtube(s=''){try{const u=new URL(s),host=u.hostname.replace(/^(www|m)\./,''),id=host==='youtu.be'?u.pathname.slice(1):host==='youtube.com'?u.searchParams.get('v')||u.pathname.split('/')[2]:'';return /^[\w-]{11}$/.test(id)?id:null}catch{return null}}
