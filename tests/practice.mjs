import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {practicePacks} from '../dist/practice-data.js';
import {practiceAccents} from '../dist/practice-accents.js';
import {practicePage,practiceShortcut,practiceLink,printSheetCard,mockAnswerLink,weekAnswerLink} from '../dist/practice.js';
import {teacherLink,teacherLocation,studentPages} from '../dist/navigation.js';
assert.equal(practicePacks.length,20);
assert.equal(practiceAccents.length,20);
assert.equal(new Set(practicePacks.map(p=>p[0])).size,20);
for(let i=1;i<=20;i++){
 const p=practicePacks[i-1];assert.equal(p.length,13);assert.equal(p[3].length,3);assert.equal(p[5].length,3);assert.equal(p[6].length,9);
 assert.equal(p[12].split(';').length,3);for(const q of [...p[3],...p[5]])assert.ok(q.every(Boolean));
 globalThis.location={hash:'#practice/week-'+i};
 const html=practicePage();
 const asset='week-'+String(i).padStart(2,'0');
 for(const ext of ['mp3','pdf']){
  const file=new URL('../dist/practice-assets/'+asset+'.'+ext,import.meta.url);
  assert.ok(statSync(file).size>1000);
  assert.ok(html.includes('/practice-assets/'+asset+'.'+ext));
  const header=readFileSync(file).subarray(0,5);
  if(ext==='pdf')assert.equal(header.toString(),'%PDF-');
  else assert.ok(header.subarray(0,3).toString()==='ID3'||header[0]===255);
 }
 assert.match(html,/audio controls/);
 const accent=practiceAccents[i-1];assert.equal(accent.week,i);assert.equal(accent.terms.length,3);
 assert.ok(accent.turns.some(t=>t[1].startsWith('b'))&&accent.turns.some(t=>t[1].startsWith('a')));
 assert.ok(html.includes(asset+'-accents.mp3'));assert.match(html,/British &amp; American English/);
 assert.match(html,/uk-us-language-practice.pdf/);
 assert.ok(statSync(new URL('../dist/practice-assets/'+asset+'-accents.mp3',import.meta.url)).size>1000);
 
 if(i===1){
  assert.match(html,/week-01-dialogue\.mp3/);
  assert.match(html,/Reload conversation/);
  assert.match(html,/review conversation transcript/i);
  assert.ok(statSync(new URL('../dist/practice-assets/week-01-dialogue.mp3',import.meta.url)).size>1000);
 }else{assert.doesNotMatch(html,/week-01-dialogue\.mp3/);}

 const readingPath=asset+'-reading.pdf';
 assert.ok(html.includes('/practice-assets/'+readingPath));
 assert.equal(readFileSync(new URL('../dist/practice-assets/'+readingPath,import.meta.url)).subarray(0,5).toString(),'%PDF-');
 const sheetPath='week-'+String(i).padStart(2,'0')+'-answer-sheets.pdf';
 assert.match(html,new RegExp('/print-sheets/'+sheetPath));
 assert.match(weekAnswerLink(i),/download=/);
 assert.equal(readFileSync(new URL('../dist/print-sheets/'+sheetPath,import.meta.url)).subarray(0,5).toString(),'%PDF-');assert.doesNotMatch(html,/device's English text-to-speech/);
 for(const pattern of [/Listening lab/,/Reading room/,/Task 1/,/Task 2/,/Part 3/,/Teacher-led discussion/,/data-practice-quiz="listening"/,/data-practice-quiz="reading"/])assert.match(html,pattern);
 assert.equal(teacherLink('#practice/week-'+i),'#teacher/practice/week-'+i);
 location.hash='#teacher/practice/week-'+i;assert.match(practicePage(),new RegExp('Week '+i+' ·'));
}
location.hash='#practice';assert.equal((practicePage().match(/Open Week \d+/g)||[]).length,20);
assert.match(practiceLink(8),/#practice\/week-8/);assert.match(practiceShortcut(),/#practice/);
assert.equal(studentPages.practice,'20-week practice');
assert.equal(teacherLocation('#practice/week-21'),'#teacher/practice');
for(const file of ['listening-answer-sheet.pdf','reading-answer-sheet.pdf','writing-task-1-answer-sheet.pdf','writing-task-2-answer-sheet.pdf','speaking-notes-sheet.pdf','writing-continuation-sheet.pdf','full-test-answer-sheets.pdf',...Array.from({length:8},(_,i)=>'mock-week-'+String(i+1).padStart(2,'0')+'-answer-sheets.pdf')]){
 assert.equal(readFileSync(new URL('../dist/print-sheets/'+file,import.meta.url)).subarray(0,5).toString(),'%PDF-');
 assert.ok(printSheetCard().includes('/print-sheets/'+file));
}
for(let i=1;i<=8;i++)assert.match(mockAnswerLink(i),/download=/);
assert.equal(readFileSync(new URL('../dist/practice-assets/uk-us-language-practice.pdf',import.meta.url)).subarray(0,5).toString(),'%PDF-');
console.log('Passed: 20 original practice lessons, all four skills, discussion, exact-key activities, and student/teacher navigation.');


for(const f of ['reading-weeks-01-20.pdf','reading-room-question-paper.pdf','reading-room-answer-key.pdf','reading-weekly-answer-key.pdf']){assert.equal(readFileSync(new URL('../dist/practice-assets/'+f,import.meta.url)).subarray(0,5).toString(),'%PDF-');assert.ok(printSheetCard('reading').includes(f));}
