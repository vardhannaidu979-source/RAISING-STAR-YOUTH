// Verified Ganesh Chaturthi (Bhadrapada Shukla Chaturthi) dates in India (IST)
export const GANESH_CHATURTHI_DATES=[
'2026-09-14',
'2027-09-04',
'2028-08-23',
'2029-09-11',
'2030-09-01',
'2031-09-20',
'2032-09-08',
'2033-08-28',
'2034-09-16',
'2035-09-05',
]

export function addDays(isoDate,days){
const [y,m,d]=isoDate.split('-').map(Number)
return new Date(Date.UTC(y,m-1,d+days)).toISOString().slice(0,10)
}

export function getGaneshFestival(now=Date.now()){
for(const start of GANESH_CHATURTHI_DATES){
const end=addDays(start,9)
const endMs=Date.parse(end+'T23:59:59+05:30')
if(now<=endMs){
const startMs=Date.parse(start+'T00:00:00+05:30')
return {
start,
end,
year:start.slice(0,4),
startMs,
endMs,
isLive:now>=startMs&&now<=endMs,
}
}
}
const ist=new Date(now+19800000)
let year=ist.getUTCFullYear()
if(Date.parse(year+'-09-10T23:59:59+05:30')<now)year+=1
const start=year+'-09-01'
const end=year+'-09-10'
const startMs=Date.parse(start+'T00:00:00+05:30')
const endMs=Date.parse(end+'T23:59:59+05:30')
return {start,end,year:String(year),startMs,endMs,isLive:now>=startMs&&now<=endMs}
}
