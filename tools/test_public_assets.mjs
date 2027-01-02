import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {copyApproved,copyPublicAssets} from './public-assets.mjs';

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(),'studio-asset-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('only reviewed files reach the output', t=>{
  const dir=temp(t), out=join(dir,'out');
  mkdirSync(join(dir,'assets'));
  for(const file of ['sample.png','extra.png'])writeFileSync(join(dir,'assets',file),'fixture');
  copyApproved(out,dir,['assets/sample.png']);
  assert.equal(readFileSync(join(out,'assets/sample.png'),'utf8'),'fixture');
  assert(!existsSync(join(out,'assets/extra.png')));
  assert.throws(()=>copyApproved(out,dir,['assets/sample.png']));
});
test('reject unapproved paths and extensions',t=>{
  const dir=temp(t);
  for(const file of ['assets/../notes.txt','other/plan.txt','assets/.env','assets/draft.zip','assets/screenshot.psd'])
    assert.throws(()=>copyApproved(join(dir,'out'),dir,[file]),/Unexpected/);
});
test('current asset list is reproducible',t=>{
  const out=temp(t);
  copyPublicAssets(out);
  for(const file of ['assets/studio/home.css','assets/studio/previews.js','arcade-lab/shelf/LICENSE.txt'])
    assert.deepEqual(readFileSync(file), readFileSync(join(out,file)));
});
