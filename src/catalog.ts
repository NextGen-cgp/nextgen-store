export const products = [
 {name:"Orbit One", kind:"Auriculares", price:10000, color:"#ffb291"},
 {name:"Pulse Mini", kind:"Altavoz", price:4999, color:"#c4b8ff"},
 {name:"Glide S", kind:"Ratón", price:5000, color:"#abe6da"},
 {name:"Focus 4K", kind:"Cámara", price:8900, color:"#c4dfff"},
 {name:"Type 60", kind:"Teclado", price:12000, color:"#ffdf8d"},
 {name:"Tempo Pro", kind:"Reloj", price:15900, color:"#ffc3df"}
]
export const total=(cart:number[])=>products.reduce((sum,p,i)=>sum+p.price*cart[i],0)
export const couponCode='NEXTGEN20'
export const couponMinimum=5000
export function discount(subtotal:number,code:string,otherPromotion=false){
 return !otherPromotion && code===couponCode && subtotal>=couponMinimum
  ? Math.round(subtotal*20/100) : 0
}
export const euros=(cents:number)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(cents/100)
export const initial=[1,0,0,0,0,0]
export function restore(){
 try {
  const values=JSON.parse(localStorage.getItem('bag')||'null')
  if(Array.isArray(values)&&values.length===products.length&&values.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=99))return values as number[]
 } catch {return initial}
 return initial
}
