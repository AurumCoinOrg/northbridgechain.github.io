import { WebSocketServer } from "ws"

let wss: WebSocketServer | null = null

export function getWSServer(server:any){

if(wss) return wss

wss = new WebSocketServer({ server })

wss.on("connection",(ws)=>{
console.log("WS client connected")

ws.on("close",()=>{
console.log("WS client disconnected")
})

})

return wss
}

export function broadcastTrade(trade:any){

if(!wss) return

const msg = JSON.stringify({
type:"trade",
data:trade
})

wss.clients.forEach((client:any)=>{
if(client.readyState === 1){
client.send(msg)
}
})

}
