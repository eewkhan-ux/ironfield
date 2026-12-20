window.practiceLoader=async()=>{
 const go=new Go(),file=fetch('./practice.wasm')
 const {instance}=WebAssembly.instantiateStreaming
  ?await WebAssembly.instantiateStreaming(file,go.importObject).catch(async()=>WebAssembly.instantiate(await (await fetch('./practice.wasm')).arrayBuffer(),go.importObject))
  :await WebAssembly.instantiate(await (await file).arrayBuffer(),go.importObject)
 go.run(instance)
 if(!window.practiceFrame)throw Error('Runtime did not start')
}
