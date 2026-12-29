import test from 'node:test';
import assert from 'node:assert/strict';
import { dialogueFrame, wrapDialogueText, longDialogueSample } from '../src/pages/characterDialoguePresentation.ts';
const text='今天也辛苦了，过来休息一会儿吧。';
test('whole sentence appears immediately and then fades out',()=>{
 assert.equal(dialogueFrame(text,'whole',0).text,text);
 assert.equal(dialogueFrame(text,'whole',4000).fading,true);
 assert.equal(dialogueFrame(text,'whole',4250).visible,false);
});
test('comma clauses replace one another and retain punctuation',()=>{
 assert.equal(dialogueFrame(text,'clauses',0).text,'今天也辛苦了，');
 assert.equal(dialogueFrame(text,'clauses',1800).text,'过来休息一会儿吧。');
 assert.equal(dialogueFrame(text,'clauses',3850).visible,false);
 assert.equal(dialogueFrame('你好, hello','clauses',1800).text,'hello');
});
test('typewriter preserves unicode, finishes and disappears',()=>{
 assert.equal(dialogueFrame('你😀好','typing',65).text,'你😀');
 assert.equal(dialogueFrame(text,'typing',text.length*65).text,text);
 assert.equal(dialogueFrame(text,'typing',10000).visible,false);
});
test('long content has time to read and empty content has no bubble',()=>{
 assert.equal(dialogueFrame('长'.repeat(100),'whole',5000).visible,true);
 assert.equal(dialogueFrame('','whole',0).visible,false);
});

test('dialogue wraps after 20 characters including punctuation without losing content',()=>{
 const wrapped=wrapDialogueText(longDialogueSample);
 const lines=wrapped.split('\n');
 assert.ok(lines.length>1);
 assert.ok(lines.slice(0,-1).every(line=>Array.from(line).length===20));
 assert.ok(Array.from(lines.at(-1)).length<=20);
 assert.equal(lines.join(''),longDialogueSample);
 assert.equal(wrapDialogueText('短台词。'),'短台词。');
});

test('wrapping keeps existing line breaks and complete emoji graphemes',()=>{
 const emoji='👨‍👩‍👧‍👦';
 assert.equal(wrapDialogueText('甲'.repeat(19)+emoji+'乙'),'甲'.repeat(19)+emoji+'\n乙');
 assert.equal(wrapDialogueText('第一句\r\n第二句'),'第一句\n第二句');
 assert.equal(dialogueFrame(emoji+'你好','typing',0).text,emoji);
});
