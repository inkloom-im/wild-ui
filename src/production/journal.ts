export interface MessageRow{
  id:string;
  question:string;
  reply:string;
  revision:number;
}
type Task<T>=(store:IDBObjectStore,done:(value:T)=>void)=>void;

/** Store only the changed message and reject stale writes in the same IndexedDB transaction. */
export function messageJournal(account:string,thread:string){
  if(!account.trim()||!thread.trim())throw Error('Account and thread are required');
  const prefix=[account,thread];
  function transaction<T>(mode:IDBTransactionMode,task:Task<T>){
    return new Promise<T>((resolve,reject)=>{
      const request=indexedDB.open('wild-ui:messages:13',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('messages');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        let value:T;
        try{
          const tx=db.transaction('messages',mode);
          tx.onabort=()=>reject(tx.error??Error('Conflict'));
          tx.oncomplete=()=>resolve(value);
          task(tx.objectStore('messages'),result=>{value=result;});
        }catch(error){reject(error);}finally{db.close();}
      };
    });
  }
  const range=()=>IDBKeyRange.bound(prefix,[...prefix,[]],true,true);
  return {
    write(message:MessageRow){
      if(!message.id||!Number.isSafeInteger(message.revision)||message.revision<0)throw Error('Invalid message');
      const key=[...prefix,message.id],next={...message,revision:message.revision+1};
      return transaction<MessageRow>('readwrite',(store,done)=>{
        const get=store.get(key);
        get.onsuccess=()=>{
          if((get.result?.revision??0)!==next.revision-1){store.transaction.abort();return;}
          store.put({...next,search:(next.question+'\n'+next.reply).toLowerCase()},key);
          done(next);
        };
      });
    },
    search(term:string,limit=30,signal?:AbortSignal){
      if(!Number.isSafeInteger(limit)||limit<1||limit>500)throw RangeError('Invalid limit');
      const text=term.trim().toLowerCase();
      return transaction<MessageRow[]>('readonly',(store,done)=>{
        const matches:MessageRow[]=[];
        const cursor=store.openCursor(range(),'prev');
        cursor.onsuccess=()=>{
          if(signal?.aborted){store.transaction.abort();return;}
          const current=cursor.result;
          if(!current||matches.length===limit){done(matches);return;}
          const {search,...message}=current.value;
          if(search.includes(text))matches.push(message);
          current.continue();
        };
      });
    },
    clear(){
      return transaction<void>('readwrite',(store,done)=>{store.delete(range());done(undefined);});
    }
  };
}
