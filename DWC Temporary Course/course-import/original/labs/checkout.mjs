// Learning fixture, not a live order service. All values are kobo (NGN minor units).
const catalogue = Object.freeze({guide:{type:'digital',price:200000},workbook:{type:'physical',price:500000}});
export function quote(lines, address='') {
  if(!Array.isArray(lines)||!lines.length) throw new Error('Empty cart');
  let subtotal=0, physical=false, digital=false;const seen=new Set();
  for(const line of lines){
    const {id,quantity}=line;
    if(!Object.hasOwn(catalogue,id)||seen.has(id)||!Number.isInteger(quantity)||quantity<1||quantity>20) throw new Error('Invalid item');
    seen.add(id);const p=catalogue[id];subtotal+=p.price*quantity;physical||=p.type==='physical';digital||=p.type==='digital';
  }
  if(physical&&(!address.trim()||address.length>500)) throw new Error('Delivery address required');
  const shipping=physical?100000:0;
  return {subtotal,shipping,total:subtotal+shipping,physical,digital,currency:'NGN'};
}
// Pure fixture verification: in production obtain event from a server-verified provider response.
export function verifyFixture(order,event){
 return !!(event&&event.status==='success'&&event.reference===order.reference&&Number.isSafeInteger(event.amount)&&event.amount===order.total&&event.currency===order.currency);
}
