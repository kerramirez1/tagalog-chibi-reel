"""Render a trusted, local offline story HTML to a silent H.264 movie (full or frame-exact chunk)."""
import argparse, base64, math, shutil, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('html',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--width',type=int,default=1080,help='positive even width in pixels')
    cli.add_argument('--height',type=int,help='positive even height in pixels, defaults to 9:16')
    cli.add_argument('--fps',type=int,default=60)
    cli.add_argument('--motion-blur',type=int,default=1,help='sub-frame shutter samples per output frame (e.g. 4 for smooth whip-pans)')
    cli.add_argument('--shutter',type=float,default=0.5,help='shutter angle fraction of a frame (0.1 to 1.0) when --motion-blur > 1')
    cli.add_argument('--crf',type=int,default=16,help='H.264 CRF quality (lower is sharper)')
    cli.add_argument('--chrome',help='optional path to a Chromium executable')
    cli.add_argument('--no-text',action='store_true')
    cli.add_argument('--start',type=float,default=0)
    cli.add_argument('--end',type=float)
    cli.add_argument('--chunk-index',type=int,help='0-based chunk index for parallel rendering (requires --chunk-count)')
    cli.add_argument('--chunk-count',type=int,help='total number of parallel chunks (e.g. 8)')
    args=cli.parse_args()
    if args.height is None:
        if args.width%18: cli.error('Specify --height or use an exact 9:16 width such as 1080 or 720')
        args.height=args.width*16//9
    if any(n<=0 or n%2 for n in (args.width,args.height)) or args.fps<=0 or args.motion_blur<1:
        cli.error('Use positive even pixel dimensions, positive FPS, and --motion-blur >= 1')
    if (args.chunk_index is None) != (args.chunk_count is None):
        cli.error('Provide both --chunk-index and --chunk-count together')
    if args.chunk_count is not None and not (0 <= args.chunk_index < args.chunk_count):
        cli.error('Require 0 <= --chunk-index < --chunk-count')
    if not args.html.is_file() or args.out.exists(): cli.error('Use a readable HTML and a fresh output path')
    if not shutil.which('ffmpeg'): cli.error('Install FFmpeg first')
    mb=args.motion_blur
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chrome,headless=True,
            args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        page.goto(args.html.resolve().as_uri()+f'?render&width={args.width}&height={args.height}')
        if errors: raise RuntimeError(errors[:2])
        page.evaluate('async()=>{await window.app.ready}')
        duration,w,h=page.evaluate('()=>[app.duration,app.renderer.domElement.width,app.renderer.domElement.height]')
        if w!=args.width or h!=args.height: raise ValueError('Incorrect canvas dimensions')
        if args.chunk_count is not None:
            total_frames=math.ceil(duration*args.fps-1e-8)
            f_start=(total_frames*args.chunk_index)//args.chunk_count
            f_end=(total_frames*(args.chunk_index+1))//args.chunk_count
            frame_indices=range(f_start,f_end)
            base_offset=0.0
        else:
            end=duration if args.end is None else args.end
            if not 0<=args.start<end<=duration: cli.error('Choose an interval within the animation')
            frames=math.ceil((end-args.start)*args.fps-1e-8)
            frame_indices=range(frames)
            base_offset=args.start
        frames=len(frame_indices)
        cmd=['ffmpeg','-hide_banner','-loglevel','error','-n','-f','image2pipe',
             '-framerate',str(args.fps*mb),'-vcodec','mjpeg','-i','pipe:0']
        if mb>1:
            vf=f"tmix=frames={mb}:weights='{' '.join(['1']*mb)}',select='eq(mod(n\\,{mb})\\,{mb-1})',setpts=N/({args.fps}*TB)"
            cmd+=['-vf',vf,'-r',str(args.fps)]
        cmd+=['-an','-c:v','libx264','-threads','3','-preset','fast',
              '-crf',str(args.crf),'-pix_fmt','yuv420p','-movflags','+faststart',str(args.out)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
            try:
                for step,fi in enumerate(frame_indices):
                    base_t=base_offset+fi/args.fps
                    for s in range(mb):
                        sub_t=base_t+(0 if mb==1 else (s/(mb-1)-0.5)*args.shutter/args.fps)
                        sub_t=max(0.0,min(duration-1e-6,sub_t))
                        jpg=page.evaluate("""([t,text])=>{
                            window.app.drawAt(t,text);
                            return window.app.renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1];
                        }""",[sub_t,not args.no_text])
                        if errors: raise RuntimeError(errors[:2])
                        proc.stdin.write(base64.b64decode(jpg))
                    if (step+1)%30==0: print(step+1,'/',frames,flush=True)
            finally:
                proc.stdin.close()
            if proc.wait(): raise RuntimeError('FFmpeg failed')
        browser.close()
        tag=f' chunk {args.chunk_index}/{args.chunk_count}' if args.chunk_count is not None else ''
        print(f'{args.out}{tag} • {frames} frames • {w}×{h} @ {args.fps}fps (blur={mb}x)')
if __name__=='__main__': main()
