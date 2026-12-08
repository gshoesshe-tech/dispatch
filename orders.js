(() => {
  'use strict';
  let sequence=0,searchTimer;
  const dialog=$('orderPicker'),results=$('orderResults'),message=$('orderSearchMessage'),selection=$('orderSelection');
  const cancelled=o=>['cancelled','refunded'].includes(o.status);
  const summary=o=>(o.items||[]).map(i=>`${i.quantity} × ${i.product_name}${i.size?' ('+i.size+')':''}`).join(' · ');
  async function search(){
    const run=++sequence;message.textContent='Searching Numbers…';selection.replaceChildren();results.replaceChildren();
    try{
      const {data}=await api('/orders?q='+encodeURIComponent($('orderQuery').value.trim()));
      if(run!==sequence||!dialog.open)return;
      message.textContent=data.cached?'Numbers is unavailable. Showing saved copies; recent edits may be missing.':data.more?'Showing 25 matches. Enter more of the order number or name to narrow the search.':data.orders.length?'Select an order to continue.':'No matching Numbers order. Check the order number or try a different search.';
      results.innerHTML=data.orders.map(o=>`<button type="button" class="order-result" data-order="${esc(o.id)}" ${cancelled(o)?'disabled':''}>
        <strong>${esc(o.order_number)}</strong><small class="scope-label">${o.ops_scope==='current'?'Orders New Operation':'Older order'}</small><span>${esc(o.customer_name)}</span>
        <small>${esc(o.order_date)} · ${esc(o.fulfillment_method||'Courier not selected')} · ${esc(o.status)}</small>
        <span class="order-items">${esc(summary(o))}</span>
        <small>${cancelled(o)?'Order cancelled / refunded':o.shipment_id?'Existing shipment — add more proof':'Select this order'}</small>
        ${data.cached?`<small>Saved ${esc(when(o.synced_at))}</small>`:''}
      </button>`).join('');
    }catch(e){if(run===sequence)message.textContent=e.message;}
  }
  async function choose(id){
    const run=++sequence;message.textContent='Checking this order…';selection.replaceChildren();
    try{
      const {data}=await api('/orders?id='+encodeURIComponent(id));
      if(run!==sequence||!dialog.open)return;
      const o=data.orders[0];if(!o)throw Error('This order was not found. Search again.');
      if(cancelled(o))throw Error('This order is cancelled or refunded.');
      if(tab==='shipped'&&o.shipment_id){dialog.close();await detail(o.shipment_id);return;}
      if(tab==='shipped'&&data.existing_records?.length){
        message.textContent='An older shipment already uses this order number. Select the existing shipment to link it to Numbers.';
        selection.innerHTML=`<h3>${esc(o.order_number)} · ${esc(o.customer_name)}</h3>`;
        for(const r of data.existing_records){
          const b=document.createElement('button');b.type='button';b.className='order-result';
          b.textContent=`Use existing shipment: ${r.customer} · ${statuses[r.status]||r.status} · ${when(r.created_at)}`;
          b.onclick=async()=>{
            b.disabled=true;
            try{const linked=await api('/orders/link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:o.id,record_id:r.id})});dialog.close();await detail(linked.data.record_id);}
            catch(e){if(e.record_id){dialog.close();await detail(e.record_id);}else message.textContent=e.message;}
            finally{b.disabled=false;}
          };
          selection.append(b);
        }
        selection.scrollIntoView({block:'nearest'});return;
      }
      dialog.close();openEditor(null,'create',o);
      if(data.cached)$('formHint').textContent='Using the saved Numbers order from '+when(o.synced_at)+'. Check the details before uploading.';
    }catch(e){if(run===sequence)message.textContent=e.message;}
  }
  results.onclick=e=>{const b=e.target.closest('[data-order]');if(b)choose(b.dataset.order);};
  $('orderSearchForm').onsubmit=e=>{e.preventDefault();clearTimeout(searchTimer);search();};
  $('orderQuery').oninput=()=>{sequence++;clearTimeout(searchTimer);searchTimer=setTimeout(search,350);};
  dialog.addEventListener('close',()=>{sequence++;clearTimeout(searchTimer);results.replaceChildren();selection.replaceChildren();});
  window.DispatchOrders={open(){
    $('orderQuery').value='';selection.replaceChildren();results.replaceChildren();dialog.showModal();$('orderQuery').focus();search();
  }};
})();
