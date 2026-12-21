"""Generate Richmount reading papers from the app's own original question data."""
from pathlib import Path
import json, subprocess
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, PageBreak
from pypdf import PdfReader, PdfWriter

root=Path(__file__).resolve().parents[1]
out=root/'dist/practice-assets'
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {readings} from './dist/data.js';import {practicePacks} from './dist/practice-data.js';console.log(JSON.stringify({readings,practicePacks}))"],cwd=root))
green=colors.HexColor('#173f3a'); gray=colors.HexColor('#52615e'); pale=colors.HexColor('#edf3f0')
W,H=A4
styles={
 'title':ParagraphStyle('title',fontName='Helvetica-Bold',fontSize=21,leading=24,textColor=green,spaceAfter=9),
 'section':ParagraphStyle('section',fontName='Helvetica-Bold',fontSize=13,leading=17,textColor=green,spaceBefore=9,spaceAfter=6),
 'body':ParagraphStyle('body',fontName='Helvetica',fontSize=11,leading=15,spaceAfter=7,textColor=colors.HexColor('#172823')),
 'short':ParagraphStyle('short',fontName='Helvetica',fontSize=10,leading=13,spaceAfter=4,textColor=gray),
 'question':ParagraphStyle('question',fontName='Helvetica',fontSize=11,leading=15,spaceAfter=5),
 'weekly':ParagraphStyle('weekly',fontName='Helvetica',fontSize=12,leading=18,spaceAfter=10,textColor=colors.HexColor('#172823')),
 'weekly_question':ParagraphStyle('weekly_question',fontName='Helvetica',fontSize=12,leading=17,spaceAfter=7),
 'key':ParagraphStyle('key',fontName='Helvetica',fontSize=10.5,leading=14,spaceAfter=7),
}
def p(s,style='body',markup=False):
    return Paragraph(s if markup else escape(str(s)),styles[style])
def box(s):
    t=Table([[p(s,'short',True)]],colWidths=[W-82]);t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),pale),('BOX',(0,0),(-1,-1),0.6,green),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),6)]));return t
def header(canvas,doc):
    canvas.saveState()
    canvas.setFillColor(green);canvas.rect(0,H-48,W,48,fill=1,stroke=0)
    canvas.setFillColor(colors.white);canvas.setFont('Helvetica-Bold',12);canvas.drawString(41,H-30,'RICHMOUNT IELTS STUDIO')
    canvas.setFont('Helvetica',9);canvas.drawRightString(W-41,H-30,'ACADEMIC READING')
    canvas.setStrokeColor(colors.HexColor('#c8d4cf'));canvas.line(41,39,W-41,39)
    canvas.setFillColor(gray);canvas.setFont('Helvetica',8);canvas.drawString(41,26,'Original Richmount classroom practice | Not an official IELTS test')
    canvas.drawRightString(W-41,26,str(doc.page));canvas.restoreState()
def build(name,story,title):
    path=out/name
    doc=SimpleDocTemplate(str(path),pagesize=A4,leftMargin=41,rightMargin=41,topMargin=67,bottomMargin=53,title=title,author='Richmount IELTS Studio')
    doc.build(story,onFirstPage=header,onLaterPages=header)
    return path
def identity():
    return p('Name: __________________________________     Date: ____________________','short')
def line(label='Answer:'):
    return p(f'{label} _________________________________________________________','short')
def weekly_question(n,q):
    prefix='True / False / Not Given: '
    if q.startswith(prefix):
        return [p(f'<b>{n}.</b> {escape(q[len(prefix):])}','weekly_question',True),p('[  ] TRUE       [  ] FALSE       [  ] NOT GIVEN','short')]
    return [p(f'<b>{n}.</b> {escape(q)}','weekly_question',True),line()]
