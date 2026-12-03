import {createServer} from 'vite';
// Stable QA session: source writes during a long scenario must not reload the test's selection.
const server=await createServer({server:{host:'127.0.0.1',port:Number(process.argv[2]),strictPort:true,hmr:false,watch:{ignored:['**/.local-inputs/**']}}});
await server.listen();
