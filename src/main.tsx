import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import {products,restore,total,euros,initial} from './catalog'
import './style.css'

function Product({id}:{id:number}){
 return <img alt="" src={import.meta.env.BASE_URL+id+'.svg'}/>
}
function Store(){
 const [bag,set]=useState(restore)
 useEffect(()=>localStorage.setItem('bag',JSON.stringify(bag)),[bag])
 const update=(id:number,n:number)=>set(bag.map((v,i)=>id===i?Math.min(99,Math.max(0,n)):v))
 return <><header><strong>◩ NXG<span> / </span>Store</strong><small>COLECCIÓN 01　 •　 TECNOLOGÍA</small><a href="#bag">
  <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <path d="M2 3h3l3 13h11M6 7l16-1-3 7H8"/>
   <circle cx="10" cy="20" r="1.5" fill="currentColor" stroke="none"/>
   <circle cx="18" cy="20" r="1.5" fill="currentColor" stroke="none"/>
  </svg>Mi carrito　{bag.reduce((a,b)=>a+b)}</a></header>
 <main><section><label>NEXTGEN　 /　 SELECCIÓN</label><h1>Tu espacio, a tu ritmo<span>.</span></h1>
 <div className="grid">{products.map((p,i)=><article key={i}>
 <div style={{background:p.color}}><Product id={i}/></div>
 <small>{p.kind}</small><h3>{p.name}</h3>
 <footer><b>{euros(p.price)}</b><button aria-label={'Añadir '+p.name} onClick={()=>update(i,bag[i]+1)}>+</button></footer></article>)}</div></section>
 <aside id="bag"><label>RESUMEN DE COMPRA</label><h2>Tu carrito</h2>
 {bag.map((n,i)=>n>0&&<div className="line" key={i}><div style={{background:products[i].color}}><Product id={i}/></div>
 <div><b>{products[i].name}</b><footer><button aria-label="Restar" onClick={()=>update(i,n-1)}>−</button>{n}<button aria-label="Sumar" onClick={()=>update(i,n+1)}>+</button></footer></div>
 <div>{euros(n*products[i].price)}<button onClick={()=>update(i,0)}>Eliminar</button></div></div>)}
 {!total(bag)&&<p>Tu carrito está vacío.</p>}
 <footer>Envío <b>Gratis</b></footer><footer className="total">Total <output>{euros(total(bag))}</output></footer>
 <p>🚚 Envío gratuito en toda la península</p>
 <button className="reset" onClick={()=>set(initial)}>↺　Restablecer carrito</button><p>Simulación · Sin pagos reales</p></aside></main></>
}
createRoot(document.getElementById('root')!).render(<Store/>)
