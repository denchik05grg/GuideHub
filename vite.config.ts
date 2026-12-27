import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteStaticCopy } from 'vite-plugin-static-copy'

export default defineConfig({
  plugins:[react(),viteStaticCopy({targets:[{
    src:['node_modules/tesseract.js/dist/worker.min.js','node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
      ...['eng','rus'].map(code=>'node_modules/@tesseract.js-data/'+code+'/4.0.0_best_int/'+code+'.traineddata.gz')],
    dest:'ocr',rename:{stripBase:true}
  }]}),VitePWA({
    registerType:'autoUpdate',
    manifest:{
      name:'GuideHub · Гайдотека',short_name:'GuideHub',lang:'ru',
      start_url:'./',display:'standalone',theme_color:'#0c0c15',background_color:'#0c0c15',
      icons:[192,512].map(n=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
    },
    workbox:{globPatterns:['**/*.{js,css,html,png,jpg,webp,woff2,webmanifest,gz}','maps/**/*.{json,txt}'],maximumFileSizeToCacheInBytes:4*1024*1024}
  })]
})
