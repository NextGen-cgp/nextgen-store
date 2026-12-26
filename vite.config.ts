import {defineConfig} from 'vite'
export default defineConfig({base:process.env.BASE_PATH||'./',plugins:[{name:'version',generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({sha:process.env.GITHUB_SHA||'local'})})}}]})
