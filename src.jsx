import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
const initial={clientId:1,roomId:1,startDate:'',endDate:'',preferences:''};
function App(){
  const [id,setId]=useState(''),[form,setForm]=useState(initial),[message,setMessage]=useState('');
  async function operation(method){
    const current=method==='POST'?'':`/${id}`;
    const options={method};
    if(method==='POST'||method==='PUT'){
      options.headers={'Content-Type':'application/json'};
      options.body=JSON.stringify(form);
    }
    try{
      const response=await fetch('/api/bookings'+current,options);
      if(!response.ok) throw new Error(`HTTP ${response.status}`);
      if(response.status===204){setId('');setForm(initial);setMessage('Réservation supprimée.');return;}
      const value=await response.json();
      setId(String(value.id));setForm(value);setMessage(`Réservation ${value.id} chargée.`);
    }catch(error){setMessage(error.message);}
  }
  const types={clientId:'number',roomId:'number',startDate:'date',endDate:'date',preferences:'text'};
  const names={clientId:'Client',roomId:'Chambre',startDate:'Arrivée',endDate:'Départ',preferences:'Préférences'};
  return <main><h1>Réservations hôtel</h1>
    <label>Identifiant <input value={id} type="number" onChange={event=>setId(event.target.value)}/></label>
    <button disabled={!id} onClick={()=>operation('GET')}>Rechercher</button>
    <p role="status">{message}</p>
    <form onSubmit={event=>{event.preventDefault();operation(id?'PUT':'POST');}}>
      {Object.keys(types).map(name=><p key={name}><label>{names[name]} <input required={name!=='preferences'}
        type={types[name]} value={form[name]} onChange={event=>setForm({...form,[name]:types[name]==='number'?Number(event.target.value):event.target.value})}/></label></p>)}
      <button>Enregistrer</button><button type="button" disabled={!id} onClick={()=>operation('DELETE')}>Supprimer</button>
      <button type="button" onClick={()=>{setId('');setForm(initial);}}>Nouvelle réservation</button>
    </form>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
