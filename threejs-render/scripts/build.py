"""Bundle any new stickman movie, or opt in to the reference study."""
import argparse, json, subprocess
from pathlib import Path

assets=Path(__file__).resolve().parent.parent/'assets'
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('out',type=Path)
    p.add_argument('--project',type=Path,default=Path.cwd(),help='parent of node_modules')
    source=p.add_mutually_exclusive_group(required=True)
    source.add_argument('--scene',type=Path,help='new project JS defining createStory')
    source.add_argument('--study',action='store_true',help='build the original reference study')
    p.add_argument('--player',type=Path,help='optional custom HTML with engine and scene markers')
    a=p.parse_args()
    if a.out.exists(): p.error('Use a fresh output path')
    if a.study: a.scene=assets/'scene.js'
    if a.player is None: a.player=assets/('player.html' if a.study else 'story.html')
    root=a.project.resolve()
    deps=root/'node_modules'
    for package,ver in [('three','0.180.0'),('esbuild','0.25.11')]:
        f=deps/package/'package.json'
        if not f.exists() or json.loads(f.read_text(encoding='utf8'))['version']!=ver:
            p.error('In the project, run npm install --no-save three@0.180.0 esbuild@0.25.11')
    bundled=subprocess.run(['node','-e',"""const esbuild=require('esbuild');
        const out=esbuild.buildSync({stdin:{contents:"window.THREE=require('three');",resolveDir:process.cwd()},
        bundle:true,minify:true,write:false,legalComments:'inline'});process.stdout.write(out.outputFiles[0].text);"""],
        cwd=root,capture_output=True,check=True).stdout.decode()
    licence=(deps/'three'/'LICENSE').read_text(encoding='utf8')
    player=a.player.read_text(encoding='utf8')
    if '/*__CUTS__*/' in player and not a.study:
        p.error('Use the generic story player or a custom one without reference labels')
    if '/*__CUTS__*/' in player:
        ref=(assets.parent/'references'/'railway-study.md').read_text(encoding='utf8')
        table=ref.split('## ',1)[0]
        rows=[[c.strip() for c in ln.strip('|').split('|')] for ln in table.splitlines() if ln.startswith('| ')][1:]
        player=player.replace('/*__CUTS__*/',json.dumps(rows,ensure_ascii=False).replace('</script','<\\/script'))
    scene=a.scene.read_text(encoding='utf8')
    if not a.study:
        scene=(assets/'stickman.js').read_text(encoding='utf8')+'\n'+scene
    for marker,code in [('/*__ENGINE__*/','/*!\n'+licence+'\n*/\n'+bundled),
                        ('/*__SCENE__*/',scene)]:
        if player.count(marker)!=1: p.error('Missing template marker '+marker)
        player=player.replace(marker,code.replace('</script','<\\/script'))
    a.out.write_text(player,encoding='utf8')
    print(a.out.resolve())
if __name__=='__main__': main()
