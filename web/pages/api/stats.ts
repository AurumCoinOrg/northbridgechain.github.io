const RPC = process.env.RPC_URL || "https://northbridgechain.com/api/rpc";

const NBCX = "0x6f6b16c998c74c661cae800ddd60430b42c01d6d";

async function rpc(method,params=[]){
  const r = await fetch(RPC,{
    method:"POST",
    headers:{"content-type":"application/json"},
    body:JSON.stringify({
      jsonrpc:"2.0",
      id:1,
      method,
      params
    })
  });

  const j = await r.json();
  if(j.error) throw new Error(j.error.message);
  return j.result;
}

export default async function handler(req,res){

  try{

    const block = await rpc("eth_blockNumber",[]);
    const latestBlock = parseInt(block,16);

    const supply = await rpc("eth_call",[
      {
        to:NBCX,
        data:"0x18160ddd"
      },
      "latest"
    ]);

    const totalSupply = parseInt(supply,16) / 1e18;

    res.status(200).json({
      latestBlock,
      totalSupply
    });

  }catch(e){

    res.status(500).json({error:e.message});

  }

}
