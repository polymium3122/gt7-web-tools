import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestedCopyName } from '../src/ui/configurations.ts';
import { createSavedSetupStore } from '../src/storage/saved-setups.ts';
import { createRoomEditorState, encodeRoomSnapshot } from '../src/sharing/room-codec.ts';
test('copy suggestions are unique case-insensitively and fit the name limit',()=>{
 assert.equal(suggestedCopyName('Race',[]),'Race – Copy');
 assert.equal(suggestedCopyName('Race',[{name:'race – copy'},{name:'Race – Copy 2'}]),'Race – Copy 3');
 assert.equal(suggestedCopyName('X'.repeat(80),[]).length,80);
});
test('a duplicate remains independent when either configuration is updated',()=>{
 let raw=null,id=0;
 const store=createSavedSetupStore(()=>({getItem:()=>raw,setItem:(_key,value)=>raw=value}),'library',()=>String(++id));
 const state=createRoomEditorState(), snapshot=encodeRoomSnapshot(state);
 const original=store.save('Original',snapshot);
 const copy=store.save(suggestedCopyName(original.name,store.read()),original.snapshot);
 assert.notEqual(copy.id,original.id);
 state.basic.basePp=600;store.save(copy.name,encodeRoomSnapshot(state),copy);
 assert.equal(store.load(original.id).snapshot,snapshot);
 assert.notEqual(store.load(copy.id).snapshot,snapshot);
 assert.equal(store.read().length,2);
});
