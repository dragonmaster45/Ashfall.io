const C={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
const J=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"Content-Type":"application/json",...C}});
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>"ABCDEFGHJKLMNPQRSTUVWXYZ"[b%24]).join("");
const makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,"0")).join("");

export class Room {
  constructor(state,env){this.state=state;this.env=env;}
  async fetch(req){
    const u=new URL(req.url);
    if(req.method==="POST"&&(u.pathname==="/create"||u.pathname==="/join")){
      const b=await req.json().catch(()=>({}));
      const code=String(b.code||"").toUpperCase().replace(/[^A-Z]/g,"").slice(0,6);
      if(!/^[A-Z]{6}$/.test(code))return J({error:"Invalid room code"},400);
      const seats=await this.state.storage.get("seats")||{};
      if(u.pathname==="/create"){
        if(seats.p1)return J({error:"Room already exists"},409);
        const id=crypto.randomUUID(),token=makeToken();
        seats.p1={id,token,lastSeen:Date.now()};
        await this.state.storage.put("seats",seats);
        return J({code,id,token});
      }
      if(!seats.p1)return J({error:"Room not found"},404);
      if(seats.p2)return J({error:"Room is full"},409);
      const id=crypto.randomUUID(),token=makeToken();
      seats.p2={id,token,lastSeen:Date.now()};
      await this.state.storage.put("seats",seats);
      return J({code,id,token});
    }
    if(u.pathname==="/ws"){
      if(req.headers.get("Upgrade")!=="websocket")return J({error:"WebSocket upgrade required"},426);
      const id=u.searchParams.get("id"),token=u.searchParams.get("token");
      const seats=await this.state.storage.get("seats")||{};
      const seat=Object.values(seats).find(x=>x.id===id&&x.token===token);
      if(!seat)return J({error:"Invalid room seat"},401);
      const pair=new WebSocketPair(),client=pair[0],server=pair[1];
      server.serializeAttachment({id});
      this.state.acceptWebSocket(server,[id]);
      seat.lastSeen=Date.now();
      await this.state.storage.put("seats",seats);
      for(const peer of this.state.getWebSockets()){
        const a=peer.deserializeAttachment();
        if(a&&a.id!==id){
          try{
            server.send(JSON.stringify({t:"peerjoin",d:{peer:a.id}}));
            peer.send(JSON.stringify({t:"peerjoin",d:{peer:id}}));
          }catch{}
        }
      }
      server.send(JSON.stringify({t:"welcome",d:{}}));
      return new Response(null,{status:101,webSocket:client});
    }
    return J({error:"Not found"},404);
  }
  async webSocketMessage(ws,msg){
    if(typeof msg!=="string")return;
    if(msg==="ping"){try{ws.send("pong")}catch{}return;}
    if(msg.length>8192){try{ws.close(1009,"too large")}catch{}return;}
    let m;try{m=JSON.parse(msg)}catch{return;}
    if(!m||!["lob","inp","sig"].includes(m.t))return;
    const a=ws.deserializeAttachment();
    if(!a?.id)return;
    const out=JSON.stringify({t:m.t,d:{peer:a.id,data:m.d}});
    for(const p of this.state.getWebSockets()){
      const q=p.deserializeAttachment();
      if(q&&q.id!==a.id){try{p.send(out)}catch{}}
    }
  }
  async webSocketClose(ws){
    const a=ws.deserializeAttachment();
    if(!a)return;
    // Tell the remaining player that their opponent disconnected.
    for(const peer of this.state.getWebSockets()){
      const other=peer.deserializeAttachment();
      if(other&&other.id!==a.id){
        try{peer.send(JSON.stringify({t:"peerleft",d:{peer:a.id}}));}catch{}
      }
    }
    const seats=await this.state.storage.get("seats")||{};
    for(const s of Object.values(seats))if(s.id===a.id)s.lastSeen=Date.now();
    await this.state.storage.put("seats",seats);
    await this.state.storage.setAlarm(Date.now()+900000);
  }
  async webSocketError(ws){await this.webSocketClose(ws);}
  async alarm(){
    const seats=await this.state.storage.get("seats")||{};
    for(const key of ["p1","p2"]){
      if(seats[key]&&Date.now()-seats[key].lastSeen>900000)delete seats[key];
    }
    await this.state.storage.put("seats",seats);
    if(Object.keys(seats).length)await this.state.storage.setAlarm(Date.now()+900000);
  }
}

export default {
  async fetch(req,env){
    const u=new URL(req.url);
    if(req.method==="OPTIONS")return new Response(null,{status:204,headers:C});
    if(u.pathname==="/health")return J({ok:true,service:"ashfall-room-server",version:1,transport:"durable-objects-websocket"});
    if(u.pathname==="/api/rooms/quick")return J([]);
    if(u.pathname==="/api/create"||u.pathname==="/api/join"){
      if(req.method!=="POST")return J({error:"POST required"},405);
      const b=await req.json().catch(()=>({}));
      const code=b.quick?makeCode():String(b.code||"").toUpperCase().replace(/[^A-Z]/g,"").slice(0,6);
      if(!/^[A-Z]{6}$/.test(code))return J({error:"Invalid room code"},400);
      const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
      const path=u.pathname==="/api/create"?"/create":"/join";
      const r=await stub.fetch("https://room.internal"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
      return new Response(r.body,{status:r.status,headers:{"Content-Type":"application/json",...C}});
    }
    if(u.pathname.startsWith("/ws/")){
      const code=decodeURIComponent(u.pathname.slice(4)).toUpperCase();
      if(!/^[A-Z]{6}$/.test(code))return J({error:"Invalid room code"},400);
      const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
      const target=new URL("https://room.internal/ws");
      target.search=u.search;
      return stub.fetch(new Request(target.toString(),req));
    }
    return J({error:"Not found"},404);
  }
};