example=' <b>Worked example:</b> A library closes at 6 p.m. on weekdays. Question: When does the library close on weekdays? Answer: 6 p.m. Underline the exact evidence.'
weekly=[]; keys=[]
for i,pack in enumerate(data['practicePacks'],1):
    title=f'Week {i:02d} | {pack[0]}'
    # The example is intentionally independent of the actual reading passage.
    story=[p(title,'title'),identity(),p(pack[1],'section'),box(example),Spacer(1,9),p('Read the passage','section'),p(pack[2],'weekly'),p('Answer the questions','section'),p('Read carefully. For TRUE / FALSE / NOT GIVEN, decide whether the statement agrees, contradicts or is not stated.','short')]
    for n,(q,_,__) in enumerate(pack[3],1):story+=weekly_question(n,q)+[Spacer(1,12)]
    story += [p('Evidence and reflection','section'),p('Which words or sentences helped you locate your answers? Write one useful keyword or paraphrase.','short'),line('1.'),Spacer(1,12),line('2.'),Spacer(1,12),line('3.'),Spacer(1,12),line('4.')]
    f=build(f'week-{i:02d}-reading.pdf',story,title)
    assert len(PdfReader(f).pages)==1,(i,len(PdfReader(f).pages))
    weekly.append(f)
    k=[p(title,'section')]+[p(f'<b>{n}. {escape(ans)}</b><br/>{escape(evidence)}','key',True) for n,(_,ans,evidence) in enumerate(pack[3],1)]
    keys.append(KeepTogether(k))
writer=PdfWriter()
for f in weekly:writer.append(f)
writer.add_metadata({'/Title':'Richmount IELTS | 20-week reading workbook','/Author':'Richmount IELTS Studio'})
writer.write(out/'reading-weeks-01-20.pdf');writer.close()
build('reading-weekly-answer-key.pdf',[p('20-week reading | Answer key','title'),p('Teacher reference and independent self-check. Use the student question papers first.','body')]+keys,'20-week reading answer key')
main=[p('Academic reading | Question paper','title'),identity(),box('<b>Practice instructions:</b> Read each passage and answer questions 1–40. For practice under timed conditions, allow 60 minutes in total. Write your answers on this paper or the separate reading answer sheet. Follow the word limit on each question.'),Spacer(1,8)]
number=1
main_keys=[p('Academic reading | Answer key','title'),p('Teacher reference. Review the evidence after completing the question paper.','body')]
for i,r in enumerate(data['readings'],1):
    if i>1:main.append(PageBreak())
    main += [p(f'Passage {i} | {r["title"]}','title')]+[p(para) for para in r['paragraphs']]
    n0=number;n1=number+len(r['questions'])-1
    main += [PageBreak(),p(f'Passage {i} | Questions {n0}–{n1}','title'),p('Select one option where choices are provided. For completion questions, follow the word limit and write your answer on the line.','short')]
    main_keys.append(p(f'Passage {i} | Questions {n0}–{n1}','section'))
    for q in r['questions']:
        qstory=[p(f'<b>{number}.</b> {escape(q["text"])}','question',True)]
        opts=q.get('options')
        if opts:
            if opts==['TRUE','FALSE','NOT GIVEN']:
                qstory.append(p('[  ] TRUE       [  ] FALSE       [  ] NOT GIVEN','short'))
            elif opts==['YES','NO','NOT GIVEN']:
                qstory.append(p('[  ] YES       [  ] NO       [  ] NOT GIVEN','short'))
            else:
                for j,o in enumerate(opts):qstory.append(p('[  ] '+chr(65+j)+'. '+str(o),'short'))
        else:
            if q.get('limit'):qstory.append(p('NO MORE THAN '+('ONE WORD' if q['limit']==1 else 'TWO WORDS')+' AND/OR A NUMBER.','short'))
            qstory.append(line())
        main.append(KeepTogether(qstory+[Spacer(1,6)]))
        answer=str(q['answer']); key_label=chr(65+opts.index(answer))+'. '+answer if opts and answer in opts and opts[-1]!='NOT GIVEN' else answer
        main_keys.append(KeepTogether([p(f'<b>{number}. {escape(key_label)}</b><br/>{escape(q["evidence"])}','key',True)]))
        number+=1
assert number==41
build('reading-room-question-paper.pdf',main,'Academic reading | 40 questions')
build('reading-room-answer-key.pdf',main_keys,'Academic reading | Answer key')
print('Created',len(weekly),'individual weekly worksheets and four compilation/reference PDFs.')
for name in ['reading-weeks-01-20.pdf','reading-weekly-answer-key.pdf','reading-room-question-paper.pdf','reading-room-answer-key.pdf']:
    print(name,len(PdfReader(out/name).pages))
