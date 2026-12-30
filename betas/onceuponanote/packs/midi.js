globalThis.openKeys=async (send,select)=>{
 if(!navigator.requestMIDIAccess)throw Error('Web MIDI is unavailable here. Try Chrome or use the virtual piano.')
 const api=await navigator.requestMIDIAccess({sysex:false})
 const keys=Array.from(api.inputs.values())
 if(!keys.length)throw Error('Connect a USB MIDI keyboard and try again.')
 let live=true
 const device=keys.length===1?keys[0]:await select(keys)
 function message(e){
  const [status,midi,velocity]=e.data,kind=status&240
  if(!live||![128,144].includes(kind))return
  send({type:kind===144&&velocity?'on':'off',midi,confidence:1,stamp:e.timeStamp})
 }
 function changed(){if(live&&device.state==='disconnected')send({type:'error',message:'Keyboard disconnected.'})}
 device.addEventListener('midimessage',message)
 device.addEventListener('statechange',changed)
 return ()=>{live=false;device.removeEventListener('midimessage',message);device.removeEventListener('statechange',changed);device.close().catch(()=>{})}
}
