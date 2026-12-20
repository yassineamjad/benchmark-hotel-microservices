import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import grpc from '@grpc/grpc-js';
import loader from '@grpc/proto-loader';
import xml from 'xml-js';

const definition = loader.loadSync(new URL('./server/src/main/proto/hotel.proto',import.meta.url).pathname,
  {longs:String,defaults:true});
const grpcClient = new (grpc.loadPackageDefinition(definition).hotel.HotelService)(
  '127.0.0.1:19182',grpc.credentials.createInsecure());
const [userArg='10', requestArg='100', kiloArg='1'] = process.argv.slice(2);
const concurrency=Number(userArg), count=Number(requestArg), kib=Number(kiloArg);
if(![concurrency,count,kib].every(Number.isSafeInteger)||concurrency<1||concurrency>1000||count<1||![1,10,100].includes(kib)) {
  throw new Error('Usage: npm run bench -- <1-1000 concurrents> <cycles> <1, 10 ou 100 KiB>');
}
async function checked(url, options={}){
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}
function json(body){return {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};}
const rest={
  create:async value=>(await checked('http://127.0.0.1:18182/api/bookings',{method:'POST',...json(value)})).json(),
  read:async id=>(await checked(`http://127.0.0.1:18182/api/bookings/${id}`)).json(),
  update:async value=>(await checked(`http://127.0.0.1:18182/api/bookings/${value.id}`,{method:'PUT',...json(value)})).json(),
  delete: id=>checked(`http://127.0.0.1:18182/api/bookings/${id}`,{method:'DELETE'}),
};
async function graphql(query,variables,field){
  const response=await checked('http://127.0.0.1:18183/',{method:'POST',...json({query,variables})});
  const outcome=await response.json();
  if(outcome.errors) throw new Error(outcome.errors[0].message);
  return outcome.data[field];
}
const selection='{id clientId roomId startDate endDate preferences}';
function graphInput({clientId,roomId,startDate,endDate,preferences}){
  return {clientId:String(clientId),roomId:String(roomId),startDate,endDate,preferences};
}
const graph={
  create:value=>graphql(`mutation($input:BookingInput!){create(input:$input)${selection}}`,{input:graphInput(value)},'create'),
  read:id=>graphql(`query($id:ID!){booking(id:$id)${selection}}`,{id:String(id)},'booking'),
  update:value=>graphql(`mutation($id:ID!,$input:BookingInput!){update(id:$id,input:$input)${selection}}`,{id:String(value.id),input:graphInput(value)},'update'),
  delete:id=>graphql('mutation($id:ID!){delete(id:$id)}',{id:String(id)},'delete'),
};
function fields(record){
  return Object.fromEntries(Object.entries(record).map(([name,value])=>[name,{_text:String(value)}]));
}
async function soap(op,value) {
  const body=xml.js2xml({'s:Envelope':{_attributes:{'xmlns:s':'http://schemas.xmlsoap.org/soap/envelope/','xmlns:h':'urn:mliaedu:hotel'},
    's:Body':{[`h:${op}`]:fieldsOrBooking(value)}}},{compact:true});
  const response=await checked('http://127.0.0.1:18182/soap/hotel',{method:'POST',headers:{'Content-Type':'text/xml'},body});
  const doc=xml.xml2js(await response.text(),{compact:true});
  const bodyNode=Object.values(doc)[0];
  const soapBody=Object.entries(bodyNode).find(([key])=>key.endsWith(':Body')||key==='Body')?.[1];
  const operation=Object.entries(soapBody).find(([key])=>key.endsWith('Response'))?.[1];
  const result=operation?.return;
  if(!result) throw new Error('Réponse SOAP sans résultat.');
  return result._text ?? Object.fromEntries(Object.entries(result).map(([name,entry])=>[name,entry._text]));
}
function fieldsOrBooking(value){return typeof value==='object'?{booking:fields(value)}:fields({id:value});}
const soapClient={create:x=>soap('create',x),read:id=>soap('read',id),update:x=>soap('update',x),delete:id=>soap('delete',id)};
const rpc=Object.fromEntries(['create','read','update','delete'].map(name=>[name,value=>new Promise((resolve,reject)=>{
  const argument=typeof value==='object'?value:{id:value};
  grpcClient[name](argument,{deadline:Date.now()+15000},(error,result)=>error?reject(error):resolve(result));
})]));

const input={clientId:1,roomId:1,startDate:'2027-01-01',endDate:'2027-01-05',preferences:'x'.repeat(kib*1024-115)};
console.log('transport,operation,workers,kib,cycles,success,errors,p50_ms,p95_ms,requests_per_sec');
let allErrors=0;
for(const [transport, api] of [['REST',rest],['SOAP',soapClient],['GraphQL',graph],['gRPC',rpc]]){
  const metric=Object.fromEntries(['create','read','update','delete'].map(name=>[name,{times:[],errors:0}]));
  let next=0;
  const start=performance.now();
  async function measure(name,callback){
    const begin=performance.now();
    try{const result=await callback();metric[name].times.push(performance.now()-begin);return result;}
    catch(error){metric[name].errors++;allErrors++;if(allErrors<8)console.error(transport,name,error.message);throw error;}
  }
  async function worker(){
    while(next++<count){
      let id;
      try{
        const created=await measure('create',()=>api.create(input)); id=created.id;
        await measure('read',async()=>assert.equal((await api.read(id)).preferences,input.preferences));
        await measure('update',async()=>assert.equal((await api.update({...input,id,preferences:'y'+input.preferences.slice(1)})).preferences[0],'y'));
        await measure('delete',()=>api.delete(id)); id=null;
      }catch{if(id) await api.delete(id).catch(()=>{});}
    }
  }
  await Promise.all(Array.from({length:Math.min(concurrency,count)},worker));
  const seconds=(performance.now()-start)/1000;
  for(const [name,{times,errors}] of Object.entries(metric)){
    times.sort((a,b)=>a-b);
    const p=percentile=>times[Math.max(0,Math.ceil(percentile*times.length)-1)]?.toFixed(2)??'';
    console.log([transport,name,concurrency,kib,count,times.length,errors,p(0.5),p(0.95),(times.length/seconds).toFixed(1)].join(','));
  }
}
grpcClient.close();
if(allErrors) process.exitCode=1;
