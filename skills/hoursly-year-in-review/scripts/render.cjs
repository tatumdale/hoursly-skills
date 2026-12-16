const fs=require('fs'),cp=require('child_process'),path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),__dirname]}));
(async()=>{
 const html=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
 const tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'review-'));
 let browser,ff;
 try{
 cp.execFileSync(process.execPath,[path.join(__dirname,'music.cjs')],{cwd:tmp});
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
 const page=await browser.newPage({offline:true});
 await page.goto(pathToFileURL(html).href+'?render');
 ff=cp.spawn('ffmpeg',['-v','error','-n','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-f','s16le','-ar','48000','-ac','2','-i',path.join(tmp,'score.pcm'),'-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-af','volume=-4dB','-c:a','aac','-b:a','192k','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
 const done=new Promise(resolve=>{ff.on('close',resolve);ff.on('error',()=>resolve(1))});
 ff.stdin.on('error',()=>{});
 for(let i=0;i<900;i++){
 const frame=await page.evaluate(i=>{paint(i/30);return c.toDataURL('image/jpeg',.96).split(',')[1]},i);
 await new Promise((resolve,reject)=>ff.stdin.write(Buffer.from(frame,'base64'),err=>err?reject(err):resolve()));
 }
 ff.stdin.end();if(await done!==0)throw Error('FFmpeg failed');
 }finally{if(ff&&ff.exitCode===null)ff.kill();if(browser)await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
